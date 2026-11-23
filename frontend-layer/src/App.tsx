import { useEffect, useRef, useState, type ReactNode } from 'react'
import './App.css'

type Role = 'user' | 'assistant'

type ChatMessage = {
  id: number
  role: Role
  content: string
  timestamp: string
}

type IconProps = {
  size?: number
  strokeWidth?: number
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'

const suggestions = [
  { label: 'Plan my week', prompt: 'Help me plan a focused and realistic week around my priorities.', icon: 'calendar' },
  { label: 'Explain a concept', prompt: 'Explain a complex concept in a simple way with a practical example.', icon: 'sparkles' },
  { label: 'Draft something', prompt: 'Help me draft a clear, warm and professional message.', icon: 'pen' },
  { label: 'Brainstorm ideas', prompt: 'Let’s brainstorm some fresh ideas for a project I’m working on.', icon: 'bulb' },
]

const historyItems = [
  { title: 'A better morning routine', date: 'Today' },
  { title: 'Landing page ideas', date: 'Yesterday' },
  { title: 'Weekend in Kyoto', date: 'Oct 28' },
]

function Icon({ name, size = 18, strokeWidth = 1.8 }: IconProps & { name: string }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }

  switch (name) {
    case 'plus': return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>
    case 'message': return <svg {...common}><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H7l-4 2 1.25-4.25A7.4 7.4 0 0 1 4.5 11.5 7.5 7.5 0 0 1 12 4a7.5 7.5 0 0 1 8 7.5Z" /></svg>
    case 'clock': return <svg {...common}><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3 2" /></svg>
    case 'settings': return <svg {...common}><path d="M12 15.1a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2Z" /><path d="m19.4 15 .1.1a1.8 1.8 0 0 1-2.5 2.5l-.1-.1a1.8 1.8 0 0 0-3.1 1.3v.2a1.8 1.8 0 0 1-3.6 0v-.2a1.8 1.8 0 0 0-3.1-1.3l-.1.1a1.8 1.8 0 0 1-2.5-2.5l.1-.1a1.8 1.8 0 0 0-1.3-3.1h-.2a1.8 1.8 0 0 1 0-3.6h.2a1.8 1.8 0 0 0 1.3-3.1l-.1-.1a1.8 1.8 0 0 1 2.5-2.5l.1.1a1.8 1.8 0 0 0 3.1-1.3v-.2a1.8 1.8 0 0 1 3.6 0v.2a1.8 1.8 0 0 0 3.1 1.3l.1-.1a1.8 1.8 0 0 1 2.5 2.5l-.1.1a1.8 1.8 0 0 0 1.3 3.1h.2a1.8 1.8 0 0 1 0 3.6h-.2a1.8 1.8 0 0 0-1.3 3.1Z" /></svg>
    case 'help': return <svg {...common}><circle cx="12" cy="12" r="8.5" /><path d="M9.7 9.3a2.4 2.4 0 1 1 3.8 2c-.9.6-1.5 1-1.5 2.2" /><path d="M12 16.7h.01" /></svg>
    case 'menu': return <svg {...common}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
    case 'chevron': return <svg {...common}><path d="m9 5 7 7-7 7" /></svg>
    case 'arrow': return <svg {...common}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
    case 'arrow-up': return <svg {...common}><path d="M12 19V5M6 11l6-6 6 6" /></svg>
    case 'copy': return <svg {...common}><rect x="8" y="8" width="10" height="11" rx="1.5" /><path d="M15 8V6.5A1.5 1.5 0 0 0 13.5 5h-7A1.5 1.5 0 0 0 5 6.5v8A1.5 1.5 0 0 0 6.5 16H8" /></svg>
    case 'thumb': return <svg {...common}><path d="M7 10v9H4V10h3ZM7 19h8.5a2 2 0 0 0 1.9-1.4l1.4-4.6A2 2 0 0 0 16.9 10H14l.4-3.2A1.6 1.6 0 0 0 12.8 5L8 10" /></svg>
    case 'calendar': return <svg {...common}><rect x="4" y="5.5" width="16" height="14" rx="2" /><path d="M8 3.5v4M16 3.5v4M4 9.5h16" /></svg>
    case 'sparkles': return <svg {...common}><path d="m12 3 1.2 4.3L17.5 9l-4.3 1.2L12 14.5l-1.2-4.3L6.5 9l4.3-1.7L12 3ZM18.5 14l.6 2.2 2.2.8-2.2.6-.6 2.4-.7-2.4-2.3-.6 2.3-.8.7-2.2Z" /></svg>
    case 'pen': return <svg {...common}><path d="m14.5 5.5 4 4M5 19l3.2-.8L19.2 7.2a1.8 1.8 0 0 0-2.5-2.5L5.7 15.7 5 19Z" /></svg>
    case 'bulb': return <svg {...common}><path d="M9 18h6M10 21h4M8.2 14.5A6 6 0 1 1 15.8 14c-.7.5-1 1.1-1.1 2H9.3c-.1-.6-.4-1.1-1.1-1.5Z" /></svg>
    case 'paperclip': return <svg {...common}><path d="m20 11-7.9 7.9a5 5 0 0 1-7.1-7.1L13 3.8a3.5 3.5 0 0 1 5 5L10.5 16.3a2 2 0 0 1-2.8-2.8l7-7" /></svg>
    case 'dots': return <svg {...common}><circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none" /></svg>
    default: return null
  }
}

