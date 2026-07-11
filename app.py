from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
import sqlite3
import os
from datetime import datetime
import pandas as pd
import numpy as np
from ml_engine import MLEngine
from detection_engine import DetectionEngine
from risk_scorer import RiskScorer
import json

app = Flask(__name__)
app.secret_key = 'codeguard-ml-secret-key-2026'
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size

# Ensure upload folder exists
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# Initialize ML components
ml_engine = MLEngine()
detection_engine = DetectionEngine()
risk_scorer = RiskScorer()

def get_db():
    """Get database connection"""
    conn = sqlite3.connect('codeguard.db')
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Initialize database with tables"""
    conn = get_db()
    cursor = conn.cursor()
    
    # Users table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            is_admin INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Scans table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS scans (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            filename TEXT NOT NULL,
            total_resources INTEGER DEFAULT 0,
            secure_count INTEGER DEFAULT 0,
            insecure_count INTEGER DEFAULT 0,
            malicious_count INTEGER DEFAULT 0,
            overall_score REAL DEFAULT 0,
            scan_time REAL DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    ''')
    
    # Vulnerabilities table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS vulnerabilities (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            scan_id INTEGER NOT NULL,
            resource_type TEXT,
            vulnerability_type TEXT,
            severity TEXT,
            risk_score REAL,
            description TEXT,
            recommendation TEXT,
            FOREIGN KEY (scan_id) REFERENCES scans (id)
        )
    ''')
    
    # Analytics table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS analytics (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            scan_id INTEGER NOT NULL,
            metric_name TEXT NOT NULL,
            metric_value REAL,
            metric_data TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (scan_id) REFERENCES scans (id)
        )
    ''')
    
    # Create admin user if not exists
    cursor.execute('SELECT * FROM users WHERE username = ?', ('admin',))
    if not cursor.fetchone():
        hashed_password = generate_password_hash('admin123')
        cursor.execute(
            'INSERT INTO users (username, email, password, is_admin) VALUES (?, ?, ?, ?)',
            ('admin', 'admin@codeguard.ml', hashed_password, 1)
        )
    
    conn.commit()
    conn.close()

# Routes
@app.route('/')
def index():
    """Home page"""
    if 'user_id' in session:
        return redirect(url_for('dashboard'))
    return render_template('index.html')

@app.route('/register', methods=['GET', 'POST'])
def register():
    """User registration"""
    if request.method == 'POST':
        data = request.get_json()
        username = data.get('username')
        email = data.get('email')
        password = data.get('password')
        
        if not username or not email or not password:
            return jsonify({'success': False, 'message': 'All fields are required'})
        
        conn = get_db()
        cursor = conn.cursor()
        
        try:
            hashed_password = generate_password_hash(password)
            cursor.execute(
                'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
                (username, email, hashed_password)
            )
            conn.commit()
            return jsonify({'success': True, 'message': 'Registration successful'})
        except sqlite3.IntegrityError:
            return jsonify({'success': False, 'message': 'Username or email already exists'})
        finally:
            conn.close()
    
    return render_template('register.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    """User login"""
    if request.method == 'POST':
        data = request.get_json()
        username = data.get('username')
        password = data.get('password')
        
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM users WHERE username = ?', (username,))
        user = cursor.fetchone()
        conn.close()
        
        if user and check_password_hash(user['password'], password):
            session['user_id'] = user['id']
            session['username'] = user['username']
            session['is_admin'] = user['is_admin']
            
            if user['is_admin']:
                return jsonify({'success': True, 'redirect': '/admin/dashboard'})
            else:
                return jsonify({'success': True, 'redirect': '/dashboard'})
        else:
            return jsonify({'success': False, 'message': 'Invalid credentials'})
    
    return render_template('login.html')

@app.route('/logout')
def logout():
    """User logout"""
    session.clear()
    return redirect(url_for('index'))

@app.route('/dashboard')
def dashboard():
    """User dashboard"""
    if 'user_id' not in session:
        return redirect(url_for('login'))
    
    conn = get_db()
    cursor = conn.cursor()
    
    # Get user's recent scans
    cursor.execute('''
        SELECT * FROM scans 
        WHERE user_id = ? 
        ORDER BY created_at DESC 
        LIMIT 10
    ''', (session['user_id'],))
    scans = cursor.fetchall()
    
    # Get statistics
    cursor.execute('''
        SELECT 
            COUNT(*) as total_scans,
            SUM(total_resources) as total_resources,
            SUM(malicious_count) as total_threats,
            AVG(overall_score) as avg_score
        FROM scans 
        WHERE user_id = ?
    ''', (session['user_id'],))
    stats = cursor.fetchone()
    
    conn.close()
    
    return render_template('dashboard.html', scans=scans, stats=stats)

@app.route('/admin/dashboard')
def admin_dashboard():
    """Admin dashboard"""
    if 'user_id' not in session or not session.get('is_admin'):
        return redirect(url_for('login'))
    
    conn = get_db()
    cursor = conn.cursor()
    
    # Get all users
    cursor.execute('SELECT id, username, email, created_at FROM users ORDER BY created_at DESC')
    users = cursor.fetchall()
    
    # Get all scans
    cursor.execute('''
        SELECT s.*, u.username 
        FROM scans s 
        JOIN users u ON s.user_id = u.id 
        ORDER BY s.created_at DESC 
        LIMIT 50
    ''')
    scans = cursor.fetchall()
    
    # Get system statistics
    cursor.execute('''
        SELECT 
            COUNT(DISTINCT user_id) as total_users,
            COUNT(*) as total_scans,
            SUM(total_resources) as total_resources,
            SUM(malicious_count) as total_threats,
            AVG(overall_score) as avg_score,
            AVG(scan_time) as avg_scan_time
        FROM scans
    ''')
    stats = cursor.fetchone()
    
    conn.close()
    
    return render_template('admin_dashboard.html', users=users, scans=scans, stats=stats)

@app.route('/upload', methods=['POST'])
def upload_file():
    """Upload and scan IaC file"""
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Not authenticated'})
    
    if 'file' not in request.files:
        return jsonify({'success': False, 'message': 'No file uploaded'})
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'success': False, 'message': 'No file selected'})
    
    if not file.filename.endswith('.csv'):
        return jsonify({'success': False, 'message': 'Only CSV files are allowed'})
    
    try:
        # Save file
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        # Process file
        start_time = datetime.now()
        results = process_iac_file(filepath, session['user_id'])
        scan_time = (datetime.now() - start_time).total_seconds()
        
        # Save scan results
        scan_id = save_scan_results(session['user_id'], filename, results, scan_time)
        
        # Clean up
        os.remove(filepath)
        
        return jsonify({
            'success': True,
            'scan_id': scan_id,
            'message': 'File scanned successfully'
        })
    
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/scan/<int:scan_id>')
def view_scan(scan_id):
    """View scan results"""
    if 'user_id' not in session:
        return redirect(url_for('login'))
    
    conn = get_db()
    cursor = conn.cursor()
    
    # Get scan details
    cursor.execute('SELECT * FROM scans WHERE id = ?', (scan_id,))
    scan = cursor.fetchone()
    
    if not scan:
        conn.close()
        return "Scan not found", 404
    
    # Check permissions
    if not session.get('is_admin') and scan['user_id'] != session['user_id']:
        conn.close()
        return "Unauthorized", 403
    
    # Get vulnerabilities
    cursor.execute('''
        SELECT * FROM vulnerabilities 
        WHERE scan_id = ? 
        ORDER BY risk_score DESC
    ''', (scan_id,))
    vulnerabilities = cursor.fetchall()
    
    # Get analytics
    cursor.execute('SELECT * FROM analytics WHERE scan_id = ?', (scan_id,))
    analytics = cursor.fetchall()
    
    conn.close()
    
    return render_template('scan_results.html', 
                         scan=scan, 
                         vulnerabilities=vulnerabilities,
                         analytics=analytics)

@app.route('/api/analytics/<int:scan_id>')
def get_analytics(scan_id):
    """Get analytics data for a scan"""
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Not authenticated'})
    
    conn = get_db()
    cursor = conn.cursor()
    
    # Get scan
    cursor.execute('SELECT * FROM scans WHERE id = ?', (scan_id,))
    scan = cursor.fetchone()
    
    if not scan:
        conn.close()
        return jsonify({'success': False, 'message': 'Scan not found'})
    
    # Check permissions
    if not session.get('is_admin') and scan['user_id'] != session['user_id']:
        conn.close()
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    # Get analytics
    cursor.execute('SELECT * FROM analytics WHERE scan_id = ?', (scan_id,))
    analytics_rows = cursor.fetchall()
    
    analytics_data = {}
    for row in analytics_rows:
        analytics_data[row['metric_name']] = {
            'value': row['metric_value'],
            'data': json.loads(row['metric_data']) if row['metric_data'] else None
        }
    
    conn.close()
    
    return jsonify({'success': True, 'analytics': analytics_data})

@app.route('/api/admin/reports')
def admin_reports():
    """Get admin reports data"""
    if 'user_id' not in session or not session.get('is_admin'):
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    conn = get_db()
    cursor = conn.cursor()
    
    # Vulnerability distribution
    cursor.execute('''
        SELECT vulnerability_type, COUNT(*) as count
        FROM vulnerabilities
        GROUP BY vulnerability_type
        ORDER BY count DESC
    ''')
    vuln_dist = [dict(row) for row in cursor.fetchall()]
    
    # Severity distribution
    cursor.execute('''
        SELECT severity, COUNT(*) as count
        FROM vulnerabilities
        GROUP BY severity
    ''')
    severity_dist = [dict(row) for row in cursor.fetchall()]
    
    # Scans over time
    cursor.execute('''
        SELECT DATE(created_at) as date, COUNT(*) as count
        FROM scans
        GROUP BY DATE(created_at)
        ORDER BY date DESC
        LIMIT 30
    ''')
    scans_timeline = [dict(row) for row in cursor.fetchall()]
    
    # User activity
    cursor.execute('''
        SELECT u.username, COUNT(s.id) as scan_count
        FROM users u
        LEFT JOIN scans s ON u.id = s.user_id
        GROUP BY u.id
        ORDER BY scan_count DESC
    ''')
    user_activity = [dict(row) for row in cursor.fetchall()]
    
    conn.close()
    
    return jsonify({
        'success': True,
        'vulnerability_distribution': vuln_dist,
        'severity_distribution': severity_dist,
        'scans_timeline': scans_timeline,
        'user_activity': user_activity
    })

def process_iac_file(filepath, user_id):
    """Process IaC CSV file and detect threats"""
    # Read CSV file
    df = pd.read_csv(filepath)
    
    # Extract features and detect patterns
    features = detection_engine.extract_features(df)
    
    # ML-based detection (pass DataFrame directly)
    ml_predictions = ml_engine.predict(df)
    
    # Rule-based detection
    rule_detections = detection_engine.detect_patterns(df)
    
    # Combine results
    combined_results = detection_engine.combine_results(ml_predictions, rule_detections)
    
    # Add resource type to combined results from features
    for i, result in enumerate(combined_results):
        if i < len(features):
            result['resource_type'] = features[i].get('resource_type', 'Unknown')
    
    # Calculate risk scores
    risk_scores = risk_scorer.calculate_scores(combined_results, features)
    
    # Generate analytics
    analytics = generate_analytics(df, combined_results, risk_scores)
    
    return {
        'total_resources': len(df),
        'results': combined_results,
        'risk_scores': risk_scores,
        'analytics': analytics
    }

def save_scan_results(user_id, filename, results, scan_time):
    """Save scan results to database"""
    conn = get_db()
    cursor = conn.cursor()
    
    # Count classifications
    secure_count = sum(1 for r in results['results'] if r['classification'] == 'Secure')
    insecure_count = sum(1 for r in results['results'] if r['classification'] == 'Insecure')
    malicious_count = sum(1 for r in results['results'] if r['classification'] == 'Malicious')
    
    # Calculate overall score
    overall_score = calculate_overall_score(results['risk_scores'])
    
    # Insert scan record
    cursor.execute('''
        INSERT INTO scans (user_id, filename, total_resources, secure_count, 
                          insecure_count, malicious_count, overall_score, scan_time)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ''', (user_id, filename, results['total_resources'], secure_count, 
          insecure_count, malicious_count, overall_score, scan_time))
    
    scan_id = cursor.lastrowid
    
    # Insert vulnerabilities
    for i, result in enumerate(results['results']):
        if result['classification'] in ['Insecure', 'Malicious']:
            # Get risk score for this resource
            risk_score = results['risk_scores'][i]['risk_score'] if i < len(results['risk_scores']) else 50
            severity = results['risk_scores'][i]['severity'] if i < len(results['risk_scores']) else 'Medium'
            
            # Get vulnerability type from vulnerabilities list
            vuln_type = 'Security Issue'
            if result.get('vulnerabilities') and len(result['vulnerabilities']) > 0:
                # The key in detection_engine is 'rule', not 'vulnerability_type'
                vuln_type = result['vulnerabilities'][0].get('rule', 'Security Issue')
            elif result.get('anomaly_detected'):
                vuln_type = 'ML Anomaly Detected'
            elif result['classification'] == 'Malicious':
                vuln_type = 'Malicious Pattern'
            
            cursor.execute('''
                INSERT INTO vulnerabilities (scan_id, resource_type, vulnerability_type,
                                            severity, risk_score, description, recommendation)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ''', (scan_id, result.get('resource_type', 'Unknown'),
                  vuln_type,
                  severity,
                  risk_score,
                  result.get('description', 'Security vulnerability detected'),
                  result.get('recommendation', 'Review and remediate security issues')))
    
    # Insert analytics
    for metric_name, metric_info in results['analytics'].items():
        cursor.execute('''
            INSERT INTO analytics (scan_id, metric_name, metric_value, metric_data)
            VALUES (?, ?, ?, ?)
        ''', (scan_id, metric_name, metric_info.get('value', 0),
              json.dumps(metric_info.get('data', {}))))
    
    conn.commit()
    conn.close()
    
    return scan_id

def calculate_overall_score(risk_scores):
    """Calculate overall security score (0-100, higher is better)"""
    if not risk_scores:
        return 100
    
    avg_risk = np.mean([score['risk_score'] for score in risk_scores])
    # Convert risk (0-100, higher is worse) to score (0-100, higher is better)
    return max(0, 100 - avg_risk)

def generate_analytics(df, results, risk_scores):
    """Generate analytics data for visualization"""
    analytics = {}
    
    # Classification distribution
    classifications = [r['classification'] for r in results]
    analytics['classification_distribution'] = {
        'value': len(classifications),
        'data': {
            'Secure': classifications.count('Secure'),
            'Insecure': classifications.count('Insecure'),
            'Malicious': classifications.count('Malicious')
        }
    }
    
    # Severity distribution
    severities = [r.get('severity', 'Medium') for r in results if r['classification'] != 'Secure']
    analytics['severity_distribution'] = {
        'value': len(severities),
        'data': {
            'Low': severities.count('Low'),
            'Medium': severities.count('Medium'),
            'High': severities.count('High'),
            'Critical': severities.count('Critical')
        }
    }
    
    # Resource type analysis
    resource_types = [r.get('resource_type', 'Unknown') for r in results]
    resource_counts = {}
    for rt in set(resource_types):
        resource_counts[rt] = resource_types.count(rt)
    
    analytics['resource_analysis'] = {
        'value': len(set(resource_types)),
        'data': resource_counts
    }
    
    # Risk score distribution
    risk_values = [score['risk_score'] for score in risk_scores]
    analytics['risk_distribution'] = {
        'value': np.mean(risk_values) if risk_values else 0,
        'data': {
            'min': float(np.min(risk_values)) if risk_values else 0,
            'max': float(np.max(risk_values)) if risk_values else 0,
            'mean': float(np.mean(risk_values)) if risk_values else 0,
            'median': float(np.median(risk_values)) if risk_values else 0
        }
    }
    
    return analytics

if __name__ == '__main__':
    init_db()
    print("🚀 CodeGuard-ML Server Starting...")
    print("📊 Admin Login: username='admin', password='admin123'")
    app.run(debug=True, host='0.0.0.0', port=5000)
