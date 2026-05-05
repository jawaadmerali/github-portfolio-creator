import { useState, useEffect, useRef } from 'react'
import { Github, Globe, MapPin, Twitter, Mail, ExternalLink, ArrowLeft, Download, Palette, Edit2, Check, X } from 'lucide-react'

function useScrollReveal() {
  useEffect(() => {
    const els = document.querySelectorAll('.animate-on-scroll')
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add('visible') }),
      { threshold: 0.1 }
    )
    els.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])
}

function EditableText({ value, onChange, multiline = false, className = '' }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const inputRef = useRef(null)

  useEffect(() => { if (editing) inputRef.current?.focus() }, [editing])
  useEffect(() => { setDraft(value) }, [value])

  const save = () => { onChange(draft); setEditing(false) }
  const cancel = () => { setDraft(value); setEditing(false) }

  if (!editing) {
    return (
      <span className={`group relative cursor-pointer ${className}`} onClick={() => setEditing(true)}>
        {value}
        <Edit2 size={12} className="inline ml-2 text-white/20 group-hover:text-accent/50 transition-colors" />
      </span>
    )
  }

  return (
    <span className="relative inline-block w-full">
      {multiline ? (
        <textarea
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="w-full bg-surface-raised border border-accent/40 rounded-lg px-3 py-2 text-white resize-none text-sm focus:outline-none focus:ring-1 focus:ring-accent/30"
          rows={4}
        />
      ) : (
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="w-full bg-surface-raised border border-accent/40 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-1 focus:ring-accent/30"
        />
      )}
      <span className="flex gap-2 mt-1">
        <button onClick={save} className="text-xs text-accent hover:text-accent/80 flex items-center gap-1">
          <Check size={12} /> Save
        </button>
        <button onClick={cancel} className="text-xs text-white/40 hover:text-white/60 flex items-center gap-1">
          <X size={12} /> Cancel
        </button>
      </span>
    </span>
  )
}

const CATEGORY_COLORS = {
  'web-app': 'text-accent border-accent/30 bg-accent/5',
  mobile: 'text-accent-blue border-accent-blue/30 bg-accent-blue/5',
  'cli-tool': 'text-accent-warm border-accent-warm/30 bg-accent-warm/5',
  library: 'text-accent-pink border-accent-pink/30 bg-accent-pink/5',
  'data-science': 'text-purple-400 border-purple-400/30 bg-purple-400/5',
  devops: 'text-orange-400 border-orange-400/30 bg-orange-400/5',
  api: 'text-cyan-400 border-cyan-400/30 bg-cyan-400/5',
  game: 'text-yellow-400 border-yellow-400/30 bg-yellow-400/5',
  other: 'text-white/50 border-white/10 bg-white/5',
}

const THEMES = {
  emerald: { name: 'Emerald', accent: '#6EE7B7', bg: '#0A0A0F' },
  sapphire: { name: 'Sapphire', accent: '#60A5FA', bg: '#080B14' },
  rose: { name: 'Rose', accent: '#F472B6', bg: '#110A0F' },
  amber: { name: 'Amber', accent: '#FCD34D', bg: '#0F0E08' },
  violet: { name: 'Violet', accent: '#A78BFA', bg: '#0C0B14' },
}

const TECH_STYLES = {
  JavaScript: 'border-yellow-400/40 text-yellow-300 bg-yellow-400/10',
  TypeScript: 'border-blue-400/40 text-blue-300 bg-blue-400/10',
  Python: 'border-sky-400/40 text-sky-300 bg-sky-400/10',
  HTML: 'border-orange-400/40 text-orange-300 bg-orange-400/10',
  CSS: 'border-indigo-400/40 text-indigo-300 bg-indigo-400/10',
  React: 'border-cyan-400/40 text-cyan-300 bg-cyan-400/10',
  'Next.js': 'border-white/30 text-white/80 bg-white/5',
  'Node.js': 'border-green-400/40 text-green-300 bg-green-400/10',
  Express: 'border-zinc-300/30 text-zinc-300 bg-zinc-400/10',
  MongoDB: 'border-emerald-400/40 text-emerald-300 bg-emerald-400/10',
  PostgreSQL: 'border-blue-500/40 text-blue-300 bg-blue-500/10',
  Docker: 'border-cyan-500/40 text-cyan-300 bg-cyan-500/10',
  Shell: 'border-lime-400/40 text-lime-300 bg-lime-400/10',
  Go: 'border-sky-500/40 text-sky-300 bg-sky-500/10',
  Rust: 'border-amber-500/40 text-amber-300 bg-amber-500/10',
}

