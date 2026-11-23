import type { ReactNode } from 'react'

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^\s)]+\)|\*[^*]+\*)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>
    if (part.startsWith('`') && part.endsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>
    if (part.startsWith('*') && part.endsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (link && /^https?:\/\//i.test(link[2])) return <a key={i} href={link[2]} target="_blank" rel="noreferrer">{link[1]}</a>
    return part
  })
}

// Render a small Markdown subset as React text nodes. Raw HTML is never executed.
export default function Markdown({ text }: { text: string }) {
  const blocks: ReactNode[] = []
  const lines = text.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (!line.trim()) continue
    if (line.startsWith('```')) {
      const code: string[] = []
      while (++i < lines.length && !lines[i].startsWith('```')) code.push(lines[i])
      blocks.push(<pre key={i}><code>{code.join('\n')}</code></pre>); continue
    }
    const heading = line.match(/^(#{1,6})\s+(.+)/)
    if (heading) {
      const content = inline(heading[2])
      blocks.push(heading[1].length <= 2 ? <h2 key={i}>{content}</h2> : <h3 key={i}>{content}</h3>); continue
    }
    if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) { blocks.push(<hr key={i} />); continue }
    if (/^\s*([-*+]\s|\d+\.\s)/.test(line)) {
      const ordered = /^\s*\d+\./.test(line)
      const pattern = ordered ? /^\s*\d+\.\s+/ : /^\s*[-*+]\s+/
      const items: ReactNode[] = []
      while (i < lines.length && pattern.test(lines[i])) { items.push(<li key={i}>{inline(lines[i].replace(pattern, ''))}</li>); i++ }
      blocks.push(ordered ? <ol key={i}>{items}</ol> : <ul key={i}>{items}</ul>); i--; continue
    }
    if (line.startsWith('> ')) { blocks.push(<blockquote key={i}>{inline(line.slice(2))}</blockquote>); continue }
    const para = [line]
    while (i + 1 < lines.length && lines[i + 1].trim() && !/^(#{1,6}\s|\s*[-*+]\s|\d+\.\s|```|>\s|---)/.test(lines[i + 1])) para.push(lines[++i])
    blocks.push(<p key={i}>{inline(para.join(' '))}</p>)
  }
  return <div className="markdown">{blocks}</div>
}
