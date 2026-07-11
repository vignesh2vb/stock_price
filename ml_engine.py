import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.preprocessing import LabelEncoder, StandardScaler
import xgboost as xgb
import joblib
import os
from datetime import datetime

class MLEngine:
    """Machine Learning Engine for IaC Security Analysis"""
    
    def __init__(self):
        self.models = {}
        self.encoders = {}
        self.scaler = StandardScaler()
        self.feature_names = []
        self.is_trained = False
        
        # Load pre-trained models if available
        self.load_models()
        
        # If no models, train with synthetic data
        if not self.is_trained:
            self.train_models()
    
    def train_models(self):
        """Train ML models with synthetic IaC security data"""
        print("🤖 Training ML models...")
        
        # Generate synthetic training data
        X_train, y_train = self.generate_training_data()
        
        # Train Random Forest
        print("  Training Random Forest...")
        self.models['random_forest'] = RandomForestClassifier(
            n_estimators=100,
            max_depth=10,
            random_state=42,
            n_jobs=-1
        )
        self.models['random_forest'].fit(X_train, y_train)
        
        # Train XGBoost
        print("  Training XGBoost...")
        self.models['xgboost'] = xgb.XGBClassifier(
            n_estimators=100,
            max_depth=6,
            learning_rate=0.1,
            random_state=42,
            n_jobs=-1
        )
        self.models['xgboost'].fit(X_train, y_train)
        
        # Train Isolation Forest for anomaly detection
        print("  Training Isolation Forest...")
        self.models['isolation_forest'] = IsolationForest(
            contamination=0.1,
            random_state=42,
            n_jobs=-1
        )
        self.models['isolation_forest'].fit(X_train)
        
        self.is_trained = True
        
        # Save models
        self.save_models()
        
        print("✅ ML models trained successfully!")
    
    def generate_training_data(self, n_samples=1000):
        """Generate synthetic training data for IaC security"""
        np.random.seed(42)
        
        # Feature columns
        features = []
        labels = []
        
        for i in range(n_samples):
            # Simulate IaC features
            feature_vector = {
                'port_exposure': np.random.choice([0, 22, 80, 443, 3389, 8080]),
                'cidr_range': np.random.choice([0, 16, 24, 32]),  # 0 = 0.0.0.0/0 (public)
                'encryption_enabled': np.random.choice([0, 1]),
                'public_access': np.random.choice([0, 1]),
                'admin_permissions': np.random.choice([0, 1]),
                'mfa_enabled': np.random.choice([0, 1]),
                'logging_enabled': np.random.choice([0, 1]),
                'versioning_enabled': np.random.choice([0, 1]),
                'hardcoded_secrets': np.random.choice([0, 1]),
                'resource_complexity': np.random.randint(1, 10)
            }
            
            # Generate label based on security rules
            if (feature_vector['cidr_range'] == 0 and 
                feature_vector['port_exposure'] in [22, 3389]):
                label = 2  # Malicious
            elif (feature_vector['public_access'] == 1 and 
                  feature_vector['encryption_enabled'] == 0):
                label = 1  # Insecure
            elif (feature_vector['hardcoded_secrets'] == 1 or
                  feature_vector['admin_permissions'] == 1 and feature_vector['mfa_enabled'] == 0):
                label = 1  # Insecure
            elif (feature_vector['encryption_enabled'] == 1 and
                  feature_vector['logging_enabled'] == 1 and
                  feature_vector['mfa_enabled'] == 1):
                label = 0  # Secure
            else:
                # Random assignment with bias towards insecure
                label = np.random.choice([0, 1, 2], p=[0.4, 0.5, 0.1])
            
            features.append(list(feature_vector.values()))
            labels.append(label)
        
        self.feature_names = list(feature_vector.keys())
        
        X = np.array(features)
        y = np.array(labels)
        
        # Scale features
        X = self.scaler.fit_transform(X)
        
        return X, y
    
    def extract_features_from_data(self, data):
        """Extract ML features from IaC data"""
        features = []
        
        for idx, row in data.iterrows():
            feature_vector = {
                'port_exposure': self._extract_port(row),
                'cidr_range': self._extract_cidr(row),
                'encryption_enabled': self._check_encryption(row),
                'public_access': self._check_public_access(row),
                'admin_permissions': self._check_admin_perms(row),
                'mfa_enabled': self._check_mfa(row),
                'logging_enabled': self._check_logging(row),
                'versioning_enabled': self._check_versioning(row),
                'hardcoded_secrets': self._check_secrets(row),
                'resource_complexity': self._calculate_complexity(row)
            }
            features.append(list(feature_vector.values()))
        
        return np.array(features)
    
    def _extract_port(self, row):
        """Extract port number from row"""
        for col in row.index:
            val = str(row[col]).lower()
            if 'port' in col.lower() or 'port' in val:
                try:
                    # Extract numeric port
                    import re
                    match = re.search(r'\d+', val)
                    if match:
                        return int(match.group())
                except:
                    pass
        return 0
    
    def _extract_cidr(self, row):
        """Extract CIDR range"""
        for col in row.index:
            val = str(row[col]).lower()
            if 'cidr' in col.lower() or '/' in val:
                if '0.0.0.0/0' in val or '::/0' in val:
                    return 0  # Public
                try:
                    import re
                    match = re.search(r'/(\d+)', val)
                    if match:
                        return int(match.group(1))
                except:
                    pass
        return 32  # Default to private
    
    def _check_encryption(self, row):
        """Check if encryption is enabled"""
        for col in row.index:
            val = str(row[col]).lower()
            if 'encrypt' in col.lower() or 'encrypt' in val:
                if 'true' in val or 'enabled' in val or 'yes' in val:
                    return 1
                if 'false' in val or 'disabled' in val or 'no' in val:
                    return 0
        return 0  # Default to not encrypted
    
    def _check_public_access(self, row):
        """Check if resource has public access"""
        for col in row.index:
            val = str(row[col]).lower()
            if 'public' in col.lower() or 'public' in val:
                if 'true' in val or 'enabled' in val or 'yes' in val:
                    return 1
        return 0
    
    def _check_admin_perms(self, row):
        """Check for admin permissions"""
        for col in row.index:
            val = str(row[col]).lower()
            if 'admin' in val or 'root' in val or '*' in val:
                return 1
        return 0
    
    def _check_mfa(self, row):
        """Check if MFA is enabled"""
        for col in row.index:
            val = str(row[col]).lower()
            if 'mfa' in col.lower() or '2fa' in col.lower():
                if 'true' in val or 'enabled' in val:
                    return 1
        return 0
    
    def _check_logging(self, row):
        """Check if logging is enabled"""
        for col in row.index:
            val = str(row[col]).lower()
            if 'log' in col.lower():
                if 'true' in val or 'enabled' in val:
                    return 1
        return 0
    
    def _check_versioning(self, row):
        """Check if versioning is enabled"""
        for col in row.index:
            val = str(row[col]).lower()
            if 'version' in col.lower():
                if 'true' in val or 'enabled' in val:
                    return 1
        return 0
    
    def _check_secrets(self, row):
        """Check for hardcoded secrets"""
        for col in row.index:
            val = str(row[col])
            # Simple pattern matching for secrets
            if any(keyword in val.lower() for keyword in ['password', 'secret', 'key', 'token']):
                # Check if it looks like a hardcoded value (not a reference)
                if not any(ref in val.lower() for ref in ['var.', 'env.', 'secret.', 'parameter']):
                    return 1
        return 0
    
    def _calculate_complexity(self, row):
        """Calculate resource complexity"""
        # Simple complexity based on number of non-null fields
        return sum(1 for val in row if pd.notna(val) and str(val).strip())
    
    def predict(self, data):
        """Make predictions using ensemble of models"""
        if not self.is_trained:
            self.train_models()
        
        # Extract features
        X = self.extract_features_from_data(data)
        
        # Scale features
        X_scaled = self.scaler.transform(X)
        
        # Get predictions from each model
        rf_pred = self.models['random_forest'].predict(X_scaled)
        rf_proba = self.models['random_forest'].predict_proba(X_scaled)
        
        xgb_pred = self.models['xgboost'].predict(X_scaled)
        xgb_proba = self.models['xgboost'].predict_proba(X_scaled)
        
        # Isolation Forest (anomaly detection)
        iso_pred = self.models['isolation_forest'].predict(X_scaled)
        # Convert: -1 (anomaly) -> 2 (malicious), 1 (normal) -> 0 (secure)
        iso_pred = np.where(iso_pred == -1, 2, 0)
        
        # Ensemble predictions (weighted voting)
        predictions = []
        for i in range(len(X)):
            # Combine probabilities
            combined_proba = (rf_proba[i] + xgb_proba[i]) / 2
            
            # Get class with highest probability
            pred_class = np.argmax(combined_proba)
            
            # If isolation forest detected anomaly, increase malicious probability
            if iso_pred[i] == 2:
                pred_class = max(pred_class, 1)  # At least insecure
            
            confidence = float(np.max(combined_proba))
            
            predictions.append({
                'classification': ['Secure', 'Insecure', 'Malicious'][pred_class],
                'confidence': confidence,
                'rf_prediction': int(rf_pred[i]),
                'xgb_prediction': int(xgb_pred[i]),
                'anomaly_detected': bool(iso_pred[i] == 2),
                'probabilities': {
                    'secure': float(combined_proba[0]),
                    'insecure': float(combined_proba[1]) if len(combined_proba) > 1 else 0,
                    'malicious': float(combined_proba[2]) if len(combined_proba) > 2 else 0
                }
            })
        
        return predictions
    
    def get_feature_importance(self):
        """Get feature importance from Random Forest"""
        if 'random_forest' not in self.models:
            return {}
        
        importance = self.models['random_forest'].feature_importances_
        feature_importance = dict(zip(self.feature_names, importance))
        
        # Sort by importance
        return dict(sorted(feature_importance.items(), key=lambda x: x[1], reverse=True))
    
    def save_models(self):
        """Save trained models to disk"""
        os.makedirs('models', exist_ok=True)
        
        for name, model in self.models.items():
            joblib.dump(model, f'models/{name}.pkl')
        
        joblib.dump(self.scaler, 'models/scaler.pkl')
        joblib.dump(self.feature_names, 'models/feature_names.pkl')
    
    def load_models(self):
        """Load pre-trained models from disk"""
        try:
            if os.path.exists('models'):
                self.models['random_forest'] = joblib.load('models/random_forest.pkl')
                self.models['xgboost'] = joblib.load('models/xgboost.pkl')
                self.models['isolation_forest'] = joblib.load('models/isolation_forest.pkl')
                self.scaler = joblib.load('models/scaler.pkl')
                self.feature_names = joblib.load('models/feature_names.pkl')
                self.is_trained = True
                print("✅ Loaded pre-trained ML models")
        except Exception as e:
            print(f"ℹ️  No pre-trained models found, will train new models")
            self.is_trained = False
