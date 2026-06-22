interface PageHeaderProps {
  eyebrow?: string
  title: string
  description?: string
  action?: React.ReactNode
  meta?: string
}

export function PageHeader({ eyebrow, title, description, action, meta }: PageHeaderProps) {
  return (
    <div className="flex items-start justify-between border-b border-ink-600 pb-6">
      <div>
        {eyebrow && <div className="section-number mb-3">{eyebrow}</div>}
        <h1 className="text-display-md font-black text-ash-800 tracking-tight">{title}</h1>
        {description && <p className="text-sm text-ash-600 mt-2 max-w-xl">{description}</p>}
      </div>
      <div className="flex items-center gap-3">
        {meta && <span className="text-2xs text-ash-500 font-mono">{meta}</span>}
        {action}
      </div>
    </div>
  )
}
