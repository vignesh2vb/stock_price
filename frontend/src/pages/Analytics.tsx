import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, 
  Legend, ResponsiveContainer, ReferenceLine 
} from 'recharts';
import { 
  TrendingUp, 
  Activity, 
  Grid,
  Info,
  Sliders
} from 'lucide-react';

interface ModelMetric {
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  roc_auc: number;
  confusion_matrix: number[][];
  roc_curve: {
    fpr: number[];
    tpr: number[];
  };
}

export default function Analytics() {
  const [metrics, setMetrics] = useState<Record<string, ModelMetric>>({});
  const [selectedModel, setSelectedModel] = useState('logistic_regression');
  const [loading, setLoading] = useState(true);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/models/metrics');
      if (res.data.success) {
        setMetrics(res.data.metrics);
        
        // Auto-select first available model key
        const keys = Object.keys(res.data.metrics);
        if (keys.length > 0 && !keys.includes(selectedModel)) {
          setSelectedModel(keys[0]);
        }
      }
    } catch (e) {
      console.error("Error fetching metrics:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  const modelsList = [
    { id: 'logistic_regression', name: 'Logistic Regression' },
    { id: 'naive_bayes', name: 'Naive Bayes' },
    { id: 'svm', name: 'Support Vector Machine (SVM)' },
    { id: 'random_forest', name: 'Random Forest' },
    { id: 'xgboost', name: 'XGBoost Ensemble' },
    { id: 'lstm', name: 'LSTM Deep Learning (Simulated)' },
    { id: 'bert', name: 'BERT Transformer (Simulated)' },
  ];

  // Map backend key to display name
  const modelNameMap: Record<string, string> = {
    'logistic_regression': 'Logistic Reg.',
    'naive_bayes': 'Naive Bayes',
    'svm': 'SVM',
    'random_forest': 'Random Forest',
    'xgboost': 'XGBoost',
    'lstm': 'LSTM Neural Net',
    'bert': 'BERT Transformer'
  };

  // 1. Data for general bar chart comparing metrics
  const getComparisonData = () => {
    if (Object.keys(metrics).length === 0) return [];
    return Object.entries(metrics).map(([key, val]) => ({
      name: modelNameMap[key] || key,
      Accuracy: Math.round(val.accuracy * 100),
      F1: Math.round(val.f1_score * 100),
      AUC: Math.round(val.roc_auc * 100)
    }));
  };

  // 2. Data for active model ROC curve line chart
  const getRocCurveData = () => {
    const active = metrics[selectedModel];
    if (!active || !active.roc_curve) {
      return [
        { fpr: 0, tpr: 0 },
        { fpr: 0.1, tpr: 0.3 },
        { fpr: 0.3, tpr: 0.7 },
        { fpr: 0.5, tpr: 0.85 },
        { fpr: 0.8, tpr: 0.95 },
        { fpr: 1.0, tpr: 1.0 },
      ];
    }
    
    const { fpr, tpr } = active.roc_curve;
    return fpr.map((val, idx) => ({
      fpr: Math.round(val * 100) / 100,
      tpr: Math.round(tpr[idx] * 100) / 100
    }));
  };

  const comparisonData = getComparisonData();
  const rocCurveData = getRocCurveData();
  const activeMetrics = metrics[selectedModel];

  // Helper to color code confusion matrix cells
  const getCellColor = (value: number, rowIdx: number, colIdx: number) => {
    if (rowIdx === colIdx) {
      // Diagonal: true positives
      if (value > 25) return 'bg-emerald-500 text-white';
      if (value > 15) return 'bg-emerald-400 text-white';
      return 'bg-emerald-200 text-emerald-900';
    } else {
      // Off-diagonal: errors
      if (value > 10) return 'bg-rose-200 text-rose-900 font-semibold';
      if (value > 4) return 'bg-rose-100 text-rose-800';
      return 'bg-slate-50 text-slate-400';
    }
  };

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      
      {/* Metrics Performance Comparison Row */}
      <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm space-y-6">
        <div>
          <h3 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
            <TrendingUp className="text-violet-500" size={20} />
            <span>Multi-Model Benchmark Comparison</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Benchmark accuracy, F1-scores, and ROC-AUC metrics across trained models.</p>
        </div>

        {loading ? (
          <div className="py-20 flex justify-center">
            <div className="w-8 h-8 border-3 border-violet-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : comparisonData.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-sm">
            Seeding pipeline data. Please wait or reload metrics.
          </div>
        ) : (
          <div className="h-80 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ left: 10, right: 10, top: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Accuracy" fill="#8b5cf6" radius={[4, 4, 0, 0]} barSize={18} />
                <Bar dataKey="F1" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={18} />
                <Bar dataKey="AUC" fill="#06b6d4" radius={[4, 4, 0, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Grid: Confusion Matrix & ROC Curves for Selected Model */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Interactive Confusion Matrix */}
        <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <Grid className="text-violet-500" size={18} />
                <span>Confusion Matrix Matrix</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">True vs Predicted classifications mapping accuracy diagonals.</p>
            </div>
            
            <div className="flex items-center space-x-2">
              <Sliders size={14} className="text-slate-400" />
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none"
              >
                {modelsList.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          </div>

          {!activeMetrics ? (
            <div className="py-16 flex justify-center text-slate-400 text-sm">
              Model metrics not available.
            </div>
          ) : (
            <div className="mt-8 space-y-6 flex flex-col items-center">
              {/* Matrix Layout */}
              <div className="relative grid grid-cols-4 gap-2 w-full max-w-[340px]">
                {/* Top Corner Spacer */}
                <div></div>
                
                {/* Column Headers (Predicted) */}
                <div className="col-span-3 grid grid-cols-3 text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <div>Pred Neg</div>
                  <div>Pred Neu</div>
                  <div>Pred Pos</div>
                </div>

                {/* Matrix Rows */}
                {['True Neg', 'True Neu', 'True Pos'].map((label, rIdx) => (
                  <React.Fragment key={rIdx}>
                    {/* Row Header */}
                    <div className="flex items-center text-[10px] font-bold text-slate-400 uppercase tracking-wider pr-1">
                      {label}
                    </div>
                    {/* Cells */}
                    {activeMetrics.confusion_matrix[rIdx]?.map((val, cIdx) => (
                      <div
                        key={cIdx}
                        className={`aspect-square rounded-lg flex flex-col items-center justify-center transition-all duration-300 font-mono text-sm border border-white ${getCellColor(val, rIdx, cIdx)}`}
                      >
                        <span className="font-bold">{val}</span>
                      </div>
                    ))}
                  </React.Fragment>
                ))}
              </div>

              {/* Informative Legend */}
              <div className="flex items-center space-x-4 text-xs text-slate-400 border-t border-slate-50 pt-4 w-full justify-center">
                <div className="flex items-center space-x-1.5">
                  <div className="w-2.5 h-2.5 bg-emerald-400 rounded"></div>
                  <span>True Hits</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <div className="w-2.5 h-2.5 bg-rose-200 rounded"></div>
                  <span>Misclassified</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ROC Curves */}
        <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <Activity className="text-violet-500" size={18} />
              <span>ROC (Receiver Operating Characteristic) Curve</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">True Positive Rate vs False Positive Rate for {modelNameMap[selectedModel] || selectedModel}.</p>
          </div>

          <div className="h-60 w-full mt-6">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rocCurveData} margin={{ left: -10, right: 10, top: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="fpr" label={{ value: 'FPR (False Positive Rate)', position: 'insideBottom', offset: -5, fontSize: 10, fill: '#94a3b8' }} stroke="#94a3b8" fontSize={11} type="number" domain={[0, 1]} />
                <YAxis label={{ value: 'TPR (True Positive Rate)', angle: -90, position: 'insideLeft', offset: 10, fontSize: 10, fill: '#94a3b8' }} stroke="#94a3b8" fontSize={11} type="number" domain={[0, 1]} />
                <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 1, y: 1 }]} stroke="#cbd5e1" strokeDasharray="5 5" />
                <Line type="monotone" dataKey="tpr" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} name="Model ROC" />
              </LineChart>
            </ResponsiveContainer>
          </div>
          
          <div className="border-t border-slate-50 pt-4 flex justify-between items-center text-xs text-slate-500">
            <div className="flex items-center space-x-1">
              <Info size={14} className="text-slate-400" />
              <span>Diagonal line indicates a random classifier baseline.</span>
            </div>
            <div className="font-semibold text-slate-700">
              AUC: {activeMetrics ? Math.round(activeMetrics.roc_auc * 100) / 100 : 'N/A'}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
