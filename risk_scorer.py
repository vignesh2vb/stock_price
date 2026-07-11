import numpy as np

class RiskScorer:
    """Risk scoring and severity classification engine"""
    
    def __init__(self):
        self.severity_weights = {
            'Critical': 100,
            'High': 75,
            'Medium': 50,
            'Low': 25
        }
        
        self.classification_weights = {
            'Malicious': 100,
            'Insecure': 60,
            'Secure': 0
        }
    
    def calculate_scores(self, results, features):
        """Calculate risk scores for each resource"""
        risk_scores = []
        
        for i, result in enumerate(results):
            score = self._calculate_individual_score(result, features[i])
            risk_scores.append(score)
        
        return risk_scores
    
    def _calculate_individual_score(self, result, feature):
        """Calculate risk score for individual resource"""
        base_score = 0
        
        # Classification-based score
        classification = result['classification']
        base_score += self.classification_weights.get(classification, 0)
        
        # Vulnerability-based score
        vulnerabilities = result.get('vulnerabilities', [])
        for vuln in vulnerabilities:
            severity = vuln.get('severity', 'Low')
            base_score += self.severity_weights.get(severity, 0) * 0.3
        
        # ML confidence adjustment
        confidence = result.get('confidence', 0.5)
        if classification != 'Secure':
            base_score *= confidence
        
        # Anomaly detection boost
        if result.get('anomaly_detected', False):
            base_score *= 1.2
        
        # Feature-based adjustments
        if feature.get('network_exposure') == 'public':
            base_score *= 1.3
        
        if feature.get('encryption_status') == 'disabled':
            base_score *= 1.2
        
        if feature.get('access_policy') == 'overprivileged':
            base_score *= 1.25
        
        # Normalize to 0-100
        risk_score = min(100, max(0, base_score))
        
        # Determine severity level
        severity = self._score_to_severity(risk_score)
        
        # Calculate feature importance
        feature_importance = self._calculate_feature_importance(result, feature)
        
        return {
            'risk_score': risk_score,
            'severity': severity,
            'classification': classification,
            'confidence': confidence,
            'feature_importance': feature_importance,
            'explanation': self._generate_explanation(result, feature, risk_score)
        }
    
    def _score_to_severity(self, score):
        """Convert risk score to severity level"""
        if score >= 80:
            return 'Critical'
        elif score >= 60:
            return 'High'
        elif score >= 40:
            return 'Medium'
        else:
            return 'Low'
    
    def _calculate_feature_importance(self, result, feature):
        """Calculate which features contributed most to the risk score"""
        importance = {}
        
        # Network exposure
        if feature.get('network_exposure') == 'public':
            importance['network_exposure'] = 0.3
        
        # Encryption
        if feature.get('encryption_status') == 'disabled':
            importance['encryption'] = 0.25
        
        # Access policy
        if feature.get('access_policy') == 'overprivileged':
            importance['access_policy'] = 0.25
        
        # Authentication
        if feature.get('authentication') == 'mfa_disabled':
            importance['authentication'] = 0.15
        
        # Logging
        if feature.get('logging_status') == 'disabled':
            importance['logging'] = 0.1
        
        # Vulnerabilities
        vuln_count = result.get('vulnerability_count', 0)
        if vuln_count > 0:
            importance['vulnerabilities'] = min(0.4, vuln_count * 0.1)
        
        # Normalize
        total = sum(importance.values())
        if total > 0:
            importance = {k: v/total for k, v in importance.items()}
        
        # Sort by importance
        return dict(sorted(importance.items(), key=lambda x: x[1], reverse=True))
    
    def _generate_explanation(self, result, feature, risk_score):
        """Generate human-readable explanation of risk score"""
        explanations = []
        
        classification = result['classification']
        confidence = result.get('confidence', 0)
        
        # Main classification
        explanations.append(
            f"Resource classified as {classification} with {confidence*100:.1f}% confidence"
        )
        
        # Vulnerabilities
        vulnerabilities = result.get('vulnerabilities', [])
        if vulnerabilities:
            critical_vulns = [v for v in vulnerabilities if v['severity'] == 'Critical']
            high_vulns = [v for v in vulnerabilities if v['severity'] == 'High']
            
            if critical_vulns:
                explanations.append(
                    f"Found {len(critical_vulns)} critical vulnerability(ies)"
                )
            if high_vulns:
                explanations.append(
                    f"Found {len(high_vulns)} high severity vulnerability(ies)"
                )
        
        # Network exposure
        if feature.get('network_exposure') == 'public':
            explanations.append("Resource is publicly exposed")
        
        # Encryption
        if feature.get('encryption_status') == 'disabled':
            explanations.append("Encryption is not enabled")
        
        # Access policy
        if feature.get('access_policy') == 'overprivileged':
            explanations.append("Overly permissive access policy detected")
        
        # Anomaly
        if result.get('anomaly_detected', False):
            explanations.append("Anomalous pattern detected by ML model")
        
        return ' | '.join(explanations)
    
    def calculate_overall_score(self, risk_scores):
        """Calculate overall security score for all resources"""
        if not risk_scores:
            return {
                'score': 100,
                'grade': 'A',
                'total_resources': 0,
                'critical_issues': 0,
                'high_issues': 0,
                'medium_issues': 0,
                'low_issues': 0
            }
        
        # Count by severity
        severity_counts = {
            'Critical': 0,
            'High': 0,
            'Medium': 0,
            'Low': 0
        }
        
        total_risk = 0
        for score_info in risk_scores:
            severity = score_info['severity']
            severity_counts[severity] += 1
            total_risk += score_info['risk_score']
        
        # Calculate average risk
        avg_risk = total_risk / len(risk_scores)
        
        # Convert to security score (inverse of risk)
        security_score = max(0, 100 - avg_risk)
        
        # Determine grade
        grade = self._score_to_grade(security_score)
        
        return {
            'score': security_score,
            'grade': grade,
            'total_resources': len(risk_scores),
            'critical_issues': severity_counts['Critical'],
            'high_issues': severity_counts['High'],
            'medium_issues': severity_counts['Medium'],
            'low_issues': severity_counts['Low'],
            'avg_risk': avg_risk
        }
    
    def _score_to_grade(self, score):
        """Convert security score to letter grade"""
        if score >= 90:
            return 'A'
        elif score >= 80:
            return 'B'
        elif score >= 70:
            return 'C'
        elif score >= 60:
            return 'D'
        else:
            return 'F'
    
    def generate_recommendations(self, risk_scores):
        """Generate prioritized security recommendations"""
        recommendations = []
        
        # Group by severity
        critical_items = [s for s in risk_scores if s['severity'] == 'Critical']
        high_items = [s for s in risk_scores if s['severity'] == 'High']
        
        if critical_items:
            recommendations.append({
                'priority': 'Critical',
                'count': len(critical_items),
                'action': 'Immediate action required',
                'description': 'Address critical security vulnerabilities immediately to prevent potential breaches'
            })
        
        if high_items:
            recommendations.append({
                'priority': 'High',
                'count': len(high_items),
                'action': 'Address within 24 hours',
                'description': 'Fix high severity issues to significantly improve security posture'
            })
        
        # Feature-based recommendations
        feature_issues = {}
        for score_info in risk_scores:
            for feature, importance in score_info.get('feature_importance', {}).items():
                if importance > 0.2:  # Significant contribution
                    feature_issues[feature] = feature_issues.get(feature, 0) + 1
        
        # Top feature recommendations
        for feature, count in sorted(feature_issues.items(), key=lambda x: x[1], reverse=True)[:3]:
            recommendations.append({
                'priority': 'Medium',
                'count': count,
                'action': f'Review {feature} configuration',
                'description': self._get_feature_recommendation(feature)
            })
        
        return recommendations
    
    def _get_feature_recommendation(self, feature):
        """Get recommendation text for a feature"""
        recommendations = {
            'network_exposure': 'Restrict network access to only necessary IP ranges',
            'encryption': 'Enable encryption at rest and in transit for all resources',
            'access_policy': 'Implement principle of least privilege for all access policies',
            'authentication': 'Enable multi-factor authentication for all user accounts',
            'logging': 'Enable comprehensive logging for audit and compliance',
            'vulnerabilities': 'Address detected vulnerabilities according to severity'
        }
        
        return recommendations.get(feature, 'Review and improve security configuration')
