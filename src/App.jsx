import { useEffect, useMemo, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Clipboard,
  Download,
  Layers3,
  LoaderCircle,
  LockKeyhole,
  RotateCcw,
  Sparkles,
  Target,
  TriangleAlert,
  Webhook,
  X,
} from 'lucide-react'

const emptyForm = {
  title: '',
  problem_statement: '',
  domain: 'Artificial Intelligence',
  duration_weeks: 8,
  experience_level: 'Intermediate',
  team_size: 1,
  technologies: '',
  constraints: '',
}

const exampleForm = {
  title: 'Smart Campus Energy Optimiser',
  problem_statement:
    'Campus buildings waste energy because lighting and cooling are scheduled without considering occupancy or weather.',
  domain: 'Sustainability',
  duration_weeks: 8,
  experience_level: 'Intermediate',
  team_size: 1,
  technologies: 'React, Python, FastAPI, Gemini API',
  constraints: 'Use free-tier services, keep the demo privacy-safe, and deliver a working prototype.',
}

function App() {
  const [form, setForm] = useState(emptyForm)
  const [plan, setPlan] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [apiOnline, setApiOnline] = useState(null)

  useEffect(() => {
    fetch('/api/health')
      .then((response) => {
        if (!response.ok) throw new Error(`Health check failed with ${response.status}`)
        return response.json()
      })
      .then((data) => setApiOnline(Boolean(data?.status === 'ok')))
      .catch(() => setApiOnline(false))
  }, [])

  const canSubmit = useMemo(
    () => {
      const duration = Number(form.duration_weeks)
      const teamSize = Number(form.team_size)
      return (
        form.title.trim().length >= 4 &&
        form.title.trim().length <= 120 &&
        form.problem_statement.trim().length >= 20 &&
        form.problem_statement.trim().length <= 500 &&
        Number.isInteger(duration) &&
        duration >= 2 &&
        duration <= 52 &&
        Number.isInteger(teamSize) &&
        teamSize >= 1 &&
        teamSize <= 20
      )
    },
    [form.title, form.problem_statement, form.duration_weeks, form.team_size],
  )

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function generatePlan(event) {
    event.preventDefault()
    if (!canSubmit) return
    setLoading(true)
    setError('')
    setPlan(null)
    try {
      const response = await fetch('/api/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, duration_weeks: Number(form.duration_weeks), team_size: Number(form.team_size) }),
      })
      let data
      try {
        data = await response.json()
      } catch {
        throw new Error(`The planner returned an invalid response (${response.status}).`)
      }
      if (!response.ok) {
        const detail = Array.isArray(data?.detail)
          ? data.detail.map((item) => item.msg).filter(Boolean).join(', ')
          : data?.detail
        throw new Error(detail || 'The planner could not create a plan.')
      }
      setPlan(data)
    } catch (requestError) {
      setError(requestError.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function copyPlan() {
    if (!plan) return
    try {
      const text = JSON.stringify(plan, null, 2)
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
      } else {
        const textarea = document.createElement('textarea')
        textarea.value = text
        textarea.setAttribute('readonly', '')
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        const copiedToClipboard = document.execCommand('copy')
        textarea.remove()
        if (!copiedToClipboard) throw new Error('Clipboard access is unavailable.')
      }
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setError('Could not copy the plan. Please use Download instead.')
    }
  }

  function downloadPlan() {
    if (!plan) return
    const blob = new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${plan.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'project-plan'}.json`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="PlanForge home">
          <span className="brand-mark"><Layers3 size={18} strokeWidth={2.3} /></span>
          <span>PlanForge</span>
        </a>
        <div className="topbar-right">
          <span className="api-pill"><span className={`status-dot ${apiOnline === false ? 'offline' : ''}`} /> {apiOnline === null ? 'Checking API' : apiOnline ? 'Planner API ready' : 'API offline'}</span>
          <a className="docs-link" href="/api/docs" target="_blank" rel="noreferrer">API docs <ArrowUpRight size={14} /></a>
        </div>
      </header>

      <section className="hero" id="top">
        <div className="eyebrow"><Sparkles size={14} /> AI-assisted project planning</div>
        <h1>Turn a rough idea into<br /><em>a buildable plan.</em></h1>
        <p className="hero-copy">Give your engineering idea a clear direction. PlanForge maps the problem, stack, milestones, APIs and risks into a review-ready project blueprint.</p>
        <div className="hero-stats">
          <span><strong>01</strong> idea in</span>
          <span className="stat-line" />
          <span><strong>05</strong> planning layers</span>
          <span className="stat-line" />
          <span><strong>∞</strong> ways to iterate</span>
        </div>
      </section>

      <section className="workspace-grid">
        <form className="planner-card" onSubmit={generatePlan}>
          <div className="card-heading">
            <div><span className="section-kicker">01 / PROJECT BRIEF</span><h2>Start with the idea</h2></div>
            <button type="button" className="text-button" onClick={() => setForm(exampleForm)}><RotateCcw size={14} /> Use example</button>
          </div>

          <label className="field full-width">
            <span>Project title <b>*</b></span>
            <input required minLength="4" maxLength="120" value={form.title} onChange={(event) => updateField('title', event.target.value)} placeholder="e.g. Smart Campus Energy Optimiser" />
          </label>

          <label className="field full-width">
            <span>What problem are you solving? <b>*</b></span>
            <textarea required minLength="20" maxLength="500" value={form.problem_statement} onChange={(event) => updateField('problem_statement', event.target.value)} placeholder="Describe the user, the pain point and why it matters..." rows="4" />
            <small>{form.problem_statement.length}/500 characters</small>
          </label>

          <div className="form-row">
            <label className="field"><span>Domain</span><select value={form.domain} onChange={(event) => updateField('domain', event.target.value)}><option>Artificial Intelligence</option><option>Education</option><option>Healthcare</option><option>Sustainability</option><option>FinTech</option><option>Social Impact</option><option>Productivity</option><option>Other</option></select></label>
            <label className="field"><span>Experience level</span><select value={form.experience_level} onChange={(event) => updateField('experience_level', event.target.value)}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>
          </div>

          <div className="form-row three-columns">
            <label className="field"><span>Timeline <b>*</b></span><div className="input-with-suffix"><input required type="number" min="2" max="52" step="1" value={form.duration_weeks} onChange={(event) => updateField('duration_weeks', event.target.value)} /><i>weeks</i></div></label>
            <label className="field"><span>Team size</span><div className="input-with-suffix"><input required type="number" min="1" max="20" step="1" value={form.team_size} onChange={(event) => updateField('team_size', event.target.value)} /><i>people</i></div></label>
            <label className="field"><span>Preferred tools</span><input maxLength="240" value={form.technologies} onChange={(event) => updateField('technologies', event.target.value)} placeholder="Optional" /></label>
          </div>

          <label className="field full-width"><span>Constraints or must-haves</span><input maxLength="500" value={form.constraints} onChange={(event) => updateField('constraints', event.target.value)} placeholder="e.g. free tier, privacy, deployment requirements" /></label>

          {error && <div className="error-box"><TriangleAlert size={16} /> {error}</div>}
          <div className="submit-row">
            <span className="required-note"><b>*</b> Required fields</span>
            <button className="primary-button" type="submit" disabled={!canSubmit || loading}>{loading ? <><LoaderCircle className="spin" size={17} /> Building plan...</> : <>Build my plan <ChevronRight size={17} /></>}</button>
          </div>
        </form>

        <aside className="side-note">
          <div className="note-icon"><Target size={19} /></div>
          <span className="section-kicker">WHAT YOU GET</span>
          <h3>A useful first draft, not a generic checklist.</h3>
          <p>PlanForge turns your context into decisions you can discuss with a guide, teammate or reviewer.</p>
          <div className="feature-list">
            <div><span className="feature-number">01</span><span>Focused project brief</span></div>
            <div><span className="feature-number">02</span><span>Milestones with outcomes</span></div>
            <div><span className="feature-number">03</span><span>API and demo thinking</span></div>
            <div><span className="feature-number">04</span><span>Risks and safety guardrails</span></div>
          </div>
          <div className="privacy-note"><LockKeyhole size={15} /> Sent through the server-side planner; do not include sensitive personal data.</div>
        </aside>
      </section>

      {plan && <PlanView plan={plan} copyPlan={copyPlan} downloadPlan={downloadPlan} copied={copied} />}

      <footer id="api" className="footer">
        <div><span className="brand-mark small"><Layers3 size={15} /></span><span>PlanForge</span><span className="footer-muted">Engineering Project Idea and Implementation Planner</span></div>
        <div className="footer-api"><Webhook size={14} /> Gemini-powered <span>·</span> API-ready</div>
      </footer>
    </main>
  )
}

function PlanView({ plan, copyPlan, downloadPlan, copied }) {
  return (
    <section className="results-section">
      <div className="results-heading"><div><span className="section-kicker">02 / YOUR BLUEPRINT</span><h2>{plan.title}</h2><p>{plan.one_liner}</p></div><div className="result-actions"><button className="secondary-button" onClick={copyPlan}>{copied ? <Check size={15} /> : <Clipboard size={15} />} {copied ? 'Copied' : 'Copy JSON'}</button><button className="secondary-button" onClick={downloadPlan}><Download size={15} /> Download</button></div></div>
      {plan.source === 'fallback' && <div className="fallback-note"><Sparkles size={15} /> Showing a local starter plan. Add your Gemini key to unlock richer generated plans.</div>}
      <div className="summary-grid">
        <div className="summary-card large"><span className="section-kicker">THE OPPORTUNITY</span><p>{plan.summary}</p><div className="tag-row">{plan.recommended_stack.map((item) => <span key={item} className="tag">{item}</span>)}</div></div>
        <div className="summary-card"><span className="section-kicker">SUCCESS LOOKS LIKE</span><ul>{plan.evaluation_metrics.map((item) => <li key={item}><Check size={14} />{item}</li>)}</ul></div>
      </div>
      <div className="blueprint-grid">
        <div className="blueprint-panel"><div className="panel-title"><span className="section-kicker">OBJECTIVES</span><span className="panel-count">{String(plan.objectives.length).padStart(2, '0')}</span></div><ul className="objective-list">{plan.objectives.map((item) => <li key={item}><span><Check size={14} /></span>{item}</li>)}</ul></div>
        <div className="blueprint-panel phases-panel"><div className="panel-title"><span className="section-kicker">DELIVERY PATH</span><span className="panel-count">{String(plan.phases.length).padStart(2, '0')} phases</span></div>{plan.phases.map((phase, index) => <div className="phase" key={phase.name}><div className="phase-index">{String(index + 1).padStart(2, '0')}</div><div><div className="phase-name">{phase.name}<span>{phase.duration}</span></div><p>{phase.outcome}</p><div className="task-row">{phase.tasks.map((task) => <span key={task}>{task}</span>)}</div></div></div>)}</div>
      </div>
      <div className="lower-grid">
        <div className="blueprint-panel"><div className="panel-title"><span className="section-kicker">API SURFACE</span><span className="panel-count"><Webhook size={14} /> {plan.api_contract.length} endpoints</span></div>{plan.api_contract.map((endpoint) => <div className="endpoint" key={`${endpoint.method}-${endpoint.path}`}><span className={`method ${endpoint.method.toLowerCase()}`}>{endpoint.method}</span><code>{endpoint.path}</code><span>{endpoint.purpose}</span></div>)}</div>
        <div className="blueprint-panel risk-panel"><div className="panel-title"><span className="section-kicker">WATCH OUT FOR</span><TriangleAlert size={15} /></div>{plan.risks.map((risk) => <div className="risk" key={risk.risk}><strong>{risk.risk}</strong><span>{risk.mitigation}</span></div>)}</div>
      </div>
      <div className="safety-strip"><LockKeyhole size={17} /><div><strong>Safety layer included</strong><span>{plan.safety_notes.join(' · ')}</span></div></div>
    </section>
  )
}

export default App
