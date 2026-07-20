import { useState, useEffect, lazy, Suspense } from 'react';
import axios from 'axios';
import { 
  LayoutDashboard, 
  MessageSquareCode, 
  UploadCloud, 
  TrendingUp, 
  Settings as SettingsIcon, 
  LogOut, 
  User, 
  Lock, 
  Mail,
  RefreshCw,
  ChevronRight
} from 'lucide-react';

// Pages / Components
const Dashboard = lazy(() => import('./pages/Dashboard'));
const LivePredict = lazy(() => import('./pages/LivePredict'));
const DatasetTrain = lazy(() => import('./pages/DatasetTrain'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Settings = lazy(() => import('./pages/Settings'));

// Set Axios Base URL
axios.defaults.baseURL = 'http://localhost:5000';

interface UserProfile {
  id: number;
  username: string;
  email: string;
}

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [currentView, setCurrentView] = useState<string>('dashboard');
  const [darkMode] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  
  // Auth Form State
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Initialize Auth State from LocalStorage
  useEffect(() => {
    const savedUser = localStorage.getItem('nlp_user');
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem('nlp_user');
      }
    }
  }, []);

  // Theme Management
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const response = await axios.post('/api/auth/login', { username, password });
      if (response.data.success) {
        const loggedUser = response.data.user;
        setUser(loggedUser);
        localStorage.setItem('nlp_user', JSON.stringify(loggedUser));
        setUsername('');
        setPassword('');
      } else {
        setAuthError(response.data.message || 'Login failed');
      }
    } catch (err: any) {
      setAuthError(err.response?.data?.message || 'Server connection error');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const response = await axios.post('/api/auth/register', { username, email, password });
      if (response.data.success) {
        setAuthMode('login');
        setPassword('');
        alert('Registration successful! Please log in.');
      } else {
        setAuthError(response.data.message || 'Registration failed');
      }
    } catch (err: any) {
      setAuthError(err.response?.data?.message || 'Server connection error');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('nlp_user');
    setCurrentView('dashboard');
  };

  // Nav Items configuration
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'predict', label: 'Live Predict', icon: MessageSquareCode },
    { id: 'train', label: 'Model Training', icon: UploadCloud },
    { id: 'analytics', label: 'Performance Analytics', icon: TrendingUp },
    { id: 'settings', label: 'Settings & Profile', icon: SettingsIcon },
  ];

  if (!user) {
    return (
      <div className={`min-h-screen flex items-center justify-center bg-slate-50 transition-colors duration-300`}>
        <div className="w-full max-w-md p-8 bg-white rounded-2xl shadow-xl border border-slate-100 relative overflow-hidden">
          {/* Decorative background gradients */}
          <div className="absolute -top-16 -right-16 w-32 h-32 bg-violet-200 rounded-full blur-2xl opacity-60"></div>
          <div className="absolute -bottom-16 -left-16 w-32 h-32 bg-cyan-200 rounded-full blur-2xl opacity-60"></div>

          <div className="relative z-10">
            <div className="text-center mb-8">
              <span className="px-3 py-1 text-xs font-semibold text-violet-600 bg-violet-50 rounded-full">NLP PLATFORM</span>
              <h2 className="text-3xl font-extrabold tracking-tight mt-3 text-slate-900">Sentimently AI</h2>
              <p className="text-sm text-slate-500 mt-2">
                {authMode === 'login' 
                  ? 'Sign in to access your sentiment analytics pipeline' 
                  : 'Create an account to train custom sentiment classifiers'}
              </p>
            </div>

            {authError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-100 text-rose-600 rounded-lg text-sm text-center font-medium">
                {authError}
              </div>
            )}

            <form onSubmit={authMode === 'login' ? handleLogin : handleRegister} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 tracking-wider mb-1.5">Username</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <User size={18} />
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="Enter username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:bg-white transition-all"
                  />
                </div>
              </div>

              {authMode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 tracking-wider mb-1.5">Email Address</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                      <Mail size={18} />
                    </span>
                    <input
                      type="email"
                      required
                      placeholder="alex@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:bg-white transition-all"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 tracking-wider mb-1.5">Password</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <Lock size={18} />
                  </span>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:bg-white transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 px-4 bg-violet-600 hover:bg-violet-700 text-white font-semibold rounded-xl text-sm transition-all flex items-center justify-center space-x-2 shadow-lg shadow-violet-200 hover:shadow-none"
              >
                {authLoading ? (
                  <RefreshCw className="animate-spin" size={18} />
                ) : (
                  <span>{authMode === 'login' ? 'Sign In' : 'Create Account'}</span>
                )}
              </button>
            </form>

            <div className="mt-6 text-center text-sm text-slate-500">
              {authMode === 'login' ? (
                <p>
                  New to Sentimently AI?{' '}
                  <button 
                    onClick={() => { setAuthMode('register'); setAuthError(''); }}
                    className="text-violet-600 font-semibold hover:underline"
                  >
                    Create an account
                  </button>
                </p>
              ) : (
                <p>
                  Already have an account?{' '}
                  <button 
                    onClick={() => { setAuthMode('login'); setAuthError(''); }}
                    className="text-violet-600 font-semibold hover:underline"
                  >
                    Sign in
                  </button>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render Sub-Views
  const renderView = () => {
    const pageContent = () => {
      switch (currentView) {
        case 'dashboard':
          return <Dashboard user={user} setView={setCurrentView} />;
        case 'predict':
          return <LivePredict user={user} />;
        case 'train':
          return <DatasetTrain user={user} />;
        case 'analytics':
          return <Analytics />;
        case 'settings':
          return <Settings user={user} onLogout={handleLogout} />;
        default:
          return <Dashboard user={user} setView={setCurrentView} />;
      }
    };

    return (
      <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading view...</div>}>
        {pageContent()}
      </Suspense>
    );
  };

  return (
    <div className={`flex h-screen bg-slate-50 overflow-hidden`}>
      {/* Sidebar navigation */}
      <aside className="w-64 bg-white border-r border-slate-100 flex flex-col justify-between z-20">
        <div>
          {/* Logo Brand area */}
          <div className="p-6 border-b border-slate-50 flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white font-bold text-lg shadow-md shadow-violet-100">
                S
              </div>
              <span className="font-bold text-slate-900 tracking-tight">Sentimently AI</span>
            </div>
          </div>

          {/* User Profile display card */}
          <div className="mx-4 my-6 p-4 bg-slate-50 rounded-xl flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-violet-100 flex items-center justify-center text-violet-700 font-semibold text-sm">
              {user.username.substring(0, 2).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="font-semibold text-xs text-slate-700 truncate">{user.username}</p>
              <p className="text-[10px] text-slate-400 truncate mt-0.5">{user.email}</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="px-4 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentView(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive 
                      ? 'bg-violet-50 text-violet-700' 
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Icon size={18} className={isActive ? 'text-violet-600' : 'text-slate-400'} />
                    <span>{item.label}</span>
                  </div>
                  {isActive && <ChevronRight size={14} className="text-violet-500" />}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer info & Logout button */}
        <div className="p-4 border-t border-slate-50">
          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-3.5 py-2.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl text-sm font-medium transition-all"
          >
            <LogOut size={18} className="text-slate-400 group-hover:text-rose-500" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Pane */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Header toolbar */}
        <header className="h-16 bg-white border-b border-slate-100 px-8 flex items-center justify-between z-10">
          <div>
            <h1 className="text-lg font-bold text-slate-950 capitalize">
              {currentView.replace('-', ' ')} View
            </h1>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-xs text-slate-400 font-medium">Server API: 127.0.0.1:5000</span>
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
          </div>
        </header>

        {/* Page rendering viewport */}
        <div className="flex-1 overflow-y-auto bg-slate-50">
          {renderView()}
        </div>
      </main>
    </div>
  );
}
