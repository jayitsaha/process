import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HiEye, HiDocumentSearch, HiSparkles, HiShieldCheck,
  HiArrowRight, HiChevronDown, HiUpload, HiCog,
  HiClipboardCheck, HiChartBar, HiUserGroup, HiLightningBolt,
  HiGlobe, HiLockClosed, HiClock, HiCheckCircle
} from 'react-icons/hi';

// Scroll animation hook
function useScrollAnimation() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
      { threshold: 0.1 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, visible];
}

// Animated counter
function AnimatedCounter({ end, suffix = '', duration = 2000 }) {
  const [count, setCount] = useState(0);
  const [ref, visible] = useScrollAnimation();
  useEffect(() => {
    if (!visible) return;
    let start = 0;
    const step = Math.max(1, Math.floor(end / 60));
    const interval = setInterval(() => {
      start += step;
      if (start >= end) { setCount(end); clearInterval(interval); }
      else setCount(start);
    }, duration / 60);
    return () => clearInterval(interval);
  }, [visible, end, duration]);
  return <span ref={ref} className="tabular-nums">{count.toLocaleString('en-IN')}{suffix}</span>;
}

// Section wrapper with scroll animation
function Section({ children, className = '', delay = 0 }) {
  const [ref, visible] = useScrollAnimation();
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ${className}`}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(40px)',
        transitionDelay: `${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

export default function HomePage() {
  const navigate = useNavigate();

  const particles = useMemo(() =>
    Array.from({ length: 60 }, (_, i) => ({
      id: i,
      size: Math.random() * 3 + 1,
      x: Math.random() * 100,
      y: Math.random() * 100,
      duration: Math.random() * 30 + 15,
      delay: Math.random() * 10,
      opacity: Math.random() * 0.3 + 0.05,
      color: ['#14b8a6', '#8b5cf6', '#3b82f6', '#06b6d4'][i % 4],
    })), []);

  const engines = [
    { icon: HiEye, name: 'OmniOCR', desc: 'Extracts structured data from medical documents using Groq Vision AI. Reads hospital bills, discharge summaries, and prescriptions.', color: '#14b8a6', model: 'llama-3.2-90b-vision' },
    { icon: HiDocumentSearch, name: 'DocComplete', desc: 'Classifies uploaded documents and checks completeness against policy-specific checklists. Flags missing documents instantly.', color: '#8b5cf6', model: 'llama-3.1-8b-instant' },
    { icon: HiSparkles, name: 'PolicyBrain', desc: 'Analyzes coverage against 100+ policy rules. Checks exclusions, sub-limits, waiting periods, co-pay, and calculates settlement.', color: '#3b82f6', model: 'llama-3.3-70b-versatile' },
    { icon: HiShieldCheck, name: 'FraudShield', desc: '10 deterministic fraud detection rules. Catches duplicate claims, billing anomalies, frequency abuse, and identity mismatches.', color: '#f59e0b', model: 'Pure Python Rules' },
  ];

  const steps = [
    { num: '01', title: 'Submit', desc: 'Intake operator uploads hospital documents and submits claim to AI pipeline', icon: HiUpload },
    { num: '02', title: 'AI Process', desc: 'Four AI engines analyze documents, check policy coverage, and detect fraud simultaneously', icon: HiCog },
    { num: '03', title: 'Review', desc: 'Processor sees full AI analysis with recommendation, approves or adjusts in one screen', icon: HiClipboardCheck },
    { num: '04', title: 'Decide', desc: 'One-click adjudication with complete audit trail and real-time notifications', icon: HiCheckCircle },
  ];

  const stats = [
    { value: 15000, suffix: '+', label: 'Claims Processed', icon: HiDocumentSearch },
    { value: 94, suffix: '%', label: 'AI Accuracy', icon: HiSparkles },
    { value: 45, suffix: 'min', label: 'Average TAT', icon: HiClock },
    { value: 10, suffix: '', label: 'Network Hospitals', icon: HiGlobe },
  ];

  const roles = [
    { title: 'Insurer Admin', desc: 'Onboard via AI chat. Upload policy PDFs and let AI extract rules automatically. Manage products and members.', icon: HiLightningBolt, color: '#f59e0b', features: ['AI Onboarding Chat', 'Policy Rule Extraction', 'Member Management'] },
    { title: 'Intake Operator', desc: 'Submit claims with drag-and-drop documents. Track AI pipeline progress in real-time. Respond to queries.', icon: HiUpload, color: '#3b82f6', features: ['Smart Doc Suggestions', 'Pipeline Tracking', 'Query Response'] },
    { title: 'Claims Processor', desc: 'Review claims with full AI analysis. See OmniOCR, PolicyBrain, FraudShield results. One-click decisions.', icon: HiShieldCheck, color: '#14b8a6', features: ['AI Recommendation', 'SLA Countdown', 'AI Assistant Chat'] },
    { title: 'TPA Manager', desc: 'Full operational dashboard with live stats. Override decisions, reassign processors, generate AI reports.', icon: HiChartBar, color: '#8b5cf6', features: ['Live Dashboard', 'NL Search', 'AI Reports'] },
  ];

  return (
    <div className="min-h-screen bg-[#050a12] text-dark-100 relative overflow-x-hidden">

      {/* === BACKGROUND === */}
      <div className="fixed inset-0 pointer-events-none z-0" style={{ isolation: 'isolate' }}>
        <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 20% 50%, rgba(20,184,166,0.04) 0%, transparent 50%), radial-gradient(ellipse at 80% 20%, rgba(139,92,246,0.03) 0%, transparent 50%)' }} />
        <div className="absolute inset-0 overflow-hidden" style={{ perspective: '800px' }}>
          <div className="absolute w-[200%] h-[300%] -left-1/2 -top-full" style={{
            backgroundImage: 'linear-gradient(to right, rgba(20,184,166,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(20,184,166,0.06) 1px, transparent 1px)',
            backgroundSize: '50px 50px', transform: 'perspective(800px) rotateX(55deg)', animation: 'gridMove 25s linear infinite',
            maskImage: 'linear-gradient(to bottom, transparent 0%, black 20%, black 80%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 20%, black 80%, transparent 100%)',
          }} />
        </div>
        {particles.map(p => (
          <div key={p.id} className="absolute rounded-full" style={{
            width: p.size, height: p.size, left: `${p.x}%`, top: `${p.y}%`,
            opacity: p.opacity, background: p.color, boxShadow: `0 0 ${p.size * 3}px ${p.color}`,
            animation: `float ${p.duration}s ease-in-out ${p.delay}s infinite`,
          }} />
        ))}
        <div className="absolute left-0 w-full h-[2px]" style={{ background: 'linear-gradient(90deg, transparent, rgba(20,184,166,0.5) 30%, rgba(139,92,246,0.3) 70%, transparent)', boxShadow: '0 0 15px rgba(20,184,166,0.3)', animation: 'scanLine 6s linear infinite' }} />
        <div className="absolute left-0 w-full h-[1px]" style={{ background: 'linear-gradient(90deg, transparent, rgba(139,92,246,0.3) 50%, transparent)', animation: 'scanLine 12s linear 3s infinite' }} />
      </div>

      {/* === HEADER NAV === */}
      <header className="fixed top-0 left-0 right-0 z-50 backdrop-blur-xl bg-dark-950/60 border-b border-white/[0.04]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent-teal to-teal-600 flex items-center justify-center shadow-glow-teal">
              <HiShieldCheck className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="text-sm font-bold text-gradient">ClaimFlow AI</span>
              <span className="hidden sm:block text-[9px] uppercase tracking-[0.15em] text-dark-600">Command Center</span>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-8 text-sm text-dark-400">
            <a href="#engines" className="hover:text-accent-teal transition-colors">AI Engines</a>
            <a href="#how-it-works" className="hover:text-accent-teal transition-colors">How It Works</a>
            <a href="#roles" className="hover:text-accent-teal transition-colors">Roles</a>
          </nav>
          <button
            onClick={() => navigate('/login')}
            className="px-5 py-2 bg-gradient-to-r from-accent-teal to-teal-600 text-white text-sm font-medium rounded-lg shadow-glow-teal hover:shadow-glow-teal-lg hover:scale-[1.02] transition-all duration-300 btn-shine"
          >
            Access System
          </button>
        </div>
      </header>

      {/* === SECTION 1: HERO === */}
      <section className="relative z-10 min-h-screen flex items-center pt-16">
        <div className="max-w-7xl mx-auto px-6 py-20 grid lg:grid-cols-2 gap-16 items-center">
          {/* Left */}
          <div style={{ animation: 'fadeUp 0.8s ease-out' }}>
            <div className="flex items-center gap-2 mb-6">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs uppercase tracking-widest text-dark-500">AI-Powered Insurance Claims Platform</span>
            </div>
            <h1 className="text-5xl lg:text-6xl font-bold leading-[1.1] mb-6">
              <span className="text-dark-100">Process Claims</span><br />
              <span className="text-gradient">10x Faster</span><br />
              <span className="text-dark-100">with AI</span>
              <span className="inline-block w-[3px] h-12 bg-accent-teal ml-2 animate-pulse" />
            </h1>
            <p className="text-lg text-dark-400 leading-relaxed mb-8 max-w-lg">
              Replace 500-person TPA teams with a 50-person AI-augmented operation.
              Four AI engines process every claim — from OCR extraction to fraud detection — in under 45 minutes.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={() => navigate('/login')}
                className="px-8 py-3.5 bg-gradient-to-r from-accent-teal to-teal-600 text-white font-semibold rounded-xl shadow-glow-teal-lg hover:shadow-[0_0_50px_rgba(20,184,166,0.4)] hover:scale-[1.03] transition-all duration-300 btn-shine flex items-center gap-2"
              >
                Get Started <HiArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#how-it-works"
                className="px-8 py-3.5 border border-white/[0.08] text-dark-300 font-medium rounded-xl hover:border-accent-teal/30 hover:text-accent-teal hover:shadow-glow-teal backdrop-blur-sm transition-all duration-300 flex items-center gap-2"
              >
                See How It Works <HiChevronDown className="w-4 h-4" />
              </a>
            </div>

            {/* IRDAI compliance badge */}
            <div className="flex items-center gap-6 mt-10 pt-8 border-t border-white/[0.04]">
              {[
                { icon: HiShieldCheck, label: 'IRDAI Compliant' },
                { icon: HiLockClosed, label: 'End-to-End Encrypted' },
                { icon: HiClock, label: '1-Hour Pre-Auth SLA' },
              ].map((badge, i) => (
                <div key={i} className="flex items-center gap-2 text-dark-500">
                  <badge.icon className="w-4 h-4 text-accent-teal/60" />
                  <span className="text-xs">{badge.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right — Orbiting engines visualization */}
          <div className="hidden lg:flex items-center justify-center" style={{ animation: 'fadeUp 0.8s ease-out 0.3s backwards' }}>
            <div className="relative w-[420px] h-[420px]">
              {/* Orbiting engine icons */}
              {engines.map((engine, i) => (
                <div key={i} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ animation: `orbit 30s linear ${-i * 7.5}s infinite` }}>
                  <div className="w-14 h-14 rounded-xl bg-dark-900/80 border border-white/[0.08] flex items-center justify-center backdrop-blur-md group cursor-default" style={{ boxShadow: `0 0 20px ${engine.color}25` }}>
                    <engine.icon className="w-7 h-7" style={{ color: engine.color }} />
                  </div>
                </div>
              ))}
              {/* Center */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-accent-teal/20 to-accent-violet/20 border border-white/[0.06] flex items-center justify-center mb-4 shadow-glow-teal" style={{ animation: 'pulseGlow 3s ease-in-out infinite' }}>
                  <HiSparkles className="w-10 h-10 text-accent-teal" />
                </div>
                <p className="text-sm font-semibold text-dark-200">AI Pipeline</p>
                <p className="text-xs text-dark-500">4 Engines</p>
              </div>
              {/* Orbit rings */}
              <div className="absolute inset-8 border border-white/[0.03] rounded-full" />
              <div className="absolute inset-0 border border-white/[0.02] rounded-full" />
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-dark-600">
          <span className="text-[10px] uppercase tracking-widest">Scroll to explore</span>
          <div className="w-5 h-8 rounded-full border border-white/[0.1] flex justify-center pt-1.5">
            <div className="w-1 h-2 rounded-full bg-accent-teal animate-bounce" />
          </div>
        </div>
      </section>

      {/* === SECTION 2: AI ENGINES === */}
      <section id="engines" className="relative z-10 py-24">
        <div className="max-w-7xl mx-auto px-6">
          <Section>
            <div className="text-center mb-16">
              <span className="text-xs uppercase tracking-widest text-accent-teal mb-3 block">Powered By</span>
              <h2 className="text-4xl font-bold text-dark-100 mb-4">Four AI Engines</h2>
              <p className="text-dark-400 max-w-2xl mx-auto">Every claim is processed by four specialized AI engines simultaneously. From document extraction to fraud detection — fully automated.</p>
              <div className="mt-4 h-[2px] w-20 bg-gradient-to-r from-transparent via-accent-teal to-transparent mx-auto" />
            </div>
          </Section>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {engines.map((engine, i) => (
              <Section key={i} delay={i * 100}>
                <div className="glass-card p-6 h-full group cyber-corners">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 border border-white/[0.06] transition-all duration-300 group-hover:scale-110" style={{ background: `${engine.color}15`, boxShadow: `0 0 15px ${engine.color}20` }}>
                    <engine.icon className="w-6 h-6" style={{ color: engine.color }} />
                  </div>
                  <h3 className="text-lg font-semibold text-dark-100 mb-2">{engine.name}</h3>
                  <p className="text-sm text-dark-400 leading-relaxed mb-4">{engine.desc}</p>
                  <div className="pt-3 border-t border-white/[0.04]">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-dark-600">{engine.model}</span>
                  </div>
                </div>
              </Section>
            ))}
          </div>
        </div>
      </section>

      {/* === SECTION 3: HOW IT WORKS === */}
      <section id="how-it-works" className="relative z-10 py-24">
        <div className="max-w-7xl mx-auto px-6">
          <Section>
            <div className="text-center mb-16">
              <span className="text-xs uppercase tracking-widest text-accent-violet mb-3 block">Process</span>
              <h2 className="text-4xl font-bold text-dark-100 mb-4">How It Works</h2>
              <p className="text-dark-400 max-w-2xl mx-auto">From document upload to final decision — the entire claims workflow automated with AI.</p>
              <div className="mt-4 h-[2px] w-20 bg-gradient-to-r from-transparent via-accent-violet to-transparent mx-auto" />
            </div>
          </Section>
          <div className="grid md:grid-cols-4 gap-6">
            {steps.map((step, i) => (
              <Section key={i} delay={i * 150}>
                <div className="relative">
                  {i < 3 && <div className="hidden md:block absolute top-8 left-full w-full h-[1px] bg-gradient-to-r from-white/[0.06] to-transparent z-0" />}
                  <div className="glass-card p-6 relative z-10">
                    <div className="flex items-center gap-3 mb-4">
                      <span className="text-3xl font-bold text-gradient-teal font-mono">{step.num}</span>
                      <div className="w-10 h-10 rounded-lg bg-accent-teal/10 border border-white/[0.06] flex items-center justify-center">
                        <step.icon className="w-5 h-5 text-accent-teal" />
                      </div>
                    </div>
                    <h3 className="text-lg font-semibold text-dark-100 mb-2">{step.title}</h3>
                    <p className="text-sm text-dark-400 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              </Section>
            ))}
          </div>
        </div>
      </section>

      {/* === SECTION 4: STATS === */}
      <section className="relative z-10 py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {stats.map((stat, i) => (
              <Section key={i} delay={i * 100}>
                <div className="glass-card p-6 text-center group">
                  <div className="w-12 h-12 rounded-xl bg-accent-teal/10 border border-white/[0.06] flex items-center justify-center mx-auto mb-4 group-hover:shadow-glow-teal transition-all duration-300">
                    <stat.icon className="w-6 h-6 text-accent-teal" />
                  </div>
                  <p className="text-3xl font-bold text-gradient-teal font-mono mb-1">
                    <AnimatedCounter end={stat.value} suffix={stat.suffix} />
                  </p>
                  <p className="text-xs uppercase tracking-wider text-dark-500">{stat.label}</p>
                </div>
              </Section>
            ))}
          </div>
        </div>
      </section>

      {/* === SECTION 5: ROLES === */}
      <section id="roles" className="relative z-10 py-24">
        <div className="max-w-7xl mx-auto px-6">
          <Section>
            <div className="text-center mb-16">
              <span className="text-xs uppercase tracking-widest text-amber-400 mb-3 block">Access Levels</span>
              <h2 className="text-4xl font-bold text-dark-100 mb-4">Four Specialized Portals</h2>
              <p className="text-dark-400 max-w-2xl mx-auto">Each role gets a purpose-built interface optimized for their workflow.</p>
              <div className="mt-4 h-[2px] w-20 bg-gradient-to-r from-transparent via-amber-400 to-transparent mx-auto" />
            </div>
          </Section>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {roles.map((role, i) => (
              <Section key={i} delay={i * 100}>
                <div className="glass-card p-6 h-full group">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 border border-white/[0.06] group-hover:scale-110 transition-all duration-300" style={{ background: `${role.color}15`, boxShadow: `0 0 15px ${role.color}20` }}>
                    <role.icon className="w-6 h-6" style={{ color: role.color }} />
                  </div>
                  <h3 className="text-lg font-semibold text-dark-100 mb-2">{role.title}</h3>
                  <p className="text-sm text-dark-400 leading-relaxed mb-4">{role.desc}</p>
                  <div className="space-y-2">
                    {role.features.map((f, j) => (
                      <div key={j} className="flex items-center gap-2 text-xs text-dark-500">
                        <HiCheckCircle className="w-3.5 h-3.5 flex-shrink-0" style={{ color: role.color }} />
                        {f}
                      </div>
                    ))}
                  </div>
                </div>
              </Section>
            ))}
          </div>
        </div>
      </section>

      {/* === SECTION 6: CTA === */}
      <section className="relative z-10 py-24">
        <div className="max-w-4xl mx-auto px-6">
          <Section>
            <div className="glass-card p-12 text-center glow-border-teal relative overflow-hidden">
              {/* Decorative light beam */}
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[200px] h-full opacity-[0.04]" style={{ background: 'linear-gradient(180deg, rgba(20,184,166,0.5), transparent)', filter: 'blur(40px)' }} />
              </div>
              <div className="relative z-10">
                <h2 className="text-3xl font-bold text-dark-100 mb-4">Ready to Transform Your TPA Operations?</h2>
                <p className="text-dark-400 mb-8 max-w-xl mx-auto">Join the IRDAI-compliant AI revolution. Process claims 10x faster with four AI engines working in parallel.</p>
                <button
                  onClick={() => navigate('/login')}
                  className="px-10 py-4 bg-gradient-to-r from-accent-teal to-teal-600 text-white font-semibold rounded-xl shadow-glow-teal-lg hover:shadow-[0_0_60px_rgba(20,184,166,0.4)] hover:scale-[1.03] transition-all duration-300 btn-shine text-lg"
                >
                  Access the Platform
                </button>
                <div className="flex items-center justify-center gap-6 mt-8 text-xs text-dark-500">
                  <span className="flex items-center gap-1.5"><HiShieldCheck className="w-3.5 h-3.5 text-accent-teal/60" /> No setup required</span>
                  <span className="flex items-center gap-1.5"><HiUserGroup className="w-3.5 h-3.5 text-accent-teal/60" /> 9 demo accounts</span>
                  <span className="flex items-center gap-1.5"><HiLightningBolt className="w-3.5 h-3.5 text-accent-teal/60" /> Instant access</span>
                </div>
              </div>
            </div>
          </Section>
        </div>
      </section>

      {/* === FOOTER === */}
      <footer className="relative z-10 border-t border-white/[0.04] py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-gradient">ClaimFlow AI</span>
            <span className="text-xs text-dark-600">v1.0.0</span>
          </div>
          <p className="text-xs text-dark-600">Built by <span className="text-dark-400 font-medium">Team Heisenbug</span></p>
          <div className="flex items-center gap-4 text-[10px] text-dark-600 uppercase tracking-wider">
            <span>IRDAI Compliant</span>
            <span className="w-1 h-1 rounded-full bg-dark-700" />
            <span>Groq AI</span>
            <span className="w-1 h-1 rounded-full bg-dark-700" />
            <span>MongoDB</span>
          </div>
        </div>
      </footer>

      {/* === BOTTOM STATUS BAR === */}
      <div className="fixed bottom-0 left-0 right-0 h-7 bg-dark-950/80 backdrop-blur-xl border-t border-white/[0.03] flex items-center px-6 z-50">
        <div className="flex items-center gap-4 text-[9px] text-dark-600 uppercase tracking-wider w-full overflow-hidden">
          <span className="flex items-center gap-1.5 flex-shrink-0"><span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" /> Systems Operational</span>
          <div className="flex-1 overflow-hidden">
            <div className="whitespace-nowrap" style={{ animation: 'tickerScroll 40s linear infinite' }}>
              <span className="mx-6">4 AI Engines Active</span>
              <span className="mx-6">OmniOCR: Groq Vision 90B</span>
              <span className="mx-6">PolicyBrain: Groq 70B Versatile</span>
              <span className="mx-6">FraudShield: 10 Deterministic Rules</span>
              <span className="mx-6">SLA Tracker: Active (30s intervals)</span>
              <span className="mx-6">Socket.io: Real-time Updates</span>
              <span className="mx-6">IRDAI 1-Hour Pre-Auth Mandate Compliant</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
