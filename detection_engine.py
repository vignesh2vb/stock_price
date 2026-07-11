import pandas as pd
import numpy as np
import re

class DetectionEngine:
    """Rule-based detection engine for IaC security patterns"""
    
    def __init__(self):
        self.rules = self._initialize_rules()
    
    def _initialize_rules(self):
        """Initialize security detection rules"""
        return {
            'open_security_group': {
                'pattern': r'0\.0\.0\.0/0|::/0',
                'severity': 'Critical',
                'description': 'Security group allows unrestricted access from anywhere',
                'recommendation': 'Restrict access to specific IP ranges'
            },
            'ssh_open_to_world': {
                'pattern': r'(port.*22|22.*port).*0\.0\.0\.0',
                'severity': 'Critical',
                'description': 'SSH port (22) is open to the internet',
                'recommendation': 'Restrict SSH access to known IP addresses only'
            },
            'rdp_open_to_world': {
                'pattern': r'(port.*3389|3389.*port).*0\.0\.0\.0',
                'severity': 'Critical',
                'description': 'RDP port (3389) is open to the internet',
                'recommendation': 'Restrict RDP access to known IP addresses only'
            },
            'public_storage': {
                'pattern': r'public.*true|acl.*public',
                'severity': 'High',
                'description': 'Storage bucket is publicly accessible',
                'recommendation': 'Set bucket to private unless public access is required'
            },
            'no_encryption': {
                'pattern': r'encrypt.*false|encryption.*disabled',
                'severity': 'High',
                'description': 'Encryption is disabled',
                'recommendation': 'Enable encryption at rest and in transit'
            },
            'admin_permissions': {
                'pattern': r'admin|root|\*:\*',
                'severity': 'High',
                'description': 'Overly permissive admin/root access detected',
                'recommendation': 'Follow principle of least privilege'
            },
            'hardcoded_secrets': {
                'pattern': r'password\s*=\s*["\'][^"\']+["\']|secret\s*=\s*["\'][^"\']+["\']|key\s*=\s*["\'][^"\']+["\']',
                'severity': 'Critical',
                'description': 'Hardcoded credentials detected',
                'recommendation': 'Use secret management service (e.g., AWS Secrets Manager, Azure Key Vault)'
            },
            'no_mfa': {
                'pattern': r'mfa.*false|multi.*factor.*disabled',
                'severity': 'Medium',
                'description': 'Multi-factor authentication is not enabled',
                'recommendation': 'Enable MFA for all user accounts'
            },
            'no_logging': {
                'pattern': r'logging.*false|log.*disabled',
                'severity': 'Medium',
                'description': 'Logging is disabled',
                'recommendation': 'Enable logging for audit and compliance'
            },
            'no_versioning': {
                'pattern': r'versioning.*false|version.*disabled',
                'severity': 'Low',
                'description': 'Versioning is disabled',
                'recommendation': 'Enable versioning for data protection'
            },
            'insecure_protocol': {
                'pattern': r'http://|protocol.*http[^s]',
                'severity': 'Medium',
                'description': 'Insecure HTTP protocol detected',
                'recommendation': 'Use HTTPS for secure communication'
            },
            'wildcard_permissions': {
                'pattern': r'action.*\*|resource.*\*',
                'severity': 'High',
                'description': 'Wildcard permissions detected',
                'recommendation': 'Specify explicit permissions instead of wildcards'
            }
        }
    
    def extract_features(self, data):
        """Extract security-relevant features from IaC data"""
        features = []
        
        for idx, row in data.iterrows():
            feature = {
                'index': idx,
                'resource_type': self._detect_resource_type(row),
                'network_exposure': self._check_network_exposure(row),
                'access_policy': self._analyze_access_policy(row),
                'encryption_status': self._check_encryption_status(row),
                'authentication': self._check_authentication(row),
                'logging_status': self._check_logging_status(row),
                'data_protection': self._check_data_protection(row),
                'raw_data': row.to_dict()
            }
            features.append(feature)
        
        return features
    
    def _detect_resource_type(self, row):
        """Detect the type of cloud resource"""
        row_str = ' '.join([str(v).lower() for v in row.values if pd.notna(v)])
        
        resource_types = {
            'security_group': ['security', 'group', 'firewall', 'sg'],
            'storage': ['bucket', 's3', 'blob', 'storage'],
            'compute': ['instance', 'vm', 'ec2', 'compute'],
            'database': ['database', 'db', 'rds', 'sql'],
            'iam': ['iam', 'role', 'policy', 'user', 'permission'],
            'network': ['vpc', 'subnet', 'network', 'vnet'],
            'load_balancer': ['load', 'balancer', 'lb', 'elb', 'alb'],
            'lambda': ['lambda', 'function', 'serverless']
        }
        
        for resource_type, keywords in resource_types.items():
            if any(keyword in row_str for keyword in keywords):
                return resource_type
        
        return 'unknown'
    
    def _check_network_exposure(self, row):
        """Check network exposure level"""
        row_str = ' '.join([str(v).lower() for v in row.values if pd.notna(v)])
        
        if '0.0.0.0/0' in row_str or '::/0' in row_str:
            return 'public'
        elif 'public' in row_str:
            return 'public'
        elif 'private' in row_str:
            return 'private'
        else:
            return 'unknown'
    
    def _analyze_access_policy(self, row):
        """Analyze access policy configuration"""
        row_str = ' '.join([str(v).lower() for v in row.values if pd.notna(v)])
        
        if 'admin' in row_str or 'root' in row_str or '*:*' in row_str:
            return 'overprivileged'
        elif 'read' in row_str and 'write' not in row_str:
            return 'read_only'
        elif 'write' in row_str:
            return 'read_write'
        else:
            return 'unknown'
    
    def _check_encryption_status(self, row):
        """Check encryption configuration"""
        row_str = ' '.join([str(v).lower() for v in row.values if pd.notna(v)])
        
        if 'encrypt' in row_str:
            if 'true' in row_str or 'enabled' in row_str:
                return 'enabled'
            elif 'false' in row_str or 'disabled' in row_str:
                return 'disabled'
        
        return 'unknown'
    
    def _check_authentication(self, row):
        """Check authentication configuration"""
        row_str = ' '.join([str(v).lower() for v in row.values if pd.notna(v)])
        
        if 'mfa' in row_str or '2fa' in row_str:
            if 'true' in row_str or 'enabled' in row_str:
                return 'mfa_enabled'
            else:
                return 'mfa_disabled'
        
        return 'unknown'
    
    def _check_logging_status(self, row):
        """Check logging configuration"""
        row_str = ' '.join([str(v).lower() for v in row.values if pd.notna(v)])
        
        if 'log' in row_str:
            if 'true' in row_str or 'enabled' in row_str:
                return 'enabled'
            elif 'false' in row_str or 'disabled' in row_str:
                return 'disabled'
        
        return 'unknown'
    
    def _check_data_protection(self, row):
        """Check data protection features"""
        row_str = ' '.join([str(v).lower() for v in row.values if pd.notna(v)])
        
        features = []
        
        if 'version' in row_str and ('true' in row_str or 'enabled' in row_str):
            features.append('versioning')
        
        if 'backup' in row_str and ('true' in row_str or 'enabled' in row_str):
            features.append('backup')
        
        if 'replication' in row_str:
            features.append('replication')
        
        return features if features else ['none']
    
    def detect_patterns(self, data):
        """Detect security patterns using rules"""
        detections = []
        
        for idx, row in data.iterrows():
            row_str = ' '.join([str(v).lower() for v in row.values if pd.notna(v)])
            
            vulnerabilities = []
            
            # Check each rule
            for rule_name, rule_config in self.rules.items():
                if re.search(rule_config['pattern'], row_str, re.IGNORECASE):
                    vulnerabilities.append({
                        'rule': rule_name,
                        'severity': rule_config['severity'],
                        'description': rule_config['description'],
                        'recommendation': rule_config['recommendation']
                    })
            
            # Determine classification
            if any(v['severity'] == 'Critical' for v in vulnerabilities):
                classification = 'Malicious'
            elif vulnerabilities:
                classification = 'Insecure'
            else:
                classification = 'Secure'
            
            detections.append({
                'index': idx,
                'classification': classification,
                'vulnerabilities': vulnerabilities,
                'vulnerability_count': len(vulnerabilities)
            })
        
        return detections
    
    def combine_results(self, ml_predictions, rule_detections):
        """Combine ML predictions with rule-based detections"""
        combined = []
        
        for i in range(len(ml_predictions)):
            ml_pred = ml_predictions[i]
            rule_det = rule_detections[i]
            
            # Determine final classification (take the more severe one)
            severity_order = {'Secure': 0, 'Insecure': 1, 'Malicious': 2}
            
            ml_severity = severity_order[ml_pred['classification']]
            rule_severity = severity_order[rule_det['classification']]
            
            final_severity = max(ml_severity, rule_severity)
            final_classification = list(severity_order.keys())[final_severity]
            
            # Combine information
            result = {
                'classification': final_classification,
                'ml_classification': ml_pred['classification'],
                'rule_classification': rule_det['classification'],
                'confidence': ml_pred['confidence'],
                'anomaly_detected': ml_pred.get('anomaly_detected', False),
                'vulnerabilities': rule_det['vulnerabilities'],
                'vulnerability_count': rule_det['vulnerability_count'],
                'probabilities': ml_pred.get('probabilities', {}),
                'resource_type': 'Unknown',
                'severity': self._determine_severity(rule_det['vulnerabilities']),
                'description': self._generate_description(final_classification, rule_det['vulnerabilities']),
                'recommendation': self._generate_recommendation(rule_det['vulnerabilities'])
            }
            
            combined.append(result)
        
        return combined
    
    def _determine_severity(self, vulnerabilities):
        """Determine overall severity from vulnerabilities"""
        if not vulnerabilities:
            return 'Low'
        
        severities = [v['severity'] for v in vulnerabilities]
        
        if 'Critical' in severities:
            return 'Critical'
        elif 'High' in severities:
            return 'High'
        elif 'Medium' in severities:
            return 'Medium'
        else:
            return 'Low'
    
    def _generate_description(self, classification, vulnerabilities):
        """Generate description of findings"""
        if classification == 'Secure':
            return 'No security issues detected'
        
        if not vulnerabilities:
            return f'Classified as {classification} by ML model'
        
        descriptions = [v['description'] for v in vulnerabilities[:3]]  # Top 3
        return '; '.join(descriptions)
    
    def _generate_recommendation(self, vulnerabilities):
        """Generate security recommendations"""
        if not vulnerabilities:
            return 'Continue following security best practices'
        
        recommendations = [v['recommendation'] for v in vulnerabilities[:3]]  # Top 3
        return '; '.join(recommendations)
