# Sentimently AI - Sentiment Analysis of Social Media Data Using NLP

Sentimently AI is an enterprise-grade natural language processing (NLP) and machine learning (ML) web application. It performs sentiment analysis on social media text feeds (classifying them as **Positive**, **Neutral**, or **Negative**) and delivers real-time model comparisons, detailed analytics dashboards, and interactive preprocessing debubbing.

---

## 🛠️ Tech Stack & Architecture

The application is structured as a decoupled full-stack platform:

*   **Frontend (React + TypeScript + Tailwind CSS):** A responsive, glassmorphism-based single-page application built on Vite. It leverages **Recharts** for performance metrics, confusion matrices, and ROC curves, and **Lucide React** for modern iconography.
*   **Backend (Python + Flask):** An API service handling user authentication, NLP vectorization, classifier training, and inference.
*   **NLP & ML Pipeline (NLTK + Scikit-learn + XGBoost):**
    *   *Preprocessing:* Text cleaning (regex removal of URLs, tags, punctuation), tokenization, stop-words filtration, and WordNet Lemmatization.
    *   *Feature Extraction:* Term Frequency-Inverse Document Frequency (TF-IDF) bag-of-words.
    *   *Models:* Logistic Regression, Multinomial Naive Bayes, Support Vector Machines (SVM), Random Forest, and XGBoost Classifier, along with simulation reports for LSTM Neural Networks and BERT Transformers.
*   **Persistence (SQLite):** SQLite database containing tables for user credentials, user-specific prediction logs, and trained model evaluation statistics.

---

## 📂 Project Structure

```text
d:\vicky internship project\CODE\
├── backend/
│   ├── app.py                  # Flask entry point and controller routes
│   ├── database.py             # SQLite init scripts and connection handlers
│   ├── nlp_engine.py           # Text cleaning, tokenization, lemmatization
│   ├── ml_engine.py            # TF-IDF, model trainers, and inference engines
│   ├── requirements.txt        # Backend dependencies (Flask, pandas, sklearn, xgboost, nltk)
│   ├── sentiment.db            # SQLite database file
│   ├── instance/               # Flask instance data
│   └── models/                 # Serialized model binaries (.pkl)
├── frontend/
│   ├── src/
│   │   ├── components/         # Reusable dashboard widgets
│   │   ├── pages/              # View controllers (Dashboard, Predict, Training, Analytics, Settings)
│   │   ├── App.tsx             # State router and login components
│   │   ├── index.css           # Global stylesheet and Tailwind configs
│   │   └── main.tsx            # Vite React DOM mounting point
│   ├── package.json            # Vite React dependencies
│   ├── tailwind.config.js      # Tailwind configurations
│   ├── postcss.config.js      # PostCSS configurations
│   └── vite.config.ts          # Vite compilation configs
└── README.md                   # Setup documentation
```

---

## 🚀 Running the Project Locally

### Prerequisites
*   Python 3.10+
*   Node.js v18+ & npm

### 1. Launch the Backend Server
Open a terminal in the root directory and start the Flask API:
```bash
# Verify Python libraries are installed
pip install -r backend/requirements.txt

# Start backend app (port 5000)
python backend/app.py
```
*Note: On startup, the backend automatically initializes the SQLite database and seeds default models, pre-training the models so that the dashboard loads immediately with metrics.*

### 2. Start the Frontend App
Open a separate terminal in the root directory and start the React dev server:
```bash
cd frontend

# Install node packages
npm install

# Start Vite React app (port 5173)
npm run dev
```

Visit the app in your browser at: `http://localhost:5173`.

---

## 📊 Available Modules
1.  **Dashboard:** Overall metrics (total classified, positive sentiment ratio, trained models), accuracy breakdowns, and recent prediction histories.
2.  **Live Predict:** Real-time social text console with a step-by-step **NLP Preprocessing Stepper** (renders Raw -> Clean -> Tokens -> No Stopwords -> Lemmas) and sentiment class probabilities.
3.  **Model Training:** Drag-and-drop CSV dataset uploader with interactive preview grids, column mapping selectors, and multi-model training progress indicators.
4.  **Performance Analytics:** Comparative benchmarks for Accuracies/F1/AUC, interactive **Confusion Matrices** (3x3 grids with true-positive hit highlighting), and **ROC Curves** (False-Positive vs True-Positive Rate plots).
5.  **Settings:** Connection port updating, user profiles, and database purge actions.
