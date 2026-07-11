import os
import json
import pandas as pd
from datetime import datetime
from flask import Flask, request, jsonify, session
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename

from database import init_db, get_db_connection
from nlp_engine import NLPEngine
from ml_engine import SentimentMLEngine

app = Flask(__name__)
app.secret_key = 'sentiment-nlp-secret-key-2026'
app.config['UPLOAD_FOLDER'] = 'uploads'
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# Initialize NLP & ML components
nlp_engine = NLPEngine()
ml_engine = SentimentMLEngine()

# Ensure Database is Initialized
init_db()

# Auto-seed models if not already trained
if not ml_engine.models:
    print("[SYS] Auto-seeding default sentiment models...")
    try:
        metrics = ml_engine.train_on_default_data()
        # Save metrics to DB
        conn = get_db_connection()
        cursor = conn.cursor()
        for m_name, m_val in metrics.items():
            cursor.execute('''
                INSERT OR REPLACE INTO model_metrics 
                (model_name, accuracy, precision, recall, f1_score, roc_auc, confusion_matrix, roc_curve)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                m_name,
                m_val['accuracy'],
                m_val['precision'],
                m_val['recall'],
                m_val['f1_score'],
                m_val['roc_auc'],
                json.dumps(m_val['confusion_matrix']),
                json.dumps(m_val['roc_curve'])
            ))
        conn.commit()
        conn.close()
        print("[SYS] Default models seeded!")
    except Exception as e:
        print(f"Error auto-seeding default models: {e}")

# Built-in CORS handler
@app.after_request
def after_request(response):
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
    response.headers.add('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS')
    return response

@app.route('/api/auth/register', methods=['POST', 'OPTIONS'])
def register():
    if request.method == 'OPTIONS':
        return jsonify({'success': True}), 200
        
    data = request.get_json()
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')
    
    if not username or not email or not password:
        return jsonify({'success': False, 'message': 'All fields are required'}), 400
        
    conn = get_db_connection()
    cursor = conn.cursor()
    
    try:
        hashed_password = generate_password_hash(password)
        cursor.execute(
            'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
            (username, email, hashed_password)
        )
        conn.commit()
        return jsonify({'success': True, 'message': 'Registration successful'}), 201
    except sqlite3.IntegrityError:
        return jsonify({'success': False, 'message': 'Username or email already exists'}), 400
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500
    finally:
        conn.close()

@app.route('/api/auth/login', methods=['POST', 'OPTIONS'])
def login():
    if request.method == 'OPTIONS':
        return jsonify({'success': True}), 200
        
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({'success': False, 'message': 'All fields are required'}), 400
        
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM users WHERE username = ?', (username,))
    user = cursor.fetchone()
    conn.close()
    
    if user and check_password_hash(user['password'], password):
        return jsonify({
            'success': True,
            'message': 'Login successful',
            'user': {
                'id': user['id'],
                'username': user['username'],
                'email': user['email']
            }
        }), 200
    else:
        return jsonify({'success': False, 'message': 'Invalid credentials'}), 401

@app.route('/api/preprocess', methods=['POST', 'OPTIONS'])
def preprocess():
    if request.method == 'OPTIONS':
        return jsonify({'success': True}), 200
        
    data = request.get_json()
    text = data.get('text', '')
    
    if not text:
        return jsonify({'success': False, 'message': 'Text is required'}), 400
        
    result = nlp_engine.preprocess_pipeline(text)
    return jsonify({'success': True, 'data': result}), 200

@app.route('/api/predict', methods=['POST', 'OPTIONS'])
def predict():
    if request.method == 'OPTIONS':
        return jsonify({'success': True}), 200
        
    data = request.get_json()
    text = data.get('text', '')
    model_name = data.get('model', 'logistic_regression')
    user_id = data.get('user_id', None)
    
    if not text:
        return jsonify({'success': False, 'message': 'Text is required'}), 400
        
    # Preprocess text first to get cleaned text
    preprocess_res = nlp_engine.preprocess_pipeline(text)
    cleaned_text = preprocess_res['processed_text']
    
    # Run prediction
    prediction = ml_engine.predict(cleaned_text, model_name=model_name)
    
    # Save prediction to history if user_id is provided
    if user_id:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO predictions (user_id, text, cleaned_text, sentiment, confidence, model_used)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (user_id, text, cleaned_text, prediction['sentiment'], prediction['confidence'], prediction['model_used']))
        conn.commit()
        conn.close()
        
    return jsonify({
        'success': True,
        'prediction': prediction,
        'preprocessing': preprocess_res
    }), 200

@app.route('/api/predictions/history', methods=['GET', 'DELETE', 'OPTIONS'])
def predictions_history():
    if request.method == 'OPTIONS':
        return jsonify({'success': True}), 200
        
    user_id = request.args.get('user_id')
    if not user_id:
        return jsonify({'success': False, 'message': 'User ID is required'}), 400
        
    conn = get_db_connection()
    cursor = conn.cursor()
    
    if request.method == 'DELETE':
        cursor.execute('DELETE FROM predictions WHERE user_id = ?', (user_id,))
        conn.commit()
        conn.close()
        return jsonify({'success': True, 'message': 'Prediction history cleared'}), 200
        
    cursor.execute('''
        SELECT id, text, cleaned_text, sentiment, confidence, model_used, created_at
        FROM predictions
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 100
    ''', (user_id,))
    
    history = [dict(row) for row in cursor.fetchall()]
    conn.close()
    
    return jsonify({'success': True, 'history': history}), 200

@app.route('/api/dataset/upload', methods=['POST', 'OPTIONS'])
def upload_dataset():
    if request.method == 'OPTIONS':
        return jsonify({'success': True}), 200
        
    if 'file' not in request.files:
        return jsonify({'success': False, 'message': 'No file uploaded'}), 400
        
    file = request.files['file']
    if file.filename == '':
        return jsonify({'success': False, 'message': 'No file selected'}), 400
        
    if not file.filename.endswith('.csv'):
        return jsonify({'success': False, 'message': 'Only CSV files are allowed'}), 400
        
    filename = secure_filename(file.filename)
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(filepath)
    
    try:
        df = pd.read_csv(filepath)
        columns = df.columns.tolist()
        row_count = len(df)
        
        # Keep first 5 rows as sample
        sample_data = df.head(5).fillna('').to_dict(orient='records')
        
        # Save temp file path in session or return it
        return jsonify({
            'success': True,
            'filename': filename,
            'row_count': row_count,
            'columns': columns,
            'sample_data': sample_data
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/models/train', methods=['POST', 'OPTIONS'])
def train_models():
    if request.method == 'OPTIONS':
        return jsonify({'success': True}), 200
        
    data = request.get_json()
    filename = data.get('filename')
    text_column = data.get('text_column')
    label_column = data.get('label_column')
    
    if not filename or not text_column or not label_column:
        return jsonify({'success': False, 'message': 'Filename, text column, and label column are required'}), 400
        
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    if not os.path.exists(filepath):
        return jsonify({'success': False, 'message': 'Uploaded file not found'}), 404
        
    try:
        # Load dataset
        df = pd.read_csv(filepath)
        
        # Drop null values in important columns
        df = df.dropna(subset=[text_column, label_column])
        
        # Preprocess texts
        texts = [nlp_engine.clean_text(t) for t in df[text_column]]
        labels = df[label_column].tolist()
        
        if len(texts) < 10:
            return jsonify({'success': False, 'message': 'Dataset too small. Please provide at least 10 valid text samples.'}), 400
            
        # Trigger ML training
        metrics = ml_engine.train_all_models(texts, labels)
        
        # Save metrics to DB
        conn = get_db_connection()
        cursor = conn.cursor()
        
        for m_name, m_val in metrics.items():
            cursor.execute('''
                INSERT OR REPLACE INTO model_metrics 
                (model_name, accuracy, precision, recall, f1_score, roc_auc, confusion_matrix, roc_curve)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                m_name,
                m_val['accuracy'],
                m_val['precision'],
                m_val['recall'],
                m_val['f1_score'],
                m_val['roc_auc'],
                json.dumps(m_val['confusion_matrix']),
                json.dumps(m_val['roc_curve'])
            ))
            
        conn.commit()
        conn.close()
        
        # Delete temporary file
        os.remove(filepath)
        
        return jsonify({
            'success': True,
            'message': 'All models trained and evaluated successfully!',
            'metrics': metrics
        }), 200
        
    except Exception as e:
        if os.path.exists(filepath):
            os.remove(filepath)
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/models/metrics', methods=['GET', 'OPTIONS'])
def get_model_metrics():
    if request.method == 'OPTIONS':
        return jsonify({'success': True}), 200
        
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM model_metrics')
    rows = cursor.fetchall()
    conn.close()
    
    metrics = {}
    for r in rows:
        metrics[r['model_name']] = {
            'accuracy': r['accuracy'],
            'precision': r['precision'],
            'recall': r['recall'],
            'f1_score': r['f1_score'],
            'roc_auc': r['roc_auc'],
            'confusion_matrix': json.loads(r['confusion_matrix']),
            'roc_curve': json.loads(r['roc_curve'])
        }
        
    return jsonify({'success': True, 'metrics': metrics}), 200

