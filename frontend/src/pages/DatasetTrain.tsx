import React, { useState } from 'react';
import axios from 'axios';
import { 
  UploadCloud, 
  CheckCircle, 
  RefreshCw, 
  Sliders, 
  Play,
  FileSpreadsheet,
  AlertCircle,
  Brain
} from 'lucide-react';

interface SampleRow {
  [key: string]: any;
}

interface UploadResponse {
  filename: string;
  row_count: number;
  columns: string[];
  sample_data: SampleRow[];
}

interface DatasetTrainProps {
  user: { id: number; username: string };
}

export default function DatasetTrain({ user }: DatasetTrainProps) {
  const trainingContextLabel = user.username || 'User';
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadData, setUploadData] = useState<UploadResponse | null>(null);
  const [error, setError] = useState('');
  
  // Mapping Config State
  const [textCol, setTextCol] = useState('');
  const [labelCol, setLabelCol] = useState('');
  
  // Training State
  const [training, setTraining] = useState(false);
  const [trainingComplete, setTrainingComplete] = useState(false);
  const [trainMetrics, setTrainMetrics] = useState<any>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (!selectedFile.name.endsWith('.csv')) {
        setError('Only CSV files are supported.');
        return;
      }
      setFile(selectedFile);
      setUploadData(null);
      setTrainMetrics(null);
      setTrainingComplete(false);
      setError('');
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError('');
    
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await axios.post('/api/dataset/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.success) {
        const data: UploadResponse = res.data;
        setUploadData(data);
        
        // Auto-select text and label columns if standard names exist
        const colsLower = data.columns.map(c => c.toLowerCase());
        const textIdx = colsLower.findIndex(c => c.includes('text') || c.includes('tweet') || c.includes('review') || c.includes('comment'));
        const labelIdx = colsLower.findIndex(c => c.includes('label') || c.includes('sentiment') || c.includes('target') || c.includes('class'));
        
        setTextCol(textIdx !== -1 ? data.columns[textIdx] : data.columns[0]);
        setLabelCol(labelIdx !== -1 ? data.columns[labelIdx] : data.columns[1] || data.columns[0]);
      } else {
        setError(res.data.message || 'Upload failed');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error uploading file');
    } finally {
      setUploading(false);
    }
  };

  const handleTrain = async () => {
    if (!uploadData || !textCol || !labelCol) return;
    setTraining(true);
    setError('');
    
    try {
      const res = await axios.post('/api/models/train', {
        filename: uploadData.filename,
        text_column: textCol,
        label_column: labelCol
      });
      
      if (res.data.success) {
        setTrainMetrics(res.data.metrics);
        setTrainingComplete(true);
      } else {
        setError(res.data.message || 'Training failed');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Training failed. Check parameters and try again.');
    } finally {
      setTraining(false);
    }
  };

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Upload Zone & Configuration */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Upload Dataset</h3>
              <p className="text-xs text-slate-400 mt-0.5">Upload a CSV file containing social media posts and labels to train custom NLP models for {trainingContextLabel}.</p>
            </div>

            {error && (
              <div className="p-3 bg-rose-50 text-rose-600 rounded-lg text-sm border border-rose-100 font-medium flex items-start space-x-2">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* File Dropzone */}
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center hover:border-violet-400 transition-colors bg-slate-50/50">
              <input
                type="file"
                id="dataset-file"
                accept=".csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <label htmlFor="dataset-file" className="cursor-pointer space-y-3 flex flex-col items-center">
                <div className="p-3 bg-white shadow-sm border border-slate-100 rounded-xl text-violet-500">
                  <UploadCloud size={24} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-700">
                    {file ? file.name : 'Select sentiment dataset'}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">Supports standard comma-separated .csv</p>
                </div>
              </label>
            </div>

            {file && !uploadData && (
              <button
                type="button"
                onClick={handleUpload}
                disabled={uploading}
                className="w-full py-3 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-sm font-semibold transition-all flex items-center justify-center space-x-2 shadow-md shadow-violet-100"
              >
                {uploading ? (
                  <RefreshCw className="animate-spin" size={16} />
                ) : (
                  <span>Parse CSV Headers</span>
                )}
              </button>
            )}

            {/* Mappers / Training Panel */}
            {uploadData && (
              <div className="space-y-5 pt-4 border-t border-slate-100">
                <div className="bg-slate-50 p-4 rounded-xl space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-slate-500">
                    <span>Parsed Rows:</span>
                    <span className="text-slate-800">{uploadData.row_count}</span>
                  </div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500">
                    <span>Total Columns:</span>
                    <span className="text-slate-800">{uploadData.columns.length}</span>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1">
                    <Sliders size={14} />
                    <span>Map CSV Headers</span>
                  </h4>
                  
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Text Column</label>
                    <select
                      value={textCol}
                      onChange={(e) => setTextCol(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-1 focus:ring-violet-500 focus:outline-none"
                    >
                      {uploadData.columns.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Label Column</label>
                    <select
                      value={labelCol}
                      onChange={(e) => setLabelCol(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-1 focus:ring-violet-500 focus:outline-none"
                    >
                      {uploadData.columns.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleTrain}
                  disabled={training || !textCol || !labelCol}
                  className="w-full py-3 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-sm font-semibold transition-all flex items-center justify-center space-x-2 shadow-md shadow-violet-100"
                >
                  {training ? (
                    <RefreshCw className="animate-spin" size={16} />
                  ) : (
                    <>
                      <Play size={14} />
                      <span>Start Pipeline Training</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: CSV Preview & Training Outputs */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* CSV Data Preview Table */}
          {uploadData && !trainingComplete && !training && (
            <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <FileSpreadsheet className="text-violet-500" size={18} />
                <span>Dataset Sample Preview</span>
              </h3>
              
              <div className="overflow-x-auto border border-slate-100 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-semibold uppercase">
                      {uploadData.columns.slice(0, 4).map(c => (
                        <th key={c} className="p-3 font-medium">{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-slate-600">
                    {uploadData.sample_data.map((row, i) => (
                      <tr key={i} className="hover:bg-slate-50/50">
                        {uploadData.columns.slice(0, 4).map(c => (
                          <td key={c} className="p-3 max-w-[200px] truncate">{String(row[c])}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Training Logs Loading State */}
          {training && (
            <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center py-20 space-y-6">
              <div className="relative flex items-center justify-center">
                <div className="w-16 h-16 border-4 border-violet-500/20 border-t-violet-600 rounded-full animate-spin"></div>
                <Brain className="absolute text-violet-500 animate-pulse" size={24} />
              </div>
              <div className="text-center space-y-2 max-w-sm">
                <h4 className="font-bold text-slate-950 text-lg">Training Active Classifier Pipeline</h4>
                <p className="text-xs text-slate-400">
                  Fitting TF-IDF representations and training Logistic Regression, SVM, Random Forest, XGBoost and Naive Bayes classifiers...
                </p>
              </div>
            </div>
          )}

          {/* Training Complete Success and Performance Metrics */}
          {trainingComplete && trainMetrics && (
            <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm space-y-6">
              <div className="flex items-center space-x-3 text-emerald-600">
                <CheckCircle size={24} />
                <h3 className="text-lg font-bold text-slate-900">Training Complete!</h3>
              </div>
              <p className="text-xs text-slate-400">All models have been evaluated using stratify validation. Metrics breakdown:</p>

              <div className="overflow-x-auto border border-slate-100 rounded-xl">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 text-xs font-semibold uppercase">
                      <th className="p-3 pl-4">Model Name</th>
                      <th className="p-3">Accuracy</th>
                      <th className="p-3">Precision</th>
                      <th className="p-3">Recall</th>
                      <th className="p-3 pr-4">F1-Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-slate-700 font-medium">
                    {Object.entries(trainMetrics).map(([name, m]: [string, any]) => {
                      const displayNames: Record<string, string> = {
                        'logistic_regression': 'Logistic Regression',
                        'naive_bayes': 'Naive Bayes',
                        'svm': 'Support Vector Machine (SVM)',
                        'random_forest': 'Random Forest',
                        'xgboost': 'XGBoost Ensemble',
                        'lstm': 'LSTM Neural Net',
                        'bert': 'BERT Transformer'
                      };
                      return (
                        <tr key={name} className="hover:bg-slate-50/50">
                          <td className="p-3 pl-4 text-xs font-semibold text-slate-800">{displayNames[name] || name}</td>
                          <td className="p-3 font-mono text-xs text-violet-600">{Math.round(m.accuracy * 1000) / 10}%</td>
                          <td className="p-3 font-mono text-xs">{Math.round(m.precision * 1000) / 10}%</td>
                          <td className="p-3 font-mono text-xs">{Math.round(m.recall * 1000) / 10}%</td>
                          <td className="p-3 pr-4 font-mono text-xs">{Math.round(m.f1_score * 1000) / 10}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Idle Initial State */}
          {!uploadData && (
            <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center py-24 text-slate-300 space-y-4">
              <FileSpreadsheet size={64} className="text-slate-200" />
              <div className="text-center">
                <p className="text-sm font-semibold text-slate-500">No Dataset Uploaded Yet</p>
                <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                  Drag and parse a CSV file to inspect the formatting before fitting ML vectors.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
