import { useMemo } from 'react';

export default function AnimatedBackground() {
  // Generate particles once
  const particles = useMemo(() =>
    Array.from({ length: 50 }, (_, i) => ({
      id: i,
      size: Math.random() * 3 + 1,
      x: Math.random() * 100,
      y: Math.random() * 100,
      duration: Math.random() * 25 + 15,
      delay: Math.random() * 10,
      opacity: Math.random() * 0.4 + 0.05,
      color: i % 4 === 0 ? '#14b8a6' : i % 4 === 1 ? '#8b5cf6' : i % 4 === 2 ? '#3b82f6' : '#06b6d4',
    })), []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" style={{ isolation: 'isolate' }}>
      {/* Deep space gradient base */}
      <div className="absolute inset-0" style={{
        background: 'radial-gradient(ellipse at 20% 50%, rgba(20,184,166,0.04) 0%, transparent 50%), radial-gradient(ellipse at 80% 20%, rgba(139,92,246,0.03) 0%, transparent 50%), radial-gradient(ellipse at 50% 80%, rgba(59,130,246,0.02) 0%, transparent 50%)',
      }} />

      {/* Animated perspective grid */}
      <div className="absolute inset-0 overflow-hidden" style={{ perspective: '800px' }}>
        <div
          className="absolute w-[200%] h-[300%] -left-1/2 -top-full"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(20,184,166,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(20,184,166,0.06) 1px, transparent 1px)',
            backgroundSize: '50px 50px',
            transform: 'perspective(800px) rotateX(55deg)',
            animation: 'gridMove 25s linear infinite',
            maskImage: 'linear-gradient(to bottom, transparent 0%, black 20%, black 80%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 20%, black 80%, transparent 100%)',
          }}
        />
      </div>

      {/* Floating glow orbs — larger and more visible */}
      <div className="absolute rounded-full" style={{
        top: '5%', left: '10%',
        width: '30rem', height: '30rem',
        background: 'radial-gradient(circle, rgba(20,184,166,0.1) 0%, transparent 60%)',
        filter: 'blur(80px)',
        animation: 'float 12s ease-in-out infinite',
      }} />
      <div className="absolute rounded-full" style={{
        top: '50%', right: '5%',
        width: '35rem', height: '35rem',
        background: 'radial-gradient(circle, rgba(139,92,246,0.08) 0%, transparent 60%)',
        filter: 'blur(100px)',
        animation: 'float 8s ease-in-out 3s infinite',
      }} />
      <div className="absolute rounded-full" style={{
        bottom: '10%', left: '30%',
        width: '25rem', height: '25rem',
        background: 'radial-gradient(circle, rgba(59,130,246,0.06) 0%, transparent 60%)',
        filter: 'blur(70px)',
        animation: 'float 15s ease-in-out 1s infinite',
      }} />
      <div className="absolute rounded-full" style={{
        top: '30%', left: '60%',
        width: '20rem', height: '20rem',
        background: 'radial-gradient(circle, rgba(6,182,212,0.05) 0%, transparent 60%)',
        filter: 'blur(60px)',
        animation: 'float 10s ease-in-out 5s infinite',
      }} />

      {/* Scan line — more visible */}
      <div className="absolute left-0 w-full h-[2px]" style={{
        background: 'linear-gradient(90deg, transparent 0%, rgba(20,184,166,0.5) 30%, rgba(139,92,246,0.3) 70%, transparent 100%)',
        boxShadow: '0 0 15px rgba(20,184,166,0.3), 0 0 30px rgba(20,184,166,0.1)',
        animation: 'scanLine 6s linear infinite',
      }} />

      {/* Second scan line (slower, different color) */}
      <div className="absolute left-0 w-full h-[1px]" style={{
        background: 'linear-gradient(90deg, transparent 0%, rgba(139,92,246,0.3) 50%, transparent 100%)',
        boxShadow: '0 0 10px rgba(139,92,246,0.2)',
        animation: 'scanLine 12s linear 3s infinite',
      }} />

      {/* Particles */}
      {particles.map(p => (
        <div
          key={p.id}
          className="absolute rounded-full"
          style={{
            width: p.size,
            height: p.size,
            left: `${p.x}%`,
            top: `${p.y}%`,
            opacity: p.opacity,
            background: p.color,
            boxShadow: `0 0 ${p.size * 3}px ${p.color}`,
            animation: `float ${p.duration}s ease-in-out ${p.delay}s infinite`,
          }}
        />
      ))}

      {/* Noise texture overlay */}
      <div className="absolute inset-0 opacity-[0.015]" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
      }} />
    </div>
  );
}