function formatTime(date = new Date()) {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

// Display-only helper: picks the welcome line from the local hour
function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function renderInlineMarkdown(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={`${part}-${index}`}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={`${part}-${index}`}>{part.slice(1, -1)}</code>
    }
    return <span key={`${part}-${index}`}>{part}</span>
  })
}

function renderFormattedMessage(content: string) {
  const blocks: ReactNode[] = []
  let paragraphLines: string[] = []
  let listItems: string[] = []

  const flushParagraph = () => {
    if (!paragraphLines.length) return
    blocks.push(
      <p key={`paragraph-${blocks.length}`}>
        {paragraphLines.map((line, index) => <span key={`${line}-${index}`}>{index > 0 && <br />}{renderInlineMarkdown(line)}</span>)}
      </p>,
    )
    paragraphLines = []
  }

  const flushList = () => {
    if (!listItems.length) return
    blocks.push(
      <ul key={`list-${blocks.length}`}>
        {listItems.map((item, index) => <li key={`${item}-${index}`}>{renderInlineMarkdown(item)}</li>)}
      </ul>,
    )
    listItems = []
  }

  content.split('\n').forEach((line) => {
    const trimmedLine = line.trim()
    if (!trimmedLine) {
      flushParagraph()
      flushList()
      return
    }

    const bulletMatch = trimmedLine.match(/^[-*]\s+(.+)/)
    if (bulletMatch) {
      flushParagraph()
      listItems.push(bulletMatch[1])
      return
    }

    const headingMatch = trimmedLine.match(/^#{1,3}\s+(.+)/)
    if (headingMatch) {
      flushParagraph()
      flushList()
      blocks.push(<h4 key={`heading-${blocks.length}`}>{renderInlineMarkdown(headingMatch[1])}</h4>)
      return
    }

    if (/^\*\*[^*]+\*\*:?$/.test(trimmedLine)) {
      flushParagraph()
      flushList()
      blocks.push(<p className="prose__label" key={`label-${blocks.length}`}>{renderInlineMarkdown(trimmedLine)}</p>)
      return
    }

    flushList()
    paragraphLines.push(trimmedLine)
  })

  flushParagraph()
  flushList()
  return <div className="prose">{blocks}</div>
}

function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [conversationTitle, setConversationTitle] = useState('New conversation')
  const endOfMessagesRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  const resizeTextarea = (value: string) => {
    setDraft(value)
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`
    }
  }

  const handleNewChat = () => {
    setMessages([])
    setDraft('')
    setError('')
    setConversationTitle('New conversation')
    setSidebarOpen(false)
    window.setTimeout(() => textareaRef.current?.focus(), 0)
  }

  const handleSend = async (prompt = draft) => {
    const trimmedPrompt = prompt.trim()
    if (!trimmedPrompt || isLoading) return

    const history = messages.map(({ role, content }) => ({ role, content }))
    const userMessage: ChatMessage = { id: Date.now(), role: 'user', content: trimmedPrompt, timestamp: formatTime() }
    setMessages((current) => [...current, userMessage])
    setDraft('')
    setError('')
    setIsLoading(true)
    if (conversationTitle === 'New conversation') {
      setConversationTitle(trimmedPrompt.slice(0, 30) + (trimmedPrompt.length > 30 ? '…' : ''))
    }
    if (textareaRef.current) textareaRef.current.style.height = 'auto'

    try {
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmedPrompt, history }),
      })
      const payload = await response.json()
      if (!response.ok || !payload?.data?.reply) throw new Error(payload?.error || 'The assistant could not respond right now.')
      setMessages((current) => [...current, { id: Date.now() + 1, role: 'assistant', content: payload.data.reply, timestamp: formatTime() }])
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Something went wrong.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void handleSend()
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void handleSend()
    }
  }

  const copyMessage = async (content: string) => {
    await navigator.clipboard?.writeText(content)
  }

  return (
    <div className="shell">
      <div className="shell__aurora" aria-hidden="true" />

      <aside className={`rail ${sidebarOpen ? 'rail--open' : ''}`}>
        <div className="rail__brand">
          <div className="logo" aria-hidden="true"><span /><span /><span /></div>
          <div className="rail__brand-text">
            <span className="rail__name">Luma</span>
            <span className="rail__tag">thinking space</span>
          </div>
          <button className="ghost-btn rail__close" onClick={() => setSidebarOpen(false)} aria-label="Close navigation"><Icon name="chevron" size={17} /></button>
        </div>

        <button className="rail__new" onClick={handleNewChat}>
          <span className="rail__new-icon"><Icon name="plus" size={16} /></span>
          <span>New conversation</span>
          <kbd>⌘ K</kbd>
        </button>

        <nav className="rail__nav">
          <p className="rail__label">Workspace</p>
          <button className="nav-link nav-link--active"><Icon name="message" size={17} /><span>Conversations</span><span className="nav-link__badge">4</span></button>
          <button className="nav-link"><Icon name="clock" size={17} /><span>Activity</span></button>
        </nav>

        <div className="rail__recent">
          <div className="rail__recent-head"><p className="rail__label">Recent</p><button className="link-btn">See all</button></div>
          <ol className="timeline">
            <li><button className="timeline__item timeline__item--active" onClick={handleNewChat}><span className="timeline__dot" /><span className="timeline__title">{conversationTitle}</span><span className="timeline__date">Now</span></button></li>
            {historyItems.map((item) => <li key={item.title}><button className="timeline__item"><span className="timeline__dot" /><span className="timeline__title">{item.title}</span><span className="timeline__date">{item.date}</span></button></li>)}
          </ol>
        </div>

        <div className="rail__foot">
          <div className="pro-card">
            <div className="pro-card__icon"><Icon name="sparkles" size={16} /></div>
            <div className="pro-card__text"><strong>Unlock more with Pro</strong><span>Longer context and priority access.</span></div>
            <Icon name="chevron" size={15} />
          </div>
          <button className="nav-link"><Icon name="settings" size={17} /><span>Settings</span></button>
          <div className="profile">
            <div className="avatar avatar--user">AM</div>
            <div className="profile__text"><strong>Alex Morgan</strong><span>Free workspace</span></div>
            <Icon name="dots" size={18} />
          </div>
        </div>
      </aside>

      {sidebarOpen && <button className="scrim" onClick={() => setSidebarOpen(false)} aria-label="Close navigation overlay" />}

      <main className="stage">
        <header className="stage__bar">
          <div className="stage__title">
            <button className="ghost-btn stage__menu" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><Icon name="menu" size={20} /></button>
            <div>
              <p className="eyebrow">Personal assistant</p>
              <h1>{conversationTitle}</h1>
            </div>
          </div>
          <div className="stage__actions">
            <div className="presence"><span className="presence__dot" />Online</div>
            <button className="ghost-btn" aria-label="Help"><Icon name="help" size={18} /></button>
            <div className="avatar avatar--user avatar--sm">AM</div>
          </div>
        </header>

        <section className={`canvas ${messages.length === 0 ? 'canvas--empty' : ''}`}>
          {messages.length === 0 ? (
            <div className="hero">
              <div className="hero__orb" aria-hidden="true">
                <span className="hero__ring" />
                <span className="hero__ring hero__ring--outer" />
                <span className="hero__core">✦</span>
              </div>
              <p className="hero__kicker">{getGreeting()}</p>
              <h2 className="hero__title">What’s on your mind, <em>Alex?</em></h2>
              <p className="hero__copy">Ask anything, work through an idea, or get a fresh perspective. I’m here to help you make progress.</p>
              <div className="prompts">
                {suggestions.map((suggestion, index) => (
                  <button className="prompt" key={suggestion.label} onClick={() => void handleSend(suggestion.prompt)}>
                    <span className="prompt__index">{String(index + 1).padStart(2, '0')}</span>
                    <span className="prompt__icon"><Icon name={suggestion.icon} size={17} /></span>
                    <span className="prompt__text"><strong>{suggestion.label}</strong><small>{suggestion.prompt}</small></span>
                    <span className="prompt__go"><Icon name="arrow" size={16} /></span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="thread">
              <div className="thread__stamp"><span className="thread__rule" /><span>Today · {formatTime()}</span><span className="thread__rule" /></div>
              {messages.map((message) => (
                <article className={`msg msg--${message.role}`} key={message.id}>
                  {message.role === 'assistant' && <div className="avatar avatar--ai">✦</div>}
                  <div className="msg__body">
                    <div className="msg__meta"><strong>{message.role === 'assistant' ? 'Luma' : 'You'}</strong><span>{message.timestamp}</span></div>
                    <div className="msg__bubble">{message.role === 'assistant' ? renderFormattedMessage(message.content) : message.content}</div>
                    {message.role === 'assistant' && (
                      <div className="msg__actions">
                        <button onClick={() => void copyMessage(message.content)}><Icon name="copy" size={14} /> Copy</button>
                        <button><Icon name="thumb" size={14} /> Helpful</button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
              {isLoading && (
                <article className="msg msg--assistant">
                  <div className="avatar avatar--ai">✦</div>
                  <div className="msg__body">
                    <div className="msg__meta"><strong>Luma</strong><span>Thinking…</span></div>
                    <div className="msg__bubble msg__bubble--thinking"><span /><span /><span /></div>
                  </div>
                </article>
              )}
              <div ref={endOfMessagesRef} />
            </div>
          )}
        </section>

        <div className="dock">
          {error && <div className="alert"><span>{error}</span><button onClick={() => setError('')} aria-label="Dismiss error">×</button></div>}
          <form className="composer" onSubmit={handleSubmit}>
            <textarea ref={textareaRef} value={draft} onChange={(event) => resizeTextarea(event.target.value)} onKeyDown={handleKeyDown} placeholder="Message Luma…" rows={1} maxLength={2000} aria-label="Message Luma" />
            <div className="composer__row">
              <div className="composer__left">
                <button type="button" className="tool-btn" aria-label="Attach a file"><Icon name="paperclip" size={18} /></button>
                <span className="composer__hint"><kbd>Shift</kbd> + <kbd>Enter</kbd> for a new line</span>
              </div>
              <div className="composer__right">
                <span className="meter" aria-hidden="true"><span className="meter__fill" style={{ width: `${(draft.length / 2000) * 100}%` }} /></span>
                <span className="composer__count">{draft.length}/2000</span>
                <button className="send" type="submit" disabled={!draft.trim() || isLoading} aria-label="Send message"><Icon name="arrow-up" size={18} strokeWidth={2.2} /></button>
              </div>
            </div>
          </form>
          <p className="dock__note">Luma can make mistakes. Check important information.</p>
        </div>
      </main>
    </div>
  )
}

export default App