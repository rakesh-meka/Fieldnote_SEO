import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api, DEFAULT_BRIEF, editable, markdownExport, statusLabel, wordCount, type Brief, type Draft, type DraftSummary } from './blog'
import SeoAdvisor from './SeoAdvisor'
import Markdown from './Markdown'
import './editorial.css'

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, string> = { plus: 'M12 5v14M5 12h14', pen: 'm15 4 5 5M4 20l5-1L20 8a2 2 0 0 0-5-5L4 15v5Z', folder: 'M3 7V5h7l2 3h9v12H3V7Z', sparkle: 'm12 3 2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3L12 3Z', check: 'm5 12 4 4L19 6', download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5', copy: 'M9 9h11v12H9V9ZM15 9V3H3v12h6', book: 'M12 6c-3-3-7-3-10-1v15c3-2 7-2 10 1 3-3 7-3 10-1V5c-3-2-7-2-10 1Zm0 0v15', search: 'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z', close: 'm6 6 12 12M6 18 18 6', menu: 'M4 6h16M4 12h16M4 18h16', save: 'M4 3h13l4 4v14H3V3h1Zm3 0v7h9V3M7 21v-7h10v7', info: 'M12 11v6M12 7h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z' }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name] || paths.pen} /></svg>
}

function BriefFields({ brief, onChange }: { brief: Brief; onChange: (brief: Brief) => void }) {
  const set = (key: keyof Brief, value: string | number) => onChange({ ...brief, [key]: value })
  return <div className="brief-fields">
    <label>What are you writing about?<textarea required minLength={3} maxLength={300} rows={3} placeholder="e.g. How solar energy can make a home more sustainable" value={brief.topic} onChange={e => set('topic', e.target.value)} /></label>
    <div className="field-pair"><label>Target keyword<input required minLength={2} maxLength={120} placeholder="e.g. solar energy for homes" value={brief.keyword} onChange={e => set('keyword', e.target.value)} /></label><label>Who is it for?<input required minLength={2} maxLength={200} value={brief.audience} onChange={e => set('audience', e.target.value)} /></label></div>
    <div className="field-pair"><label>Business or brand<input maxLength={120} placeholder="Optional" value={brief.business_name || ''} onChange={e => set('business_name', e.target.value)} /></label><label>Industry or service<input maxLength={160} placeholder="e.g. Online AI training" value={brief.business_type || ''} onChange={e => set('business_type', e.target.value)} /></label></div>
    <div className="field-pair"><label>Target city or area<input maxLength={160} placeholder="Optional, e.g. Hyderabad" value={brief.target_location || ''} onChange={e => set('target_location', e.target.value)} /></label><label>Reader’s next step<input maxLength={160} placeholder="e.g. Enroll in a course" value={brief.conversion_goal || 'Inform readers'} onChange={e => set('conversion_goal', e.target.value)} /></label></div>
    <div className="field-pair"><label>Tone of voice<select value={brief.tone} onChange={e => set('tone', e.target.value)}>{['Informative', 'Friendly', 'Professional', 'Conversational', 'Persuasive'].map(s => <option key={s}>{s}</option>)}</select></label><label>Writing style<select value={brief.style} onChange={e => set('style', e.target.value)}>{['Clear and explanatory', 'Step-by-step guide', 'Listicle', 'Storytelling'].map(s => <option key={s}>{s}</option>)}</select></label></div>
    <div className="field-pair"><label>Target length<select value={brief.target_words} onChange={e => set('target_words', Number(e.target.value))}>{[300, 500, 1000, 1500, 2000, 2500].map(n => <option key={n} value={n}>{n.toLocaleString()} words</option>)}</select></label><div className="language-note"><span>Language</span><strong>English <span aria-hidden="true">·</span> EN</strong></div></div>
  </div>
}

