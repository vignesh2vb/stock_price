import React, { useState } from 'react';
import axios from 'axios';
import { 
  Sparkles, 
  Brain, 
  RefreshCw, 
  ArrowRight,
  Code,
  FileText,
  Trash2
} from 'lucide-react';

interface PreprocessData {
  raw: string;
  cleaned: string;
  tokens: string[];
  no_stopwords: string[];
  stems: string[];
  lemmas: string[];
  processed_text: string;
}

interface PredictionData {
  sentiment: string;
  confidence: number;
  probabilities: {
    Negative: number;
    Neutral: number;
    Positive: number;
  };
  model_used: string;
}

interface LivePredictProps {
  user: { id: number; username: string };
}

export default function LivePredict({ user }: LivePredictProps) {
  const [text, setText] = useState('');
  const [model, setModel] = useState('logistic_regression');
  const [loading, setLoading] = useState(false);
  
  // Results
  const [prediction, setPrediction] = useState<PredictionData | null>(null);
  const [preprocessing, setPreprocessing] = useState<PreprocessData | null>(null);
  const [error, setError] = useState('');

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    setLoading(true);
    setError('');
    
    try {
      const res = await axios.post('/api/predict', {
        text,
        model,
        user_id: user.id
      });
      
      if (res.data.success) {
        setPrediction(res.data.prediction);
        setPreprocessing(res.data.preprocessing);
      } else {
        setError(res.data.message || 'Prediction failed');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error connecting to NLP service');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setText('');
    setPrediction(null);
    setPreprocessing(null);
    setError('');
  };

  // Helper to color confidence bars
  const getProgressColor = (sentiment: string) => {
    if (sentiment === 'Positive') return 'bg-emerald-500';
    if (sentiment === 'Neutral') return 'bg-blue-500';
    return 'bg-rose-500';
  };

  const modelsList = [
    { id: 'logistic_regression', name: 'Logistic Regression' },
    { id: 'naive_bayes', name: 'Naive Bayes' },
    { id: 'svm', name: 'Support Vector Machine (SVM)' },
    { id: 'random_forest', name: 'Random Forest' },
    { id: 'xgboost', name: 'XGBoost Ensemble' },
    { id: 'lstm', name: 'LSTM Deep Learning (Simulated)' },
    { id: 'bert', name: 'BERT Transformer (Simulated)' },
  ];

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Left Side: Input console */}
        <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm space-y-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Sentiment Analyzer Console</h3>
            <p className="text-xs text-slate-400 mt-0.5">Input text to observe the pipeline's natural language tokenizing and classification.</p>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 text-rose-600 rounded-lg text-sm border border-rose-100 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handlePredict} className="space-y-6">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">Select Active NLP Model</label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none transition-all"
              >
                {modelsList.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">Social Text Payload</label>
              <textarea
                required
                rows={5}
                placeholder="Type some social media content (e.g. 'This new layout is incredibly fast! I absolute love using it.')"
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none transition-all resize-none"
              />
              <div className="flex justify-between items-center text-xs text-slate-400 mt-2">
                <span>Character Count: {text.length}</span>
                <span className="font-semibold text-slate-300">Max recommended: 280 chars (Tweet size)</span>
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                type="submit"
                disabled={loading || !text.trim()}
                className="flex-1 py-3 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-sm font-semibold transition-all flex items-center justify-center space-x-2 shadow-md shadow-violet-100 disabled:opacity-50 disabled:shadow-none"
              >
                {loading ? (
                  <RefreshCw className="animate-spin" size={16} />
                ) : (
                  <>
                    <Sparkles size={16} />
                    <span>Run Analysis Pipeline</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleClear}
                className="px-4 bg-slate-50 hover:bg-slate-100 text-slate-500 rounded-xl border border-slate-200 transition-all"
                title="Reset input"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </form>
        </div>

        {/* Right Side: Prediction results */}
        <div className="space-y-6">
          
          {/* Main Prediction Score Card */}
          <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between min-h-[220px]">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Analysis Output</h3>
              <p className="text-xs text-slate-400 mt-0.5">Classification result & class probability distributions.</p>
            </div>

            {!prediction ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-300 space-y-3">
                <Brain size={48} className="text-slate-200" />
                <p className="text-sm font-medium">Pipeline idle. Submit text on the left to compute sentiment.</p>
              </div>
            ) : (
              <div className="mt-6 space-y-6">
                {/* Score badge & label */}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-400 uppercase font-semibold">Predicted Class</span>
                    <h4 className="text-3xl font-extrabold text-slate-800 tracking-tight mt-1 flex items-center space-x-2">
                      <span>{prediction.sentiment}</span>
                      <span className={`inline-block w-2.5 h-2.5 rounded-full ${
                        prediction.sentiment === 'Positive' ? 'bg-emerald-500' : prediction.sentiment === 'Neutral' ? 'bg-blue-500' : 'bg-rose-500'
                      }`}></span>
                    </h4>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-400 uppercase font-semibold">Confidence</span>
                    <p className="text-2xl font-bold text-slate-800 mt-1 font-mono">{Math.round(prediction.confidence * 1000) / 10}%</p>
                  </div>
                </div>

                {/* Probabilities Stack */}
                <div className="space-y-3 pt-4 border-t border-slate-50">
                  <span className="block text-xs font-semibold uppercase text-slate-400 tracking-wider">Probability Breakdown</span>
                  {Object.entries(prediction.probabilities).map(([sent, val]) => (
                    <div key={sent} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-slate-600">{sent}</span>
                        <span className="text-slate-500 font-mono">{Math.round(val * 1000) / 10}%</span>
                      </div>
                      <div className="w-full bg-slate-50 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full transition-all duration-500 ${getProgressColor(sent)}`}
                          style={{ width: `${val * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Preprocessing Debugger Stepper */}
          {preprocessing && (
            <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                  <Code size={18} className="text-violet-500" />
                  <span>NLP Preprocessing Stepper</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Visualize modifications applied by the text processing pipeline.</p>
              </div>

              <div className="space-y-5">
                {/* Step 1: Raw Text */}
                <div className="flex space-x-4">
                  <div className="flex flex-col items-center">
                    <div className="w-6 h-6 bg-slate-100 text-slate-500 font-bold text-xs rounded-full flex items-center justify-center">1</div>
                    <div className="w-0.5 h-10 bg-slate-100"></div>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Raw Input</span>
                    <p className="text-xs text-slate-600 font-mono bg-slate-50 p-2 rounded-lg mt-1 border border-slate-100 leading-relaxed">
                      "{preprocessing.raw}"
                    </p>
                  </div>
                </div>

                {/* Step 2: Cleaned Text */}
                <div className="flex space-x-4">
                  <div className="flex flex-col items-center">
                    <div className="w-6 h-6 bg-slate-100 text-slate-500 font-bold text-xs rounded-full flex items-center justify-center">2</div>
                    <div className="w-0.5 h-10 bg-slate-100"></div>
                  </div>
                  <div className="flex-1">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Text Cleaning</span>
                    <p className="text-xs text-slate-600 font-mono bg-slate-50 p-2 rounded-lg mt-1 border border-slate-100">
                      "{preprocessing.cleaned || '(empty)'}"
                    </p>
                    <span className="text-[10px] text-slate-400 block mt-1">Removed handles, URLs, capitalization, and punctuation.</span>
                  </div>
                </div>

                {/* Step 3: Tokenized */}
                <div className="flex space-x-4">
                  <div className="flex flex-col items-center">
                    <div className="w-6 h-6 bg-slate-100 text-slate-500 font-bold text-xs rounded-full flex items-center justify-center">3</div>
                    <div className="w-0.5 h-10 bg-slate-100"></div>
                  </div>
                  <div className="flex-1">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Word Tokenization</span>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {preprocessing.tokens.map((tok, i) => (
                        <span key={i} className="px-2 py-0.5 bg-slate-50 border border-slate-200 text-slate-600 text-xs rounded font-mono">
                          {tok}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Step 4: Stopwords Removed */}
                <div className="flex space-x-4">
                  <div className="flex flex-col items-center">
                    <div className="w-6 h-6 bg-slate-100 text-slate-500 font-bold text-xs rounded-full flex items-center justify-center">4</div>
                    <div className="w-0.5 h-10 bg-slate-100"></div>
                  </div>
                  <div className="flex-1">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Stop-words Filtered</span>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {preprocessing.no_stopwords.map((tok, i) => (
                        <span key={i} className="px-2 py-0.5 bg-violet-50 border border-violet-100 text-violet-700 text-xs rounded font-mono">
                          {tok}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Step 5: Stemming / Lemmatizing */}
                <div className="flex space-x-4">
                  <div className="flex flex-col items-center">
                    <div className="w-6 h-6 bg-emerald-500 text-white font-bold text-xs rounded-full flex items-center justify-center">5</div>
                  </div>
                  <div className="flex-1">
                    <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Stemming / Lemmatization</span>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {preprocessing.lemmas.map((tok, i) => (
                        <span key={i} className="px-2 py-0.5 bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-bold rounded font-mono">
                          {tok}
                        </span>
                      ))}
                    </div>
                    <span className="text-[10px] text-slate-400 block mt-1">Words lemmatized back to root semantic dictionary entries (WordNet).</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
