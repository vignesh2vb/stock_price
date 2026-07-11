import re
import nltk
from nltk.corpus import stopwords
from nltk.tokenize import word_tokenize
from nltk.stem import PorterStemmer, WordNetLemmatizer
from sklearn.feature_extraction.text import TfidfVectorizer

# Programmatically download NLTK dependencies
def download_nltk_data():
    try:
        nltk.download('stopwords', quiet=True)
        nltk.download('punkt', quiet=True)
        nltk.download('wordnet', quiet=True)
        nltk.download('omw-1.4', quiet=True)
        nltk.download('punkt_tab', quiet=True) # download punkt_tab if needed for newer NLTK versions
    except Exception as e:
        print(f"Warning downloading NLTK datasets: {e}")

download_nltk_data()

class NLPEngine:
    def __init__(self):
        self.stop_words = set(stopwords.words('english'))
        self.stemmer = PorterStemmer()
        self.lemmatizer = WordNetLemmatizer()
        
    def clean_text(self, text):
        """Clean raw text: remove URLs, tags, mentions, non-alphabetic chars, and convert to lowercase"""
        if not text or not isinstance(text, str):
            return ""
        # Remove URLs
        text = re.sub(r'http\S+|www\S+|https\S+', '', text, flags=re.MULTILINE)
        # Remove HTML tags
        text = re.sub(r'<.*?>', '', text)
        # Remove user mentions (@username) and hashtags (#hashtag) prefix (keep hashtag word)
        text = re.sub(r'@\w+', '', text)
        text = re.sub(r'#', '', text)
        # Remove non-alphabetic characters (keep spaces and basic punctuation temporarily)
        text = re.sub(r'[^a-zA-Z\s]', '', text)
        # Remove multiple spaces
        text = re.sub(r'\s+', ' ', text).strip()
        return text.lower()

    def tokenize_text(self, text):
        """Split cleaned text into tokens"""
        if not text:
            return []
        return word_tokenize(text)

    def filter_stopwords(self, tokens):
        """Remove stop words from token list"""
        return [t for t in tokens if t not in self.stop_words]

    def stem_tokens(self, tokens):
        """Apply Porter stemming to tokens"""
        return [self.stemmer.stem(t) for t in tokens]

    def lemmatize_tokens(self, tokens):
        """Apply WordNet lemmatization to tokens"""
        return [self.lemmatizer.lemmatize(t) for t in tokens]

    def preprocess_pipeline(self, text):
        """Full pipeline returning step-by-step results for UI inspection"""
        raw = text
        cleaned = self.clean_text(raw)
        tokens = self.tokenize_text(cleaned)
        no_stopwords = self.filter_stopwords(tokens)
        stems = self.stem_tokens(no_stopwords)
        lemmas = self.lemmatize_tokens(no_stopwords)
        
        return {
            "raw": raw,
            "cleaned": cleaned,
            "tokens": tokens,
            "no_stopwords": no_stopwords,
            "stems": stems,
            "lemmas": lemmas,
            "processed_text": " ".join(lemmas) # default processed text for vectorizer
        }