function getTechStyle(tech) {
  return TECH_STYLES[tech] || 'border-surface-border/70 text-white/75 bg-ink/60'
}

function PortfolioStats({ repos }) {
  const totalStars = repos.reduce((sum, r) => sum + (r.stars || 0), 0)
  const totalForks = repos.reduce((sum, r) => sum + (r.forks || 0), 0)
  const topStack = [...new Set(repos.flatMap((r) => (r.technologies || r.languages || []).slice(0, 2)))].slice(0, 4)

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8 animate-on-scroll">
      <div className="rounded-2xl border border-surface-border bg-surface-raised/70 p-4">
        <p className="text-[11px] font-mono uppercase tracking-[0.15em] text-white/40">Projects</p>
        <p className="text-2xl font-display text-white mt-1">{repos.length}</p>
      </div>
      <div className="rounded-2xl border border-surface-border bg-surface-raised/70 p-4">
        <p className="text-[11px] font-mono uppercase tracking-[0.15em] text-white/40">Stars</p>
        <p className="text-2xl font-display text-white mt-1">{totalStars}</p>
      </div>
      <div className="rounded-2xl border border-surface-border bg-surface-raised/70 p-4">
        <p className="text-[11px] font-mono uppercase tracking-[0.15em] text-white/40">Forks</p>
        <p className="text-2xl font-display text-white mt-1">{totalForks}</p>
      </div>
      <div className="rounded-2xl border border-surface-border bg-surface-raised/70 p-4">
        <p className="text-[11px] font-mono uppercase tracking-[0.15em] text-white/40">Core Stack</p>
        <p className="text-sm text-white/80 mt-1 leading-relaxed">{topStack.join(' · ') || 'Generalist'}</p>
      </div>
    </div>
  )
}

