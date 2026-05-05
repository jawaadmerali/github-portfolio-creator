import { useState, useRef } from 'react'
import { Github, Sparkles, Briefcase, ChevronDown, ChevronUp, Loader2, AlertCircle, Zap, Code2, FileText, Upload, X } from 'lucide-react'

const EXAMPLE_PROFILES = [
  'https://github.com/torvalds',
  'https://github.com/gaearon',
  'https://github.com/sindresorhus',
]

export default function GeneratorPage({ onGenerated }) {
  const [githubUrl, setGithubUrl] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [showJobField, setShowJobField] = useState(false)
  const [showResumeField, setShowResumeField] = useState(false)
  const [resumeFile, setResumeFile] = useState(null)
  const [status, setStatus] = useState('idle') // idle | loading | error
  const [progress, setProgress] = useState([])
  const [error, setError] = useState('')
  const abortRef = useRef(null)

  async function handleGenerate() {
    if (!githubUrl.trim()) return
    setStatus('loading')
    setProgress([])
    setError('')

    try {
      const formData = new FormData()
      formData.append('githubUrl', githubUrl.trim())
      formData.append('jobDescription', jobDescription)
      if (resumeFile) formData.append('resume', resumeFile)

      const response = await fetch('/api/generate', {
        method: 'POST',
        body: formData,
      })

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop()

        for (const line of lines) {
          if (!line.trim()) continue
          try {
            const { event, data } = JSON.parse(line)

            if (event === 'progress') {
              setProgress(prev => [...prev, data.message])
            } else if (event === 'result') {
              setStatus('done')
              onGenerated(data)
              return
            } else if (event === 'error') {
              throw new Error(data.message)
            }
          } catch (parseErr) {
            // skip malformed lines
          }
        }
      }
    } catch (err) {
      setStatus('error')
      setError(err.message || 'Something went wrong. Check your API keys and try again.')
    }
  }

  const isLoading = status === 'loading'

  return (
    <div className="min-h-screen bg-ink flex flex-col noise-bg">
      {/* Background orbs */}
      <div className="glow-orb w-[600px] h-[600px] bg-accent/5 -top-48 -left-48" />
      <div className="glow-orb w-[400px] h-[400px] bg-accent-blue/5 -top-24 right-0" />
      <div className="glow-orb w-[500px] h-[500px] bg-accent-pink/3 top-1/2 -right-64" />

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-5 border-b border-surface-border/50">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
            <Code2 size={16} className="text-ink" strokeWidth={2.5} />
          </div>
          <span className="font-display font-bold text-white text-lg tracking-tight">PortfolioGen</span>
        </div>
        <div className="hidden md:flex items-center gap-1 text-sm text-white/40 font-mono">
          <Zap size={12} className="text-accent" />
          <span>Powered by Claude AI</span>
        </div>
      </nav>

      {/* Hero */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-16">
        <div className="w-full max-w-2xl">

          {/* Badge */}
          <div className="flex justify-center mb-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-raised border border-surface-border text-sm text-white/60">
              <Sparkles size={14} className="text-accent" />
              <span className="font-mono text-xs">AI-Powered Portfolio Generator</span>
            </div>
          </div>

          {/* Headline */}
          <h1 className="font-display text-5xl md:text-6xl font-extrabold text-center leading-[1.05] tracking-tight mb-5">
            Your GitHub,{' '}
            <span className="gradient-text">Beautifully</span>
            <br />Presented.
          </h1>

          <p className="text-center text-white/50 text-lg mb-12 font-light leading-relaxed max-w-xl mx-auto">
            Paste your GitHub profile URL. We analyze your repos, extract what makes you impressive, and generate a stunning portfolio—ready to share with any recruiter.
          </p>

          {/* Input card */}
          <div className="card-base noise-bg">
            {/* GitHub URL input */}
            <div className="mb-4">
              <label className="section-label block mb-2">GitHub Profile URL</label>
              <div className="relative">
                <Github size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                <input
                  type="text"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !isLoading && handleGenerate()}
                  placeholder="https://github.com/yourusername"
                  className="w-full bg-ink border border-surface-border rounded-xl pl-11 pr-4 py-3.5
                             text-white placeholder-white/20 font-mono text-sm
                             focus:outline-none focus:border-accent/50 focus:ring-1 focus:ring-accent/20
                             transition-all duration-200"
                  disabled={isLoading}
                />
              </div>
              <div className="flex gap-2 mt-2 flex-wrap">
                {EXAMPLE_PROFILES.map(url => (
                  <button
                    key={url}
                    onClick={() => setGithubUrl(url)}
                    className="text-xs font-mono text-white/30 hover:text-accent/70 transition-colors"
                  >
                    {url.replace('https://github.com/', '@')}
                  </button>
                ))}
              </div>
            </div>

            {/* Job description toggle */}
            <div className="mb-6">
              <button
                onClick={() => setShowJobField(!showJobField)}
                className="flex items-center gap-2 text-sm text-white/40 hover:text-white/70 transition-colors"
              >
                <Briefcase size={14} />
                <span>Add job description for targeted portfolio</span>
                {showJobField ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>

              {showJobField && (
                <div className="mt-3">
                  <textarea
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste the job description here. The AI will re-rank your projects and rewrite summaries to match the role's requirements..."
                    rows={5}
                    className="w-full bg-ink border border-surface-border rounded-xl px-4 py-3
                               text-white placeholder-white/20 text-sm
                               focus:outline-none focus:border-accent-warm/50 focus:ring-1 focus:ring-accent-warm/20
                               transition-all duration-200 resize-none"
                    disabled={isLoading}
                  />
                  {jobDescription && (
                    <p className="text-xs text-accent-warm/60 mt-1.5 font-mono">
                      ✦ Job targeting enabled — projects will be re-ranked and rewritten for this role
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Resume upload toggle */}
            <div className="mb-6">
              <button
                onClick={() => setShowResumeField(!showResumeField)}
                className="flex items-center gap-2 text-sm text-white/40 hover:text-white/70 transition-colors"
              >
                <FileText size={14} />
                <span>Upload resume for deeper personalization</span>
                {showResumeField ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>

              {showResumeField && (
                <div className="mt-3 rounded-xl border border-surface-border bg-ink/70 p-4">
                  {!resumeFile ? (
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-surface-border px-4 py-3 text-sm text-white/55 hover:border-accent/50 hover:text-white/80 transition-colors">
                      <Upload size={14} />
                      <span>Choose resume (PDF, DOCX, or TXT, max 5MB)</span>
                      <input
                        type="file"
                        accept=".pdf,.docx,.txt,.md"
                        className="hidden"
                        disabled={isLoading}
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file) setResumeFile(file)
                        }}
                      />
                    </label>
                  ) : (
                    <div className="flex items-center justify-between rounded-lg border border-accent/30 bg-accent/5 px-3 py-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText size={14} className="text-accent shrink-0" />
                        <p className="text-xs font-mono text-white/75 truncate">{resumeFile.name}</p>
                      </div>
                      <button
                        onClick={() => setResumeFile(null)}
                        disabled={isLoading}
                        className="text-white/40 hover:text-white/70 transition-colors"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                  <p className="text-[11px] text-white/35 mt-2 font-mono">
                    We combine GitHub + job description + resume context to generate stronger summaries and skills.
                  </p>
                </div>
              )}
            </div>

            {/* Generate button */}
            <button
              onClick={handleGenerate}
              disabled={isLoading || !githubUrl.trim()}
              className="btn-primary w-full flex items-center justify-center gap-2.5 text-base"
            >
              {isLoading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  <span>Generate Portfolio</span>
                </>
              )}
            </button>
          </div>

          {/* Progress log */}
          {progress.length > 0 && (
            <div className="mt-4 bg-surface-raised border border-surface-border rounded-xl p-4">
              {progress.map((msg, i) => (
                <div key={i} className="flex items-center gap-2.5 text-sm py-1">
                  {i === progress.length - 1 && isLoading ? (
                    <Loader2 size={13} className="text-accent animate-spin shrink-0" />
                  ) : (
                    <div className="w-3.5 h-3.5 rounded-full bg-accent/20 border border-accent/40 shrink-0 flex items-center justify-center">
                      <div className="w-1 h-1 rounded-full bg-accent" />
                    </div>
                  )}
                  <span className="text-white/60 font-mono text-xs">{msg}</span>
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {status === 'error' && (
            <div className="mt-4 flex items-start gap-3 bg-red-500/10 border border-red-500/30 rounded-xl p-4">
              <AlertCircle size={18} className="text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-red-300 text-sm font-medium">Generation failed</p>
                <p className="text-red-400/70 text-xs mt-1 font-mono">{error}</p>
              </div>
            </div>
          )}

          {/* Feature pills */}
          <div className="flex flex-wrap gap-2 justify-center mt-10">
            {['Smart repo filtering', 'AI-written bios', 'Resume-aware tailoring', 'Job targeting', 'PDF export', 'Editable output'].map(f => (
              <span key={f} className="skill-pill text-xs">{f}</span>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 text-center py-6 border-t border-surface-border/30 text-white/20 text-xs font-mono">
        Built with Claude AI + GitHub API
      </footer>
    </div>
  )
}