@app.route('/api/predict/batch', methods=['POST', 'OPTIONS'])
def predict_batch():
    if request.method == 'OPTIONS':
        return jsonify({'success': True}), 200
        
    data = request.get_json()
    texts = data.get('texts', [])
    model_name = data.get('model', 'logistic_regression')
    
    if not texts or not isinstance(texts, list):
        return jsonify({'success': False, 'message': 'List of texts is required'}), 400
        
    predictions = []
    sentiment_distribution = {'Positive': 0, 'Neutral': 0, 'Negative': 0}
    
    # Simple word frequencies for word cloud data
    all_words = []
    
    for text in texts:
        prep = nlp_engine.preprocess_pipeline(text)
        cleaned = prep['processed_text']
        
        # Word cloud tracking (non stop-words lemmas)
        all_words.extend(prep['lemmas'])
        
        pred = ml_engine.predict(cleaned, model_name=model_name)
        
        predictions.append({
            'text': text,
            'sentiment': pred['sentiment'],
            'confidence': pred['confidence']
        })
        sentiment_distribution[pred['sentiment']] += 1
        
    # Calculate word frequency
    word_freq = {}
    for w in all_words:
        if len(w) > 2: # filter very short words
            word_freq[w] = word_freq.get(w, 0) + 1
            
    # Sort and format word cloud data (top 40 words)
    sorted_words = sorted(word_freq.items(), key=lambda x: x[1], reverse=True)[:40]
    word_cloud = [{'text': w[0], 'value': w[1]} for w in sorted_words]
    
    return jsonify({
        'success': True,
        'predictions': predictions,
        'distribution': sentiment_distribution,
        'word_cloud': word_cloud,
        'summary': {
            'total': len(texts),
            'positive_percentage': (sentiment_distribution['Positive'] / len(texts)) * 100 if texts else 0,
            'neutral_percentage': (sentiment_distribution['Neutral'] / len(texts)) * 100 if texts else 0,
            'negative_percentage': (sentiment_distribution['Negative'] / len(texts)) * 100 if texts else 0
        }
    }), 200

if __name__ == '__main__':
    print("[SYS] NLP Sentiment Analysis Server starting on port 5000...")
    app.run(debug=True, host='0.0.0.0', port=5000)
