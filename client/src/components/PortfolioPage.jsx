import { useState, useEffect, useRef } from 'react'
import { Github, Globe, MapPin, Twitter, Mail, Star, GitFork, ExternalLink, ArrowLeft, Download, Palette, Edit2, Check, X } from 'lucide-react'

// ─── Scroll animation hook ──────────────────────────────
function useScrollReveal() {
  useEffect(() => {
    const els = document.querySelectorAll('.animate-on-scroll')
    const observer = new IntersectionObserver(
      (entries) => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible') }),
      { threshold: 0.1 }
    )
    els.forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [])
}

// ─── Editable text component ────────────────────────────
function EditableText({ value, onChange, multiline = false, className = '' }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const inputRef = useRef(null)

  useEffect(() => { if (editing) inputRef.current?.focus() }, [editing])

  const save = () => { onChange(draft); setEditing(false) }
  const cancel = () => { setDraft(value); setEditing(false) }

  if (!editing) {
    return (
      <span
        className={`group relative cursor-pointer ${className}`}
        onClick={() => setEditing(true)}
      >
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
          onChange={e => setDraft(e.target.value)}
          className="w-full bg-surface-raised border border-accent/40 rounded-lg px-3 py-2 text-white resize-none text-sm focus:outline-none focus:ring-1 focus:ring-accent/30"
          rows={4}
        />
      ) : (
        <input
          ref={inputRef}
          value={draft}
          onChange={e => setDraft(e.target.value)}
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

// ─── Category color mapping ──────────────────────────────
const CATEGORY_COLORS = {
  'web-app': 'text-accent border-accent/30 bg-accent/5',
  'mobile': 'text-accent-blue border-accent-blue/30 bg-accent-blue/5',
  'cli-tool': 'text-accent-warm border-accent-warm/30 bg-accent-warm/5',
  'library': 'text-accent-pink border-accent-pink/30 bg-accent-pink/5',
  'data-science': 'text-purple-400 border-purple-400/30 bg-purple-400/5',
  'devops': 'text-orange-400 border-orange-400/30 bg-orange-400/5',
  'api': 'text-cyan-400 border-cyan-400/30 bg-cyan-400/5',
  'game': 'text-yellow-400 border-yellow-400/30 bg-yellow-400/5',
  'other': 'text-white/50 border-white/10 bg-white/5',
}

// ─── Theme options ───────────────────────────────────────
const THEMES = {
  emerald: { name: 'Emerald', accent: '#6EE7B7', bg: '#0A0A0F' },
  sapphire: { name: 'Sapphire', accent: '#60A5FA', bg: '#080B14' },
  rose: { name: 'Rose', accent: '#F472B6', bg: '#110A0F' },
  amber: { name: 'Amber', accent: '#FCD34D', bg: '#0F0E08' },
  violet: { name: 'Violet', accent: '#A78BFA', bg: '#0C0B14' },
}

// ─── Project Card ────────────────────────────────────────
function ProjectCard({ repo, jobKeywords, index, editMode, onUpdate }) {
  const categoryStyle = CATEGORY_COLORS[repo.category] || CATEGORY_COLORS.other

  return (
    <div
      className={`card-base card-hover flex flex-col animate-on-scroll delay-${Math.min((index % 3) * 100 + 100, 400)}`}
      style={{ animationDelay: `${index * 80}ms` }}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className={`text-xs font-mono px-2 py-0.5 rounded-md border ${categoryStyle}`}>
              {repo.category?.replace('-', ' ')}
            </span>
            {repo.stars > 0 && (
              <span className="flex items-center gap-1 text-xs text-accent-warm/70 font-mono">
                <Star size={11} />
                {repo.stars.toLocaleString()}
              </span>
            )}
            {repo.forks > 0 && (
              <span className="flex items-center gap-1 text-xs text-white/30 font-mono">
                <GitFork size={11} />
                {repo.forks}
              </span>
            )}
          </div>
          <h3 className="font-display font-bold text-white text-lg leading-tight">
            {editMode ? (
              <EditableText value={repo.title || repo.name} onChange={v => onUpdate({ title: v })} className="text-white" />
            ) : (
              repo.title || repo.name
            )}
          </h3>
        </div>
        <div className="flex gap-2 ml-3 shrink-0">
          {repo.homepage && (
            <a href={repo.homepage} target="_blank" rel="noopener noreferrer"
              className="w-8 h-8 rounded-lg bg-surface-muted border border-surface-border flex items-center justify-center text-white/40 hover:text-accent hover:border-accent/40 transition-all">
              <Globe size={14} />
            </a>
          )}
          <a href={repo.htmlUrl} target="_blank" rel="noopener noreferrer"
            className="w-8 h-8 rounded-lg bg-surface-muted border border-surface-border flex items-center justify-center text-white/40 hover:text-accent hover:border-accent/40 transition-all">
            <ExternalLink size={14} />
          </a>
        </div>
      </div>

      {/* Summary */}
      <p className="text-white/60 text-sm leading-relaxed mb-3 flex-1">
        {editMode ? (
          <EditableText value={repo.summary} onChange={v => onUpdate({ summary: v })} multiline className="text-white/60 text-sm" />
        ) : (
          repo.summary
        )}
      </p>

      {/* Impact */}
      {repo.impact && (
        <p className="text-accent/60 text-xs font-mono border-l-2 border-accent/20 pl-3 mb-4 leading-relaxed italic">
          {repo.impact}
        </p>
      )}

      {/* Highlights */}
      {repo.highlights && repo.highlights.length > 0 && (
        <ul className="mb-4 space-y-1">
          {repo.highlights.slice(0, 2).map((h, i) => (
            <li key={i} className="text-xs text-white/40 flex items-start gap-2">
              <span className="text-accent/50 mt-0.5 shrink-0">▸</span>
              <span>{h}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Technologies */}
      <div className="flex flex-wrap gap-1.5 mt-auto pt-3 border-t border-surface-border">
        {(repo.technologies || repo.languages || []).slice(0, 6).map(tech => {
          const isMatch = jobKeywords?.some(kw => kw.toLowerCase() === tech.toLowerCase())
          return (
            <span key={tech}
              className={`skill-pill ${isMatch ? '!border-accent/50 !text-accent/90 !bg-accent/5' : ''}`}>
              {isMatch && <span className="mr-1 text-accent">✦</span>}
              {tech}
            </span>
          )
        })}
      </div>
    </div>
  )
}

// ─── Skills Section ──────────────────────────────────────
function SkillsSection({ skills }) {
  const categories = [
    { key: 'languages', label: 'Languages', color: 'text-accent' },
    { key: 'frameworks', label: 'Frameworks', color: 'text-accent-blue' },
    { key: 'tools', label: 'Tools & Platforms', color: 'text-accent-warm' },
    { key: 'databases', label: 'Databases', color: 'text-accent-pink' },
    { key: 'concepts', label: 'Concepts', color: 'text-purple-400' },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {categories
        .filter(cat => skills[cat.key]?.length > 0)
        .map((cat, i) => (
          <div key={cat.key} className={`card-base animate-on-scroll delay-${(i % 3) * 100 + 100}`}>
            <p className={`section-label ${cat.color} mb-3`}>{cat.label}</p>
            <div className="flex flex-wrap gap-2">
              {skills[cat.key].map(s => (
                <span key={s} className="skill-pill">{s}</span>
              ))}
            </div>
          </div>
        ))}
    </div>
  )
}

// ─── Main Portfolio Page ─────────────────────────────────
export default function PortfolioPage({ data, onBack }) {
  useScrollReveal()

  const [portfolio, setPortfolio] = useState(data)
  const [editMode, setEditMode] = useState(false)
  const [theme, setTheme] = useState('emerald')
  const [showThemes, setShowThemes] = useState(false)
  const [exporting, setExporting] = useState(false)

  const { profile, repos, jobKeywords, hasJobTargeting } = portfolio

  // Apply theme CSS variable
  useEffect(() => {
    const t = THEMES[theme]
    document.documentElement.style.setProperty('--accent', t.accent)
    document.body.style.background = t.bg
  }, [theme])

  // Update profile field
  const updateProfile = (updates) => {
    setPortfolio(p => ({ ...p, profile: { ...p.profile, ...updates } }))
  }

  // Update a repo
  const updateRepo = (index, updates) => {
    setPortfolio(p => ({
      ...p,
      repos: p.repos.map((r, i) => i === index ? { ...r, ...updates } : r)
    }))
  }

  // PDF export
  const handleExport = async () => {
    setExporting(true)
    try {
      const html2pdf = (await import('html2pdf.js')).default
      const el = document.getElementById('portfolio-content')
      await html2pdf().from(el).set({
        margin: 0,
        filename: `${profile.login}-portfolio.pdf`,
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      }).save()
    } catch (e) {
      alert('PDF export failed: ' + e.message)
    } finally {
      setExporting(false)
    }
  }

  const socialLinks = [
    profile.htmlUrl && { icon: Github, href: profile.htmlUrl, label: 'GitHub' },
    profile.blog && { icon: Globe, href: profile.blog.startsWith('http') ? profile.blog : 'https://' + profile.blog, label: 'Website' },
    profile.email && { icon: Mail, href: `mailto:${profile.email}`, label: profile.email },
    profile.twitterUsername && { icon: Twitter, href: `https://twitter.com/${profile.twitterUsername}`, label: `@${profile.twitterUsername}` },
  ].filter(Boolean)

  return (
    <div className="min-h-screen bg-ink noise-bg" id="portfolio-content">
      {/* Floating toolbar */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-surface-raised/80 backdrop-blur-xl border border-surface-border rounded-2xl px-4 py-2.5 shadow-2xl">
        <button onClick={onBack} className="flex items-center gap-1.5 text-white/50 hover:text-white text-sm font-display transition-colors">
          <ArrowLeft size={15} />
          <span className="hidden sm:inline">Back</span>
        </button>

        <div className="w-px h-5 bg-surface-border" />

        <button
          onClick={() => setEditMode(!editMode)}
          className={`flex items-center gap-1.5 text-sm font-display transition-colors ${editMode ? 'text-accent' : 'text-white/50 hover:text-white'}`}
        >
          <Edit2 size={15} />
          <span className="hidden sm:inline">{editMode ? 'Editing' : 'Edit'}</span>
        </button>

        <div className="relative">
          <button
            onClick={() => setShowThemes(!showThemes)}
            className="flex items-center gap-1.5 text-white/50 hover:text-white text-sm font-display transition-colors"
          >
            <Palette size={15} />
            <span className="hidden sm:inline">Theme</span>
          </button>
          {showThemes && (
            <div className="absolute top-full mt-2 right-0 bg-surface-raised border border-surface-border rounded-xl p-2 flex gap-2 shadow-2xl">
              {Object.entries(THEMES).map(([key, t]) => (
                <button
                  key={key}
                  onClick={() => { setTheme(key); setShowThemes(false) }}
                  title={t.name}
                  className={`w-6 h-6 rounded-full border-2 transition-all ${theme === key ? 'border-white scale-110' : 'border-transparent'}`}
                  style={{ background: t.accent }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="w-px h-5 bg-surface-border" />

        <button
          onClick={handleExport}
          disabled={exporting}
          className="flex items-center gap-1.5 text-white/50 hover:text-white text-sm font-display transition-colors disabled:opacity-40"
        >
          <Download size={15} />
          <span className="hidden sm:inline">{exporting ? 'Exporting…' : 'Export PDF'}</span>
        </button>
      </div>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-28 pb-24 px-6">
        {/* Glow orbs */}
        <div className="glow-orb w-[800px] h-[400px] bg-accent/8 -top-32 left-1/2 -translate-x-1/2" style={{ background: `var(--accent, #6EE7B7)`, opacity: 0.06 }} />

        <div className="max-w-4xl mx-auto">
          {/* Job targeting badge */}
          {hasJobTargeting && (
            <div className="flex justify-center mb-8 animate-on-scroll">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent-warm/10 border border-accent-warm/30 text-accent-warm/80 text-xs font-mono">
                ✦ Tailored for your target role
                {jobKeywords?.slice(0, 3).map(k => (
                  <span key={k} className="bg-accent-warm/10 px-2 py-0.5 rounded-md">{k}</span>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
            {/* Avatar */}
            <div className="shrink-0 animate-on-scroll">
              <div className="relative w-28 h-28 md:w-32 md:h-32">
                <div className="absolute inset-0 rounded-2xl" style={{ background: `var(--accent, #6EE7B7)`, opacity: 0.15, transform: 'rotate(6deg)' }} />
                <img
                  src={profile.avatar}
                  alt={profile.name}
                  className="relative w-full h-full rounded-2xl object-cover border-2 border-surface-border"
                />
              </div>
            </div>

            {/* Info */}
            <div className="flex-1 text-center md:text-left animate-on-scroll delay-100">
              <p className="section-label mb-2">
                {profile.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={11} />
                    {profile.location} ·{' '}
                  </span>
                )}
                {profile.company || 'Software Engineer'}
              </p>

              <h1 className="font-display text-5xl md:text-6xl font-extrabold text-white tracking-tight leading-none mb-3">
                {editMode ? (
                  <EditableText value={profile.name} onChange={v => updateProfile({ name: v })} className="text-white" />
                ) : profile.name}
              </h1>

              <p className="text-xl text-white/60 mb-6 font-light leading-relaxed" style={{ color: `var(--accent, #6EE7B7)`, opacity: 0.7 }}>
                {editMode ? (
                  <EditableText value={profile.tagline} onChange={v => updateProfile({ tagline: v })} className="" />
                ) : profile.tagline}
              </p>

              {/* Top skills */}
              {profile.topSkills?.length > 0 && (
                <div className="flex flex-wrap gap-2 justify-center md:justify-start mb-6">
                  {profile.topSkills.map(s => (
                    <span key={s} className="skill-pill" style={{ borderColor: 'var(--accent, #6EE7B7)', color: 'var(--accent, #6EE7B7)', opacity: 0.8 }}>
                      {s}
                    </span>
                  ))}
                </div>
              )}

              {/* Social links */}
              <div className="flex gap-3 justify-center md:justify-start">
                {socialLinks.map(({ icon: Icon, href, label }) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-white/40 hover:text-white transition-colors border border-surface-border hover:border-surface-raised px-3 py-2 rounded-lg">
                    <Icon size={14} />
                    <span className="hidden sm:inline">{label}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Bio */}
          {profile.bio && Array.isArray(profile.bio) && (
            <div className="mt-12 max-w-3xl animate-on-scroll delay-200">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-6 h-px" style={{ background: `var(--accent, #6EE7B7)`, opacity: 0.5 }} />
                <p className="section-label">About</p>
              </div>
              <div className="space-y-4">
                {profile.bio.map((para, i) => (
                  <p key={i} className="text-white/70 leading-relaxed text-lg font-light">
                    {editMode ? (
                      <EditableText value={para} onChange={v => {
                        const newBio = [...profile.bio]
                        newBio[i] = v
                        updateProfile({ bio: newBio })
                      }} multiline className="text-white/70" />
                    ) : para}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Projects Section */}
      <section className="px-6 py-16 max-w-6xl mx-auto">
        <div className="flex items-center gap-4 mb-10 animate-on-scroll">
          <div>
            <p className="section-label">Featured Work</p>
            <h2 className="section-title">Projects</h2>
          </div>
          <div className="flex-1 h-px bg-gradient-to-r from-surface-border to-transparent" />
          {hasJobTargeting && (
            <p className="text-xs font-mono text-accent-warm/50">✦ = matches job requirements</p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {repos.map((repo, i) => (
            <ProjectCard
              key={repo.name}
              repo={repo}
              index={i}
              jobKeywords={jobKeywords}
              editMode={editMode}
              onUpdate={(updates) => updateRepo(i, updates)}
            />
          ))}
        </div>
      </section>

      {/* Skills Section */}
      {profile.skills && Object.values(profile.skills).some(arr => arr?.length > 0) && (
        <section className="px-6 py-16 border-t border-surface-border/30">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center gap-4 mb-10 animate-on-scroll">
              <div>
                <p className="section-label">Capabilities</p>
                <h2 className="section-title">Skills & Technologies</h2>
              </div>
              <div className="flex-1 h-px bg-gradient-to-r from-surface-border to-transparent" />
            </div>
            <SkillsSection skills={profile.skills} />
          </div>
        </section>
      )}

      {/* Contact Section */}
      <section className="px-6 py-20 border-t border-surface-border/30">
        <div className="max-w-2xl mx-auto text-center animate-on-scroll">
          <p className="section-label mb-3">Get In Touch</p>
          <h2 className="section-title mb-4">Let's Work Together</h2>
          <p className="text-white/50 mb-8 leading-relaxed">
            I'm always open to interesting projects and opportunities. Feel free to reach out.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            {profile.email && (
              <a href={`mailto:${profile.email}`} className="btn-primary flex items-center gap-2">
                <Mail size={16} />
                Send Email
              </a>
            )}
            <a href={profile.htmlUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost flex items-center gap-2">
              <Github size={16} />
              View GitHub
            </a>
            {profile.blog && (
              <a href={profile.blog.startsWith('http') ? profile.blog : 'https://' + profile.blog} target="_blank" rel="noopener noreferrer" className="btn-ghost flex items-center gap-2">
                <Globe size={16} />
                Website
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-surface-border/30 px-6 py-6 text-center">
        <p className="text-white/20 text-xs font-mono">
          Generated by PortfolioGen · {new Date().getFullYear()}
        </p>
      </footer>
    </div>
  )
}