function ProjectCard({ repo, jobKeywords, index, editMode, onUpdate }) {
  const categoryStyle = CATEGORY_COLORS[repo.category] || CATEGORY_COLORS.other
  const techList = (repo.technologies || repo.languages || []).slice(0, 10)
  const languageSet = new Set(['JavaScript', 'TypeScript', 'Python', 'Java', 'C', 'C++', 'C#', 'Go', 'Rust', 'Ruby', 'PHP', 'Swift', 'Kotlin', 'Dart', 'HTML', 'CSS', 'Shell', 'R'])
  const languages = techList.filter((t) => languageSet.has(String(t)))
  const frameworks = techList.filter((t) => !languageSet.has(String(t)))

  return (
    <article className={`card-base card-hover animate-on-scroll delay-${Math.min((index % 3) * 100 + 100, 400)} relative overflow-hidden`}>
      <div className="absolute inset-0 pointer-events-none opacity-20 bg-gradient-to-r from-accent/10 via-transparent to-accent-blue/10" />
      <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className={`text-xs font-mono px-2 py-0.5 rounded-md border ${categoryStyle}`}>
              {repo.category?.replace('-', ' ')}
            </span>
          </div>

          <h3 className="font-display font-bold text-white text-2xl leading-tight mb-2">
            {editMode ? <EditableText value={repo.title || repo.name} onChange={(v) => onUpdate({ title: v })} className="text-white" /> : (repo.title || repo.name)}
          </h3>

          <p className="text-white/75 text-[15px] leading-relaxed mb-4 max-w-3xl">
            {editMode ? (
              <EditableText value={repo.summary} onChange={(v) => onUpdate({ summary: v })} multiline className="text-white/70 text-sm" />
            ) : repo.summary}
          </p>

          {repo.impact && (
            <p className="text-accent/75 text-sm font-mono border-l-2 border-accent/30 pl-3 mb-4 leading-relaxed italic">
              {repo.impact}
            </p>
          )}

          {repo.highlights?.length > 0 && (
            <ul className="space-y-1.5">
              {repo.highlights.slice(0, 2).map((h, i) => (
                <li key={i} className="text-sm text-white/55 flex items-start gap-2">
                  <span className="text-accent/60 mt-0.5 shrink-0">▸</span>
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="lg:col-span-4 lg:border-l lg:border-surface-border lg:pl-6 flex flex-col justify-between gap-5">
          <div className="flex gap-2 justify-start lg:justify-end">
            {repo.homepage && (
              <a href={repo.homepage} target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-lg bg-surface-muted border border-surface-border flex items-center justify-center text-white/40 hover:text-accent hover:border-accent/40 transition-all">
                <Globe size={15} />
              </a>
            )}
            <a href={repo.htmlUrl} target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-lg bg-surface-muted border border-surface-border flex items-center justify-center text-white/40 hover:text-accent hover:border-accent/40 transition-all">
              <ExternalLink size={15} />
            </a>
          </div>

          <div className="pt-1 border-t border-surface-border space-y-3">
            {languages.length > 0 && (
              <div>
                <p className="text-[10px] font-mono text-accent/70 uppercase tracking-[0.18em] mb-1.5">Languages</p>
                <div className="flex flex-wrap gap-1.5">
                  {languages.map((tech) => {
                    const isMatch = jobKeywords?.some((kw) => kw.toLowerCase() === String(tech).toLowerCase())
                    return (
                      <span key={`lang-${tech}`} className={`skill-pill ${getTechStyle(tech)} ${isMatch ? '!border-accent/50 !text-accent/90 !bg-accent/5' : ''}`}>
                        <span className="mr-1.5 opacity-80">●</span>
                        {isMatch && <span className="mr-1 text-accent">✦</span>}
                        {tech}
                      </span>
                    )
                  })}
                </div>
              </div>
            )}

            {frameworks.length > 0 && (
              <div>
                <p className="text-[10px] font-mono text-accent-blue/70 uppercase tracking-[0.18em] mb-1.5">Frameworks & Tools</p>
                <div className="flex flex-wrap gap-1.5">
                  {frameworks.map((tech) => {
                    const isMatch = jobKeywords?.some((kw) => kw.toLowerCase() === String(tech).toLowerCase())
                    return (
                      <span key={`fw-${tech}`} className={`skill-pill ${getTechStyle(tech)} ${isMatch ? '!border-accent/50 !text-accent/90 !bg-accent/5' : ''}`}>
                        <span className="mr-1.5 opacity-80">◆</span>
                        {isMatch && <span className="mr-1 text-accent">✦</span>}
                        {tech}
                      </span>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="hidden">
            {techList.map((tech) => {
              const isMatch = jobKeywords?.some((kw) => kw.toLowerCase() === String(tech).toLowerCase())
              return (
                <span key={tech} className={`skill-pill ${isMatch ? '!border-accent/50 !text-accent/90 !bg-accent/5' : ''}`}>
                  {isMatch && <span className="mr-1 text-accent">✦</span>}
                  {tech}
                </span>
              )
            })}
          </div>
        </aside>
      </div>
    </article>
  )
}

function SkillsSection({ skills }) {
  const categories = [
    { key: 'languages', label: 'Languages', color: 'text-accent' },
    { key: 'frameworks', label: 'Frameworks', color: 'text-accent-blue' },
    { key: 'tools', label: 'Tools & Platforms', color: 'text-accent-warm' },
    { key: 'databases', label: 'Databases', color: 'text-accent-pink' },
    { key: 'concepts', label: 'Concepts', color: 'text-purple-400' },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {categories.filter((cat) => skills[cat.key]?.length > 0).map((cat, i) => (
        <div key={cat.key} className={`card-base animate-on-scroll delay-${(i % 3) * 100 + 100} bg-gradient-to-br from-surface-raised to-ink/80`}>
          <div className="flex items-center justify-between mb-3">
            <p className={`section-label ${cat.color} mb-0`}>{cat.label}</p>
            <span className="text-[10px] font-mono text-white/35">{skills[cat.key].length} items</span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {skills[cat.key].map((s) => (
              <span key={s} className={`skill-pill !text-sm !px-3.5 !py-1.5 hover:!border-accent/60 ${getTechStyle(s)}`}>
                <span className="mr-1.5 opacity-80">•</span>
                {s}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function ResumeSection({ profile }) {
  const hasExperience = Array.isArray(profile.experience) && profile.experience.length > 0
  const hasEducation = Array.isArray(profile.education) && profile.education.length > 0
  const hasCerts = Array.isArray(profile.certifications) && profile.certifications.length > 0
  const hasAchievements = Array.isArray(profile.achievements) && profile.achievements.length > 0

  if (!hasExperience && !hasEducation && !hasCerts && !hasAchievements) return null

  return (
    <section className="px-6 py-16 border-t border-surface-border/30">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-4 mb-10 animate-on-scroll">
          <div><p className="section-label">Professional Background</p><h2 className="section-title">Experience & Credentials</h2></div>
          <div className="flex-1 h-px bg-gradient-to-r from-surface-border to-transparent" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {hasExperience && (
            <div className="lg:col-span-2 card-base animate-on-scroll">
              <p className="section-label mb-4">Experience</p>
              <div className="space-y-4">
                {profile.experience.slice(0, 5).map((exp, idx) => (
                  <div key={`${exp.role || 'role'}-${idx}`} className="rounded-xl border border-surface-border bg-ink/40 p-4">
                    <p className="text-white font-semibold">{exp.role || 'Role'}</p>
                    <p className="text-accent/80 text-sm mt-0.5">{exp.company || ''} {exp.period ? `· ${exp.period}` : ''}</p>
                    {Array.isArray(exp.highlights) && exp.highlights.length > 0 && (
                      <ul className="mt-2 space-y-1.5">
                        {exp.highlights.slice(0, 3).map((h, i) => (
                          <li key={i} className="text-sm text-white/60 flex items-start gap-2">
                            <span className="text-accent/60 mt-0.5">▸</span>
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-5">
            {hasEducation && (
              <div className="card-base animate-on-scroll">
                <p className="section-label mb-3">Education</p>
                <div className="space-y-2">
                  {profile.education.slice(0, 5).map((item, i) => (
                    <p key={i} className="text-sm text-white/70 border-l-2 border-accent/25 pl-3">{item}</p>
                  ))}
                </div>
              </div>
            )}
            {hasCerts && (
              <div className="card-base animate-on-scroll">
                <p className="section-label mb-3">Certifications</p>
                <div className="flex flex-wrap gap-2">
                  {profile.certifications.slice(0, 8).map((item, i) => (
                    <span key={i} className="skill-pill">{item}</span>
                  ))}
                </div>
              </div>
            )}
            {hasAchievements && (
              <div className="card-base animate-on-scroll">
                <p className="section-label mb-3">Achievements</p>
                <ul className="space-y-1.5">
                  {profile.achievements.slice(0, 6).map((item, i) => (
                    <li key={i} className="text-sm text-white/65 flex items-start gap-2">
                      <span className="text-accent/60 mt-0.5">✦</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export default function PortfolioPage({ data, onBack }) {
  useScrollReveal()
  const [portfolio, setPortfolio] = useState(data)
  const [editMode, setEditMode] = useState(false)
  const [theme, setTheme] = useState('emerald')
  const [showThemes, setShowThemes] = useState(false)
  const [exporting, setExporting] = useState(false)
  const { profile, repos, jobKeywords, hasJobTargeting } = portfolio

  useEffect(() => {
    const t = THEMES[theme]
    document.documentElement.style.setProperty('--accent', t.accent)
    document.body.style.background = t.bg
  }, [theme])

  const updateProfile = (updates) => setPortfolio((p) => ({ ...p, profile: { ...p.profile, ...updates } }))
  const updateRepo = (index, updates) => setPortfolio((p) => ({ ...p, repos: p.repos.map((r, i) => (i === index ? { ...r, ...updates } : r)) }))

  const handleExport = async () => {
    setExporting(true)
    try {
      const html2pdf = (await import('html2pdf.js')).default
      await html2pdf().from(document.getElementById('portfolio-content')).set({
        margin: 0,
        filename: `${profile.login}-portfolio.pdf`,
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      }).save()
    } catch (e) {
      alert('PDF export failed: ' + e.message)
    } finally {
      setExporting(false)
    }
  }

  const socialLinks = [
    profile.htmlUrl && { icon: Github, href: profile.htmlUrl, label: 'GitHub' },
    profile.blog && { icon: Globe, href: profile.blog.startsWith('http') ? profile.blog : `https://${profile.blog}`, label: 'Website' },
    profile.email && { icon: Mail, href: `mailto:${profile.email}`, label: profile.email },
    profile.twitterUsername && { icon: Twitter, href: `https://twitter.com/${profile.twitterUsername}`, label: `@${profile.twitterUsername}` },
  ].filter(Boolean)

  return (
    <div className="min-h-screen bg-ink noise-bg" id="portfolio-content">
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-surface-raised/80 backdrop-blur-xl border border-surface-border rounded-2xl px-4 py-2.5 shadow-2xl">
        <button onClick={onBack} className="flex items-center gap-1.5 text-white/50 hover:text-white text-sm font-display transition-colors"><ArrowLeft size={15} /><span className="hidden sm:inline">Back</span></button>
        <div className="w-px h-5 bg-surface-border" />
        <button onClick={() => setEditMode(!editMode)} className={`flex items-center gap-1.5 text-sm font-display transition-colors ${editMode ? 'text-accent' : 'text-white/50 hover:text-white'}`}><Edit2 size={15} /><span className="hidden sm:inline">{editMode ? 'Editing' : 'Edit'}</span></button>
        <div className="relative">
          <button onClick={() => setShowThemes(!showThemes)} className="flex items-center gap-1.5 text-white/50 hover:text-white text-sm font-display transition-colors"><Palette size={15} /><span className="hidden sm:inline">Theme</span></button>
          {showThemes && (
            <div className="absolute top-full mt-2 right-0 bg-surface-raised border border-surface-border rounded-xl p-2 flex gap-2 shadow-2xl">
              {Object.entries(THEMES).map(([key, t]) => (
                <button key={key} onClick={() => { setTheme(key); setShowThemes(false) }} title={t.name} className={`w-6 h-6 rounded-full border-2 transition-all ${theme === key ? 'border-white scale-110' : 'border-transparent'}`} style={{ background: t.accent }} />
              ))}
            </div>
          )}
        </div>
        <div className="w-px h-5 bg-surface-border" />
        <button onClick={handleExport} disabled={exporting} className="flex items-center gap-1.5 text-white/50 hover:text-white text-sm font-display transition-colors disabled:opacity-40"><Download size={15} /><span className="hidden sm:inline">{exporting ? 'Exporting…' : 'Export PDF'}</span></button>
      </div>

      <section className="relative overflow-hidden pt-28 pb-20 px-6">
        <div className="glow-orb w-[800px] h-[400px] bg-accent/8 -top-32 left-1/2 -translate-x-1/2" style={{ background: 'var(--accent, #6EE7B7)', opacity: 0.06 }} />
        <div className="max-w-5xl mx-auto">
          {hasJobTargeting && (
            <div className="flex justify-center mb-8 animate-on-scroll">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent-warm/10 border border-accent-warm/30 text-accent-warm/80 text-xs font-mono">
                ✦ Tailored for your target role
                {jobKeywords?.slice(0, 3).map((k) => <span key={k} className="bg-accent-warm/10 px-2 py-0.5 rounded-md">{k}</span>)}
              </div>
            </div>
          )}

          <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
            <div className="shrink-0 animate-on-scroll">
              <div className="relative w-28 h-28 md:w-32 md:h-32">
                <div className="absolute inset-0 rounded-2xl" style={{ background: 'var(--accent, #6EE7B7)', opacity: 0.15, transform: 'rotate(6deg)' }} />
                <img src={profile.avatar} alt={profile.name} className="relative w-full h-full rounded-2xl object-cover border-2 border-surface-border" />
              </div>
            </div>
            <div className="flex-1 text-center md:text-left animate-on-scroll delay-100">
              <p className="section-label mb-2">{profile.location && <span className="inline-flex items-center gap-1"><MapPin size={11} />{profile.location} · </span>}{profile.company || 'Software Engineer'}</p>
              <h1 className="font-display text-5xl md:text-6xl font-extrabold text-white tracking-tight leading-none mb-3">{editMode ? <EditableText value={profile.name} onChange={(v) => updateProfile({ name: v })} className="text-white" /> : profile.name}</h1>
              <p className="text-xl text-white/60 mb-6 font-light leading-relaxed" style={{ color: 'var(--accent, #6EE7B7)', opacity: 0.7 }}>{editMode ? <EditableText value={profile.tagline} onChange={(v) => updateProfile({ tagline: v })} /> : profile.tagline}</p>
              {profile.topSkills?.length > 0 && <div className="flex flex-wrap gap-2 justify-center md:justify-start mb-6">{profile.topSkills.map((s) => <span key={s} className="skill-pill" style={{ borderColor: 'var(--accent, #6EE7B7)', color: 'var(--accent, #6EE7B7)', opacity: 0.8 }}>{s}</span>)}</div>}
              <div className="flex gap-3 justify-center md:justify-start">
                {socialLinks.map(({ icon: Icon, href, label }) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-white/40 hover:text-white transition-colors border border-surface-border hover:border-surface-raised px-3 py-2 rounded-lg"><Icon size={14} /><span className="hidden sm:inline">{label}</span></a>)}
              </div>
            </div>
          </div>
          {Array.isArray(profile.bio) && (
            <div className="mt-12 max-w-3xl animate-on-scroll delay-200">
              <div className="flex items-center gap-3 mb-5"><div className="w-6 h-px" style={{ background: 'var(--accent, #6EE7B7)', opacity: 0.5 }} /><p className="section-label">About</p></div>
              <div className="space-y-4">
                {profile.bio.map((para, i) => <p key={i} className="text-white/70 leading-relaxed text-lg font-light">{editMode ? <EditableText value={para} onChange={(v) => { const next = [...profile.bio]; next[i] = v; updateProfile({ bio: next }) }} multiline className="text-white/70" /> : para}</p>)}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="px-6 py-16 max-w-6xl mx-auto">
        <div className="flex items-center gap-4 mb-8 animate-on-scroll">
          <div><p className="section-label">Featured Work</p><h2 className="section-title">Projects</h2></div>
          <div className="flex-1 h-px bg-gradient-to-r from-surface-border to-transparent" />
        </div>
        <PortfolioStats repos={repos} />
        <div className="flex flex-col gap-5">
          {repos.map((repo, i) => <ProjectCard key={repo.name} repo={repo} index={i} jobKeywords={jobKeywords} editMode={editMode} onUpdate={(updates) => updateRepo(i, updates)} />)}
        </div>
      </section>

      {profile.skills && Object.values(profile.skills).some((arr) => arr?.length > 0) && (
        <section className="px-6 py-16 border-t border-surface-border/30">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center gap-4 mb-10 animate-on-scroll">
              <div><p className="section-label">Capabilities</p><h2 className="section-title">Skills & Technologies</h2></div>
              <div className="flex-1 h-px bg-gradient-to-r from-surface-border to-transparent" />
            </div>
            <SkillsSection skills={profile.skills} />
          </div>
        </section>
      )}

      <ResumeSection profile={profile} />

      <section className="px-6 py-20 border-t border-surface-border/30">
        <div className="max-w-2xl mx-auto text-center animate-on-scroll">
          <p className="section-label mb-3">Get In Touch</p>
          <h2 className="section-title mb-4">Let's Work Together</h2>
          <p className="text-white/50 mb-8 leading-relaxed">I'm always open to interesting projects and opportunities. Feel free to reach out.</p>
          <div className="flex flex-wrap gap-3 justify-center">
            {profile.email && <a href={`mailto:${profile.email}`} className="btn-primary flex items-center gap-2"><Mail size={16} />Send Email</a>}
            <a href={profile.htmlUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost flex items-center gap-2"><Github size={16} />View GitHub</a>
            {profile.blog && <a href={profile.blog.startsWith('http') ? profile.blog : `https://${profile.blog}`} target="_blank" rel="noopener noreferrer" className="btn-ghost flex items-center gap-2"><Globe size={16} />Website</a>}
          </div>
        </div>
      </section>

      <footer className="border-t border-surface-border/30 px-6 py-6 text-center">
        <p className="text-white/20 text-xs font-mono">Generated by PortfolioGen · {new Date().getFullYear()}</p>
      </footer>
    </div>
  )
}
