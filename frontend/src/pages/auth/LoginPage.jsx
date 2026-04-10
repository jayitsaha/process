import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome to ClaimFlow AI');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const demoUsers = [
    { email: 'manager@claimflow.ai', role: 'TPA Manager', color: 'accent-violet' },
    { email: 'proc1@claimflow.ai', role: 'Processor', color: 'accent-teal' },
    { email: 'intake1@claimflow.ai', role: 'Intake', color: 'blue-500' },
    { email: 'admin@starhealth.in', role: 'Insurer Admin', color: 'amber-500' },
  ];

  return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-accent-teal to-accent-violet bg-clip-text text-transparent">
            ClaimFlow AI
          </h1>
          <p className="mt-2 text-dark-400">AI-Powered Claims Processing</p>
        </div>

        <div className="glass p-8">
          <h2 className="text-xl font-semibold text-dark-100 mb-6">Sign In</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-dark-400 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-teal focus:ring-1 focus:ring-accent-teal transition-colors"
                placeholder="Enter your email"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-dark-400 mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2.5 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-teal focus:ring-1 focus:ring-accent-teal transition-colors"
                placeholder="Enter your password"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-gradient-to-r from-accent-teal to-teal-600 text-white font-medium rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>

        <div className="mt-6 glass p-4">
          <p className="text-sm text-dark-400 mb-3">Demo Accounts (password: ClaimFlow@2026)</p>
          <div className="grid grid-cols-2 gap-2">
            {demoUsers.map((u) => (
              <button
                key={u.email}
                onClick={() => { setEmail(u.email); setPassword('ClaimFlow@2026'); }}
                className="text-left p-2 rounded-lg bg-dark-800 hover:bg-dark-700 transition-colors"
              >
                <p className={`text-xs font-medium text-${u.color}`}>{u.role}</p>
                <p className="text-xs text-dark-400 truncate">{u.email}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
