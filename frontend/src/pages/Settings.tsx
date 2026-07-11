import React, { useState } from 'react';
import axios from 'axios';
import { 
  User, 
  Trash2, 
  Server, 
  ShieldCheck, 
  LogOut,
  Check
} from 'lucide-react';

interface SettingsProps {
  user: { id: number; username: string; email: string };
  onLogout: () => void;
}

export default function Settings({ user, onLogout }: SettingsProps) {
  const [apiEndpoint, setApiEndpoint] = useState(axios.defaults.baseURL || 'http://localhost:5000');
  const [clearing, setClearing] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSaveEndpoint = () => {
    axios.defaults.baseURL = apiEndpoint;
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const handleClearHistory = async () => {
    if (!window.confirm("Are you sure you want to clear your prediction history log? This action is permanent.")) {
      return;
    }
    
    setClearing(true);
    try {
      const res = await axios.delete(`/api/predictions/history?user_id=${user.id}`);
      if (res.data.success) {
        alert("Prediction history log cleared successfully!");
      }
    } catch (e) {
      console.error(e);
      alert("Error clearing history.");
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="p-8 space-y-8 max-w-4xl mx-auto">
      
      {/* Profile Details Card */}
      <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm space-y-6">
        <div>
          <h3 className="text-lg font-bold text-slate-900">User Profile</h3>
          <p className="text-xs text-slate-400 mt-0.5">Manage credentials and authentication details.</p>
        </div>

        <div className="flex items-center space-x-6">
          <div className="w-16 h-16 rounded-full bg-violet-100 flex items-center justify-center text-violet-700 font-bold text-xl shadow-inner">
            {user.username.substring(0, 2).toUpperCase()}
          </div>
          <div className="space-y-1">
            <h4 className="font-bold text-slate-800 text-lg">{user.username}</h4>
            <p className="text-sm text-slate-400">{user.email}</p>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-50 text-violet-700">
              NLP Scientist
            </span>
          </div>
        </div>
      </div>

      {/* Connection Configurations */}
      <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm space-y-6">
        <div>
          <h3 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
            <Server className="text-violet-500" size={18} />
            <span>Connection Configurations</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Configure API pathways and server endpoints.</p>
        </div>

        <div className="space-y-4 max-w-lg">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Flask Backend URI</label>
            <div className="flex space-x-3">
              <input
                type="text"
                value={apiEndpoint}
                onChange={(e) => setApiEndpoint(e.target.value)}
                className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none transition-all font-mono"
              />
              <button
                type="button"
                onClick={handleSaveEndpoint}
                className="px-5 py-2.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-sm font-semibold transition-all flex items-center space-x-1.5 shadow-md shadow-violet-100"
              >
                {saveSuccess ? <Check size={16} /> : null}
                <span>{saveSuccess ? 'Saved' : 'Update Port'}</span>
              </button>
            </div>
            <span className="text-[10px] text-slate-400 block mt-2">
              Default connection string is set to local loopback 127.0.0.1:5000.
            </span>
          </div>
        </div>
      </div>

      {/* Database Purge Options */}
      <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm space-y-6">
        <div>
          <h3 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
            <Trash2 className="text-rose-500" size={18} />
            <span>Data Purge Actions</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Permanently clear classification data stored in the local SQLite engine.</p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-rose-50/50 border border-rose-100 rounded-xl gap-4">
          <div className="space-y-0.5">
            <h4 className="font-semibold text-slate-800 text-sm">Purge Live Prediction Logs</h4>
            <p className="text-xs text-slate-400">Clears all historical prediction logs associated with your account.</p>
          </div>
          <button
            type="button"
            onClick={handleClearHistory}
            disabled={clearing}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl transition-all shadow-md shadow-rose-100 disabled:opacity-50"
          >
            {clearing ? 'Clearing...' : 'Purge History'}
          </button>
        </div>
      </div>

      {/* Logout Action */}
      <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
        <div className="space-y-0.5">
          <h3 className="text-base font-bold text-slate-900">Sign Out</h3>
          <p className="text-xs text-slate-400">Close session and return to portal login.</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex items-center space-x-2 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-semibold transition-all"
        >
          <LogOut size={16} />
          <span>Logout</span>
        </button>
      </div>

    </div>
  );
}
