export default function PageHeader({ title, description, actions }) {
  return (
    <div className="flex items-start justify-between mb-8" style={{ animation: 'fadeUp 0.4s ease-out' }}>
      <div>
        <h1 className="text-2xl font-bold text-dark-100 tracking-tight">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-dark-400">{description}</p>}
        <div className="mt-2 h-[2px] w-16 bg-gradient-to-r from-accent-teal to-transparent rounded-full" />
      </div>
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </div>
  );
}
