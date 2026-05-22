export default function Placeholder({ title }: { title: string }) {
  return (
    <div className="min-h-screen pt-32 px-6 flex items-center justify-center">
      <div className="text-center">
        <h1 className="font-display text-4xl mb-4 text-[var(--color-neon-blue)] glow-blue">{title}</h1>
        <p className="font-mono text-sm text-[var(--text-secondary)] uppercase tracking-widest">MODULE INITIATION PENDING</p>
      </div>
    </div>
  )
}