export default function BlogApp() {
  const [brief, setBrief] = useState<Brief>({ ...DEFAULT_BRIEF })
  const [draft, setDraft] = useState<Draft | null>(null)
  const [snapshot, setSnapshot] = useState('')
  const [drafts, setDrafts] = useState<DraftSummary[]>([])
  const [screen, setScreen] = useState<'write' | 'library' | 'advisor'>('advisor')
  const [tab, setTab] = useState<'outline' | 'article' | 'seo'>('outline')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [service, setService] = useState<'checking' | 'ready' | 'offline' | 'unconfigured'>('checking')
  const formRef = useRef<HTMLFormElement>(null)
  const dirty = draft ? JSON.stringify(editable(draft)) !== snapshot : JSON.stringify(brief) !== JSON.stringify(DEFAULT_BRIEF)

  async function refresh() { setDrafts(await api<DraftSummary[]>('/api/blogs')) }
  useEffect(() => {
    void refresh().catch(e => setError(e.message))
    void api<{ generation_configured: boolean }>('/api/status').then(s => setService(s.generation_configured ? 'ready' : 'unconfigured')).catch(() => setService('offline'))
  }, [])
  useEffect(() => {
    const leave = (event: BeforeUnloadEvent) => { if (dirty || busy) { event.preventDefault(); event.returnValue = '' } }
    window.addEventListener('beforeunload', leave)
    return () => window.removeEventListener('beforeunload', leave)
  }, [dirty, busy])
  useEffect(() => { if (notice) { const timer = window.setTimeout(() => setNotice(''), 6000); return () => clearTimeout(timer) } }, [notice])

  function accept(value: Draft) { const normalized = { ...value, brief: { ...DEFAULT_BRIEF, ...value.brief } }; setDraft(normalized); setSnapshot(JSON.stringify(editable(normalized))); setBrief(normalized.brief) }
  function leaveAllowed() { return !busy && (!dirty || window.confirm('You have unsaved changes. Leave without saving them?')) }
  function newArticle() { if (!leaveAllowed()) return; setDraft(null); setBrief({ ...DEFAULT_BRIEF }); setSnapshot(''); setScreen('write'); setTab('outline'); setError(''); setMobileNav(false) }
  async function library() { if (!leaveAllowed()) return; if (draft) accept({ ...draft, ...JSON.parse(snapshot) }); else setBrief({ ...DEFAULT_BRIEF }); setScreen('library'); setMobileNav(false); setError(''); try { await refresh() } catch (e) { setError((e as Error).message) } }
  async function openDraft(id: string) {
    if (!leaveAllowed()) return
    setBusy('Opening draft'); setError('')
    try { const d = await api<Draft>(`/api/blogs/${id}`); accept(d); setScreen('write'); setTab(d.article ? 'article' : 'outline'); setMobileNav(false) } catch (e) { setError((e as Error).message) } finally { setBusy('') }
  }
  async function outline(event: FormEvent) {
    event.preventDefault(); if (busy) return
    setBusy('Creating your outline'); setError('')
    try { const result = await api<Draft>('/api/blogs/outline', 'POST', brief); accept(result); setTab('outline'); setNotice('Outline saved. Make it your own before writing the article.'); await refresh() } catch (e) { setError((e as Error).message) } finally { setBusy('') }
  }
  async function saveDraft() {
    if (!draft || !formRef.current?.reportValidity()) return null
    const saved = await api<Draft>(`/api/blogs/${draft.id}`, 'PUT', editable(draft))
    accept(saved); return saved
  }
  async function save() {
    if (busy) return
    setBusy('Saving draft'); setError('')
    try { if (await saveDraft()) { setNotice('All changes saved.'); await refresh() } } catch (e) { setError((e as Error).message) } finally { setBusy('') }
  }
  async function generate(metadataOnly = false) {
    if (!draft || busy || !formRef.current?.reportValidity()) return
    if (draft.article && !metadataOnly && !window.confirm('Generate a new article? This will replace the article and metadata in this draft.')) return
    setBusy(metadataOnly ? 'Creating SEO metadata' : 'Writing your article and metadata'); setError('')
    let submitted = false
    try {
      const saved = await saveDraft()
      if (!saved) return
      submitted = true
      const result = await api<Draft>(`/api/blogs/${saved.id}/generate`, 'POST', { brief: saved.brief, title: saved.title, outline: saved.outline, metadata_only: metadataOnly })
      accept(result); setTab(metadataOnly ? 'seo' : 'article'); setNotice('Your article is saved and ready for review.'); await refresh()
    } catch (e) {
      setError((e as Error).message)
      if (submitted) {
        try { const saved = await api<Draft>(`/api/blogs/${draft.id}`); accept(saved); if (saved.article) setTab('article'); await refresh() } catch { /* Keep the user's content if recovery cannot reach the server. */ }
      }
    } finally { setBusy('') }
  }
  function change(key: 'title' | 'outline' | 'article' | 'seo_title' | 'meta_description', value: string) { setDraft(d => d ? { ...d, [key]: value } : d) }
  async function copy() { if (!draft) return; try { await navigator.clipboard.writeText(markdownExport(draft)); setNotice('Copied to clipboard.'); } catch { setError('Clipboard access was denied. Use Export instead.') } }
  function download() { if (!draft) return; const url = URL.createObjectURL(new Blob([markdownExport(draft)], { type: 'text/markdown;charset=utf-8' })); const link = document.createElement('a'); link.href = url; link.download = `${draft.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 80) || 'article'}.md`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); setNotice('Markdown exported with your current edits.') }
  const filtered = drafts.filter(d => `${d.title} ${d.brief.keyword}`.toLowerCase().includes(search.toLowerCase()))
  const count = wordCount(draft?.article || '')

  // Display-only values for the editorial checks panel
  const kwInArticle = draft ? draft.article.toLowerCase().includes(draft.brief.keyword.toLowerCase()) : false
  const kwInTitle = draft ? draft.title.toLowerCase().includes(draft.brief.keyword.toLowerCase()) : false
  const goalPct = draft ? Math.min(100, Math.round((count / Math.max(1, draft.brief.target_words)) * 100)) : 0

  return <div className="editorial-app">
    {mobileNav && <button className="nav-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
    <aside className={`navigation ${mobileNav ? 'navigation-open' : ''}`}>
      <a className="brand" href="#" onClick={e => { e.preventDefault(); newArticle() }} aria-label="Fieldnote home">
        <span className="brand-symbol" aria-hidden="true">
          <svg width="25" height="25" viewBox="0 0 24 24" fill="none">
            <path d="M12 20V11" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            <path d="M12 14c-4.5 0-7-2.5-7-7 4.5 0 7 2.5 7 7Z" fill="#f5f1e6" />
            <path d="M12 17c0-4.5 2.5-7 7-7 0 4.5-2.5 7-7 7Z" fill="#e0a93b" />
            <path d="M12 20h5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </span>
        <span className="brand-wordmark">fieldnote<span className="brand-sub">SEO & EDITORIAL STUDIO</span></span>
      </a>
      <button className="primary new-article" onClick={newArticle} disabled={!!busy}><Icon name="plus" size={18} /> New article</button>
      <p className="nav-label">WORKSPACE</p>
      <button className={`nav-item ${screen === 'write' ? 'active' : ''}`} onClick={() => { if (leaveAllowed()) { setScreen('write'); setMobileNav(false) } }}><Icon name="pen" /> Writing studio</button>
      <button className={`nav-item ${screen === 'advisor' ? 'active' : ''}`} onClick={() => { if (leaveAllowed()) { setScreen('advisor'); setMobileNav(false); setError('') } }} disabled={!!busy}><Icon name="search" /> SEO advisor</button>
      <button className={`nav-item ${screen === 'library' ? 'active' : ''}`} onClick={() => void library()} disabled={!!busy}><Icon name="folder" /> Saved drafts <span className="count-badge">{drafts.length}</span></button>
      <div className="recent"><p className="nav-label">RECENT DRAFTS</p>{drafts.length ? drafts.slice(0, 5).map(d => <button key={d.id} className={`recent-item ${draft?.id === d.id ? 'selected' : ''}`} onClick={() => void openDraft(d.id)} disabled={!!busy}><Icon name="book" size={15} /><span>{d.title}</span></button>) : <p className="recent-empty">Your next good idea<br />starts here.</p>}</div>
      <div className="sidebar-note"><span className="tiny-star">✳</span><strong>A little clarity<br />goes a long way.</strong><p>Bring what you know.<br />Leave with a good next step.</p></div>
      <div className="workspace-footer"><span className="workspace-avatar">F</span><div><strong>Your workspace</strong><small>Saved on this computer</small></div></div>
    </aside>
    <main className="studio">
      <header className="studio-topbar"><div className="breadcrumb"><button className="icon-button mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Icon name="menu" /></button><span>Fieldnote</span><span className="breadcrumb-divider">/</span><strong>{screen === 'library' ? 'Saved drafts' : screen === 'advisor' ? 'SEO advisor' : 'Writing studio'}</strong></div><span className={`service-status ${service}`}><span />{service === 'ready' ? 'Ready when you are' : service === 'checking' ? 'Checking in…' : service === 'unconfigured' ? 'Needs an API key' : 'A little quiet right now'}</span></header>
      <div className="studio-content">
        {screen !== 'advisor' && <div className="page-heading"><div><p className="eyebrow">{screen === 'library' ? 'YOUR COLLECTION' : 'FROM FIRST THOUGHT TO FINAL DRAFT'}</p><h1>{screen === 'library' ? 'A home for your ideas.' : draft ? 'Make every word count.' : 'Good content starts with an idea.'}</h1><p>{screen === 'library' ? 'Pick up where you left off. Every story, in one place.' : draft ? 'Shape your draft, refine the details, and make it yours.' : 'Turn a topic into a thoughtful, search-ready article. In your voice.'}</p></div>{screen === 'library' && <button className="secondary" onClick={newArticle}><Icon name="plus" size={17} /> New article</button>}</div>}
        {error && <div className="error-message" role="alert"><Icon name="info" /><span>{error}</span><button className="icon-button" aria-label="Dismiss error" onClick={() => setError('')}><Icon name="close" size={16} /></button></div>}
        {notice && <div className="success-message" role="status"><Icon name="check" size={17} />{notice}</div>}
        {busy && <div className="progress-message" role="status"><span className="spinner" />{busy}… <span>Good writing takes a moment.</span></div>}
        {screen === 'library' ? <section className="library"><div className="library-toolbar"><h2>All drafts <span>{drafts.length}</span></h2><label className="search-field"><Icon name="search" size={17} /><input placeholder="Search titles or keywords" aria-label="Search drafts" value={search} onChange={e => setSearch(e.target.value)} /></label></div>{filtered.length ? <div className="draft-grid">{filtered.map(d => <button className="draft-card" key={d.id} onClick={() => void openDraft(d.id)} disabled={!!busy}><span className="draft-card-icon"><Icon name="book" size={24} /></span><span className={`pill ${d.status}`}>{statusLabel(d.status)}</span><h3>{d.title}</h3><p>{d.brief.keyword}</p><div><span>{d.brief.target_words.toLocaleString()} words</span><time>{new Date(d.updated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</time></div></button>)}</div> : <div className="library-empty"><Icon name="folder" size={38} /><h2>{search ? 'No matching drafts' : 'Room for your next story'}</h2><p>{search ? 'Try another title or keyword.' : 'Create an outline and your first draft will appear here.'}</p>{!search && <button className="primary" onClick={newArticle}>Start writing</button>}</div>}</section> : screen === 'advisor' ? <SeoAdvisor onWriteBlog={newArticle} /> : <>
          <div className="workflow"><div className={!draft ? 'current' : 'done'}><span>{draft ? <Icon name="check" size={13} /> : '1'}</span> The brief</div><i /><div className={draft && !draft.article ? 'current' : draft?.article ? 'done' : ''}><span>{draft?.article ? <Icon name="check" size={13} /> : '2'}</span> Shape the outline</div><i /><div className={draft?.article ? 'current' : ''}><span>3</span> Write & refine</div></div>
          {!draft ? <div className="start-grid"><form className="panel brief-panel" onSubmit={outline}><div className="panel-heading"><div className="panel-icon"><Icon name="pen" /></div><div><h2>Let’s set the direction</h2><p>A little context makes a better first draft.</p></div><span className="small-badge">YOUR BRIEF</span></div><fieldset disabled={!!busy}><BriefFields brief={brief} onChange={setBrief} /><div className="form-bottom"><span><Icon name="info" size={15} /> You’ll review the outline first.</span><button className="primary" type="submit"><Icon name="sparkle" size={17} /> Generate outline</button></div></fieldset></form><aside className="inspiration"><div className="paper-scene" aria-hidden="true"><div className="paper-back" /><div className="paper-front"><span className="paper-tag">THE NEXT GREAT READ</span><div className="paper-title">Ideas into<br /><em>impact.</em></div><span className="paper-rule wide" /><span className="paper-rule" /><span className="paper-rule short" /><div className="paper-stamp"><Icon name="sparkle" size={26} /></div></div><span className="floating-label"><Icon name="check" size={14} /> Made for your audience</span><span className="scene-spark">✧</span></div><h2>Your expertise.<br />A little creative momentum.</h2><p>Get past the blank page with a clear structure, a complete article, and the details that help it get discovered.</p><div className="deliverables"><span><Icon name="check" size={16} /> A considered outline</span><span><Icon name="check" size={16} /> An article in your voice</span><span><Icon name="check" size={16} /> SEO title & meta description</span></div><p className="editorial-note">AI-assisted. Human-finished.</p></aside></div> : <form ref={formRef} onSubmit={e => { e.preventDefault(); void save() }} className="draft-workspace">
            <div className="draft-toolbar"><div><span className="pill">{statusLabel(draft.status)}</span><span className="save-state">{dirty ? 'Unsaved changes' : 'All changes saved'}</span></div><div className="toolbar-actions"><button className="secondary" type="button" onClick={() => void copy()} disabled={!!busy}><Icon name="copy" size={16} /> Copy</button><button className="secondary" type="button" onClick={download} disabled={!!busy}><Icon name="download" size={16} /> Export .md</button><button className="primary" type="submit" disabled={!!busy || !dirty}><Icon name="save" size={16} /> Save changes</button></div></div>
            <fieldset disabled={!!busy}>
              <details className="brief-details"><summary>Content brief <span>{draft.brief.tone} · {draft.brief.target_words.toLocaleString()} words · English</span></summary><BriefFields brief={draft.brief} onChange={value => { setDraft({ ...draft, brief: value }); setBrief(value) }} /></details>
              <div className="draft-title-field"><label htmlFor="article-title">ARTICLE TITLE</label><input id="article-title" required minLength={3} maxLength={200} value={draft.title} onChange={e => change('title', e.target.value)} /></div>
              <div className="editor-tabs" role="group" aria-label="Editor sections">{(['outline', 'article', 'seo'] as const).map(t => <button key={t} type="button" className={tab === t ? 'selected' : ''} aria-pressed={tab === t} onClick={() => setTab(t)}>{t === 'seo' ? 'SEO & metadata' : t === 'outline' ? 'Outline' : 'Article'}</button>)}</div>
              <div className="editor-grid"><section className="editor-pane">
                {tab === 'outline' && <><div className="pane-heading"><h2>Give your story a structure</h2><span>EDITABLE OUTLINE</span></div><p className="pane-description">Adjust the headings and talking points before we write.</p><label className="sr-only" htmlFor="outline">Outline</label><textarea id="outline" className="text-editor outline-editor" required minLength={20} maxLength={12000} value={draft.outline} onChange={e => change('outline', e.target.value)} /><div className="editor-bottom"><span>Use ## for headings and ### for subheadings.</span><button className="primary" type="button" onClick={() => void generate()}><Icon name="sparkle" size={17} />{draft.article ? 'Regenerate article' : 'Generate article'}</button></div></>}
                {tab === 'article' && <><div className="pane-heading"><h2>Your words, your way</h2><span>MARKDOWN EDITOR</span></div><p className="pane-description">Refine the draft. The preview updates as you write.</p><label className="sr-only" htmlFor="article">Article Markdown</label><textarea id="article" className="text-editor article-editor" maxLength={60000} value={draft.article} placeholder="Your article will appear here after you approve the outline." onChange={e => change('article', e.target.value)} /><div className="editor-bottom"><span>{count.toLocaleString()} words · target {draft.brief.target_words.toLocaleString()}</span>{!draft.article && <button className="primary" type="button" onClick={() => setTab('outline')}>Review outline</button>}</div></>}
                {tab === 'seo' && <><div className="pane-heading"><h2>The details that invite a click</h2><span>SEARCH APPEARANCE</span></div><p className="pane-description">Describe what readers will find. Keep it clear and specific.</p><label>SEO title<input maxLength={200} value={draft.seo_title} onChange={e => change('seo_title', e.target.value)} /></label><p className="field-hint">{draft.seo_title.length} characters · aim for 30–60</p><label>Meta description<textarea rows={5} maxLength={500} value={draft.meta_description} onChange={e => change('meta_description', e.target.value)} /></label><p className="field-hint">{draft.meta_description.length} characters · aim for 120–160</p><button className="secondary" type="button" disabled={!draft.article} onClick={() => void generate(true)}><Icon name="sparkle" size={16} />{draft.meta_description ? 'Refresh metadata' : 'Generate metadata'}</button><p className="seo-caveat">Length ranges are editorial guidelines. Search engines may show a different title or description.</p></>}
              </section><aside className="preview-pane"><div className="preview-heading"><Icon name="book" size={17} /><span>{tab === 'seo' ? 'SEARCH PREVIEW' : 'READING PREVIEW'}</span><span className="live-badge">Live</span></div>{tab === 'seo' ? <div className="search-preview"><span className="search-site">Your website</span><small>example.com › your-article</small><h3>{draft.seo_title || draft.title}</h3><p>{draft.meta_description || 'Add a description to show readers what your article is about.'}</p><span className="field-hint">Illustrative preview · no website connected</span></div> : <div className="reading-preview"><p className="preview-category">{draft.brief.keyword}</p><h2>{draft.title}</h2>{(tab === 'outline' ? draft.outline : draft.article) ? <Markdown text={tab === 'outline' ? draft.outline : draft.article} /> : <p className="preview-placeholder">The first draft is just an outline away.</p>}</div>}
                {draft.article && <div className="content-checks"><h3>Editorial checks <span>Advisory</span></h3>
                  <div className="goal-row"><span>Length goal</span><strong>{goalPct}%</strong></div>
                  <div className="goal-meter" aria-hidden="true"><span style={{ width: `${goalPct}%` }} /></div>
                  <div><span>Word count</span><strong>{count.toLocaleString()}</strong></div>
                  <div className={kwInArticle ? 'is-ok' : 'is-review'}><span>Keyword in article</span><strong>{kwInArticle ? 'Present' : 'Review'}</strong></div>
                  <div className={kwInTitle ? 'is-ok' : 'is-review'}><span>Keyword in title</span><strong>{kwInTitle ? 'Present' : 'Review'}</strong></div>
                  <div><span>Section headings</span><strong>{(draft.article.match(/^#{2,3}\s+\S/gm) || []).length}</strong></div></div>}
              </aside></div>
            </fieldset>
          </form>}
          <footer className="studio-footer"><Icon name="info" size={14} /><span>Review facts before publishing. SEO-friendly structure supports good content; it doesn’t guarantee rankings.</span></footer>
        </>}
      </div>
    </main>
  </div>
}