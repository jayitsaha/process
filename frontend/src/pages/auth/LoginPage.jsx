import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { HiShieldCheck, HiLightningBolt, HiChartBar, HiDocumentText, HiCube, HiGlobe } from 'react-icons/hi';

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
    { email: 'manager@claimflow.ai', role: 'TPA Manager', desc: 'Full operational oversight', color: '#8b5cf6', icon: HiChartBar },
    { email: 'proc1@claimflow.ai', role: 'Claims Processor', desc: 'Review & adjudicate claims', color: '#14b8a6', icon: HiShieldCheck },
    { email: 'intake1@claimflow.ai', role: 'Intake Operator', desc: 'Submit & track claims', color: '#3b82f6', icon: HiDocumentText },
    { email: 'admin@starhealth.in', role: 'Insurer Admin', desc: 'Policy management', color: '#f59e0b', icon: HiLightningBolt },
  ];

  // Generate particles
  const particles = Array.from({ length: 60 }, (_, i) => ({
    id: i,
    size: Math.random() * 3 + 1,
    x: Math.random() * 100,
    y: Math.random() * 100,
    duration: Math.random() * 30 + 15,
    delay: Math.random() * 10,
    opacity: Math.random() * 0.3 + 0.05,
    color: ['#14b8a6', '#8b5cf6', '#3b82f6', '#06b6d4'][i % 4],
  }));

  return (
    <div className="min-h-screen bg-[#050a12] flex relative overflow-hidden">
      {/* === BACKGROUND EFFECTS === */}

      {/* Grid */}
      <div className="absolute inset-0 overflow-hidden" style={{ perspective: '800px' }}>
        <div className="absolute w-[200%] h-[300%] -left-1/2 -top-full" style={{
          backgroundImage: 'linear-gradient(to right, rgba(20,184,166,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(20,184,166,0.07) 1px, transparent 1px)',
          backgroundSize: '50px 50px',
          transform: 'perspective(800px) rotateX(55deg)',
          animation: 'gridMove 25s linear infinite',
          maskImage: 'linear-gradient(to bottom, transparent 0%, black 30%, black 70%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 30%, black 70%, transparent 100%)',
        }} />
      </div>

      {/* Glow orbs */}
      <div className="absolute rounded-full" style={{ top: '10%', left: '20%', width: '35rem', height: '35rem', background: 'radial-gradient(circle, rgba(20,184,166,0.12) 0%, transparent 60%)', filter: 'blur(100px)', animation: 'float 12s ease-in-out infinite' }} />
      <div className="absolute rounded-full" style={{ bottom: '10%', right: '15%', width: '30rem', height: '30rem', background: 'radial-gradient(circle, rgba(139,92,246,0.1) 0%, transparent 60%)', filter: 'blur(80px)', animation: 'float 8s ease-in-out 2s infinite' }} />
      <div className="absolute rounded-full" style={{ top: '40%', right: '30%', width: '20rem', height: '20rem', background: 'radial-gradient(circle, rgba(59,130,246,0.06) 0%, transparent 60%)', filter: 'blur(60px)', animation: 'float 15s ease-in-out 4s infinite' }} />

      {/* Scan lines */}
      <div className="absolute left-0 w-full h-[2px]" style={{ background: 'linear-gradient(90deg, transparent, rgba(20,184,166,0.5) 30%, rgba(139,92,246,0.3) 70%, transparent)', boxShadow: '0 0 15px rgba(20,184,166,0.3)', animation: 'scanLine 6s linear infinite' }} />
      <div className="absolute left-0 w-full h-[1px]" style={{ background: 'linear-gradient(90deg, transparent, rgba(139,92,246,0.3) 50%, transparent)', animation: 'scanLine 10s linear 3s infinite' }} />

      {/* Particles */}
      {particles.map(p => (
        <div key={p.id} className="absolute rounded-full" style={{
          width: p.size, height: p.size, left: `${p.x}%`, top: `${p.y}%`,
          opacity: p.opacity, background: p.color,
          boxShadow: `0 0 ${p.size * 3}px ${p.color}`,
          animation: `float ${p.duration}s ease-in-out ${p.delay}s infinite`,
        }} />
      ))}

      {/* === LEFT SIDE — Branding === */}
      <div className="hidden lg:flex flex-1 flex-col justify-center items-center relative z-10 p-12">
        {/* Orbiting elements */}
        <div className="relative w-[400px] h-[400px]">
          {[
            { icon: HiShieldCheck, delay: '0s', color: '#14b8a6' },
            { icon: HiDocumentText, delay: '-5s', color: '#8b5cf6' },
            { icon: HiChartBar, delay: '-10s', color: '#3b82f6' },
            { icon: HiLightningBolt, delay: '-15s', color: '#f59e0b' },
            { icon: HiCube, delay: '-7s', color: '#06b6d4' },
            { icon: HiGlobe, delay: '-13s', color: '#a78bfa' },
          ].map((orb, i) => (
            <div key={i} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ animation: `orbit 25s linear ${orb.delay} infinite` }}>
              <div className="w-11 h-11 rounded-xl bg-dark-900/80 border border-white/[0.08] flex items-center justify-center backdrop-blur-sm" style={{ boxShadow: `0 0 15px ${orb.color}33` }}>
                <orb.icon className="w-5 h-5" style={{ color: orb.color }} />
              </div>
            </div>
          ))}

          {/* Center content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <h1 className="text-6xl font-bold text-gradient mb-3">ClaimFlow</h1>
            <h2 className="text-3xl font-light text-dark-300 mb-2">AI</h2>
            <div className="h-[2px] w-24 bg-gradient-to-r from-transparent via-accent-teal to-transparent mb-4" />
            <p className="text-sm text-dark-500 max-w-xs leading-relaxed">
              Next-generation AI-powered health insurance claims processing platform for Indian TPAs
            </p>
            <div className="flex items-center gap-3 mt-6">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-dark-600">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                System Online
              </div>
              <span className="text-dark-700">|</span>
              <span className="text-[10px] uppercase tracking-widest text-dark-600">v1.0.0</span>
            </div>
          </div>
        </div>

        {/* Stats ticker */}
        <div className="mt-12 flex gap-8 text-center">
          {[
            { label: 'Claims/Day', value: '1,500+' },
            { label: 'AI Accuracy', value: '94.2%' },
            { label: 'Avg TAT', value: '< 45min' },
          ].map((stat, i) => (
            <div key={i} className="glass-panel px-5 py-3">
              <p className="text-lg font-bold text-gradient-teal font-mono">{stat.value}</p>
              <p className="text-[10px] uppercase tracking-wider text-dark-500 mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* === RIGHT SIDE — Login Form === */}
      <div className="flex-1 lg:max-w-lg flex flex-col justify-center p-8 lg:p-12 relative z-10">
        {/* Mobile title */}
        <div className="lg:hidden text-center mb-8">
          <h1 className="text-4xl font-bold text-gradient">ClaimFlow AI</h1>
          <p className="text-dark-400 mt-1">AI-Powered Claims Processing</p>
        </div>

        <div style={{ animation: 'fadeUp 0.5s ease-out' }}>
          <div className="mb-8">
            <h2 className="text-2xl font-semibold text-dark-100">Welcome back</h2>
            <p className="text-dark-500 mt-1 flex items-center gap-2">
              Sign in to your command center
              <span className="inline-block w-[2px] h-4 bg-accent-teal animate-pulse" />
            </p>
          </div>

          {/* Login card */}
          <div className="glass-card p-7 glow-border-teal">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs uppercase tracking-wider text-dark-500 mb-2">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-dark-900/60 backdrop-blur-sm border border-white/[0.06] rounded-lg text-dark-100 placeholder-dark-600 focus:outline-none focus:border-accent-teal/40 focus:ring-2 focus:ring-accent-teal/10 focus:shadow-[0_0_20px_rgba(20,184,166,0.1)] transition-all duration-300 font-mono text-sm"
                  placeholder="operator@claimflow.ai"
                  required
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-dark-500 mb-2">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 bg-dark-900/60 backdrop-blur-sm border border-white/[0.06] rounded-lg text-dark-100 placeholder-dark-600 focus:outline-none focus:border-accent-teal/40 focus:ring-2 focus:ring-accent-teal/10 focus:shadow-[0_0_20px_rgba(20,184,166,0.1)] transition-all duration-300 font-mono text-sm"
                  placeholder="Enter password"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-accent-teal to-teal-600 text-white font-semibold rounded-lg shadow-[0_0_20px_rgba(20,184,166,0.3)] hover:shadow-[0_0_40px_rgba(20,184,166,0.4)] hover:scale-[1.01] transition-all duration-300 disabled:opacity-50 btn-shine tracking-wide"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Authenticating...
                  </span>
                ) : 'ACCESS SYSTEM'}
              </button>
            </form>
          </div>

          {/* Demo accounts */}
          <div className="mt-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-dark-700" />
              <span className="text-[10px] uppercase tracking-widest text-dark-600">Demo Access</span>
              <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-dark-700" />
            </div>
            <div className="space-y-2">
              {demoUsers.map((u) => (
                <button
                  key={u.email}
                  onClick={() => { setEmail(u.email); setPassword('ClaimFlow@2026'); }}
                  className="w-full text-left p-3 rounded-lg bg-white/[0.02] border border-white/[0.04] hover:border-white/[0.1] hover:bg-white/[0.04] transition-all duration-300 group flex items-center gap-3"
                  style={{ '--accent': u.color }}
                >
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center border border-white/[0.06]" style={{ background: `${u.color}15`, boxShadow: `0 0 10px ${u.color}15` }}>
                    <u.icon className="w-4 h-4" style={{ color: u.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-dark-200 group-hover:text-dark-100 transition-colors">{u.role}</p>
                    <p className="text-[11px] text-dark-600 truncate">{u.desc}</p>
                  </div>
                  <span className="text-[10px] font-mono text-dark-600 group-hover:text-dark-400 transition-colors">{u.email.split('@')[0]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom status bar */}
      <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-r from-accent-teal/5 via-accent-violet/5 to-accent-teal/5 border-t border-white/[0.03] flex items-center px-6 z-20">
        <div className="flex items-center gap-4 text-[10px] text-dark-600 uppercase tracking-wider overflow-hidden">
          <span className="flex items-center gap-1.5"><span className="w-1 h-1 rounded-full bg-emerald-500" /> IRDAI Compliant</span>
          <span>|</span>
          <span>4 AI Engines Active</span>
          <span>|</span>
          <span>10 Network Hospitals</span>
          <span>|</span>
          <span>End-to-End Encryption</span>
        </div>
      </div>
    </div>
  );
}
