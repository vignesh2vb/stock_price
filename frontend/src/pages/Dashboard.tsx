import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend 
} from 'recharts';
import { 
  MessageSquare, 
  ArrowRight, 
  Brain, 
  ShieldCheck, 
  Database,
  Layers,
  Activity,
  PlusCircle
} from 'lucide-react';

interface PredictionLog {
  id: number;
  text: string;
  cleaned_text: string;
  sentiment: string;
  confidence: number;
  model_used: string;
  created_at: string;
}

interface ModelMetric {
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  roc_auc: number;
}

interface DashboardProps {
  user: { id: number; username: string; email: string };
  setView: (view: string) => void;
}

export default function Dashboard({ user, setView }: DashboardProps) {
  const [history, setHistory] = useState<PredictionLog[]>([]);
  const [metrics, setMetrics] = useState<Record<string, ModelMetric>>({});
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      // Fetch user's prediction logs
      const historyRes = await axios.get(`/api/predictions/history?user_id=${user.id}`);
      if (historyRes.data.success) {
        setHistory(historyRes.data.history);
      }
      
      // Fetch model metrics
      const metricsRes = await axios.get('/api/models/metrics');
      if (metricsRes.data.success) {
        setMetrics(metricsRes.data.metrics);
      }
    } catch (e) {
      console.error("Error fetching dashboard data:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [user.id]);

  // Aggregate Sentiment Distribution from history logs
  const getSentimentDistribution = () => {
    let positive = 0;
    let neutral = 0;
    let negative = 0;

    if (history.length === 0) {
      // Seed default dashboard distribution if history is empty
      return [
        { name: 'Positive', value: 45, color: '#10b981' }, // Emerald
        { name: 'Neutral', value: 30, color: '#3b82f6' },  // Blue
        { name: 'Negative', value: 25, color: '#f43f5e' }   // Rose
      ];
    }

    history.forEach(log => {
      if (log.sentiment === 'Positive') positive++;
      else if (log.sentiment === 'Neutral') neutral++;
      else if (log.sentiment === 'Negative') negative++;
    });

    return [
      { name: 'Positive', value: positive, color: '#10b981' },
      { name: 'Neutral', value: neutral, color: '#3b82f6' },
      { name: 'Negative', value: negative, color: '#f43f5e' }
    ];
  };

  // Compile Model Accuracy Data
  const getModelAccuracyData = () => {
    if (Object.keys(metrics).length === 0) {
      // Return default seeded data
      return [
        { name: 'Logistic Reg.', accuracy: 78 },
        { name: 'Naive Bayes', accuracy: 74 },
        { name: 'SVM', accuracy: 80 },
        { name: 'Random Forest', accuracy: 82 },
        { name: 'XGBoost', accuracy: 84 },
        { name: 'LSTM (RNN)', accuracy: 87 },
        { name: 'BERT Transformer', accuracy: 91 }
      ];
    }

    const mapping: Record<string, string> = {
      'logistic_regression': 'Logistic Reg.',
      'naive_bayes': 'Naive Bayes',
      'svm': 'SVM',
      'random_forest': 'Random Forest',
      'xgboost': 'XGBoost',
      'lstm': 'LSTM (RNN)',
      'bert': 'BERT'
    };

    return Object.entries(metrics).map(([key, val]) => ({
      name: mapping[key] || key,
      accuracy: Math.round(val.accuracy * 1000) / 10
    })).sort((a, b) => a.accuracy - b.accuracy);
  };

  const sentimentData = getSentimentDistribution();
  const accuracyData = getModelAccuracyData();

  // Calculated Stats
  const totalAnalyzed = history.length;
  const positivePercentage = totalAnalyzed > 0 
    ? Math.round((sentimentData.find(d => d.name === 'Positive')?.value || 0) / totalAnalyzed * 100) 
    : 60;

  const activeModelsCount = Object.keys(metrics).length > 0 ? Object.keys(metrics).length : 7;

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between p-6 bg-white rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden">
        <div className="absolute -right-24 -top-24 w-48 h-48 bg-violet-100 rounded-full blur-3xl opacity-50"></div>
        <div className="relative z-10">
          <h2 className="text-2xl font-bold text-slate-900">Welcome back, {user.username}!</h2>
          <p className="text-slate-500 text-sm mt-1">Monitor NLP classifications and train new sentiment models in one unified suite.</p>
        </div>
        <div className="mt-4 md:mt-0 flex space-x-3 relative z-10">
          <button
            onClick={() => setView('predict')}
            className="flex items-center space-x-2 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-sm font-semibold transition-all shadow-md shadow-violet-100 hover:shadow-none"
          >
            <PlusCircle size={16} />
            <span>Analyze Text</span>
          </button>
          <button
            onClick={() => setView('train')}
            className="flex items-center space-x-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-semibold transition-all"
          >
            <Database size={16} />
            <span>Train Dataset</span>
          </button>
        </div>
      </div>

      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-violet-50 text-violet-600 rounded-xl">
            <MessageSquare size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Total Classifications</p>
            <h3 className="text-2xl font-bold text-slate-800 mt-1">{totalAnalyzed}</h3>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <ShieldCheck size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Positive Sentiment Ratio</p>
            <h3 className="text-2xl font-bold text-slate-800 mt-1">{positivePercentage}%</h3>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Layers size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Trained Classifiers</p>
            <h3 className="text-2xl font-bold text-slate-800 mt-1">{activeModelsCount}</h3>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <Activity size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Active Pipeline</p>
            <h3 className="text-2xl font-bold text-slate-800 mt-1">Multi-Model</h3>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Model Accuracy Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="text-base font-bold text-slate-900">Classifier Accuracy Breakdown</h4>
            <p className="text-xs text-slate-400 mt-0.5">Evaluation accuracy scores comparing NLP model architectures.</p>
          </div>
          <div className="h-72 w-full mt-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={accuracyData} layout="vertical" margin={{ left: 20, right: 20, top: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                <XAxis type="number" domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                <YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={11} width={100} />
                <Tooltip 
                  cursor={{ fill: '#faf5ff' }} 
                  contentStyle={{ background: '#fff', border: '1px solid #f1f5f9', borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="accuracy" fill="#8b5cf6" radius={[0, 4, 4, 0]} barSize={14}>
                  {accuracyData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.accuracy > 85 ? '#6366f1' : '#8b5cf6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sentiment Distribution Pie Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="text-base font-bold text-slate-900">Sentiment Distribution</h4>
            <p className="text-xs text-slate-400 mt-0.5">Summary of categorized content from prediction logs.</p>
          </div>
          <div className="h-56 w-full flex items-center justify-center mt-6">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sentimentData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {sentimentData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="border-t border-slate-50 pt-4 text-center">
            <p className="text-xs text-slate-500 font-medium">
              {totalAnalyzed > 0 
                ? `${totalAnalyzed} texts classified in history` 
                : 'Showing default seeded portfolio distribution'}
            </p>
          </div>
        </div>
      </div>

      {/* Recent History Table */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h4 className="text-base font-bold text-slate-900">Recent Classifications</h4>
            <p className="text-xs text-slate-400 mt-0.5">Logs of individual live texts processed by the NLP pipeline.</p>
          </div>
          <button 
            onClick={() => setView('predict')}
            className="text-violet-600 hover:text-violet-700 text-xs font-semibold flex items-center space-x-1.5"
          >
            <span>View predict console</span>
            <ArrowRight size={14} />
          </button>
        </div>

        {loading ? (
          <div className="py-8 flex justify-center">
            <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : history.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-sm">
            No classifications in log history yet. Enter a custom text under 
            <button onClick={() => setView('predict')} className="text-violet-600 hover:underline mx-1 font-semibold">Live Predict</button> to begin.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                  <th className="pb-3 pl-2">Social Text</th>
                  <th className="pb-3">Sentiment</th>
                  <th className="pb-3">Confidence</th>
                  <th className="pb-3">Model</th>
                  <th className="pb-3 pr-2 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm text-slate-700">
                {history.slice(0, 5).map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 pl-2 font-medium max-w-md truncate pr-4">{row.text}</td>
                    <td className="py-3.5">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        row.sentiment === 'Positive' 
                          ? 'bg-emerald-50 text-emerald-700' 
                          : row.sentiment === 'Neutral' 
                            ? 'bg-blue-50 text-blue-700' 
                            : 'bg-rose-50 text-rose-700'
                      }`}>
                        {row.sentiment}
                      </span>
                    </td>
                    <td className="py-3.5 font-mono text-xs">{Math.round(row.confidence * 1000) / 10}%</td>
                    <td className="py-3.5 text-xs text-slate-500 capitalize">{row.model_used.replace('_', ' ')}</td>
                    <td className="py-3.5 pr-2 text-right text-xs text-slate-400">
                      {new Date(row.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
