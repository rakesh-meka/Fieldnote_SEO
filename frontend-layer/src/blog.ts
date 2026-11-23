export type Brief = { topic: string; keyword: string; audience: string; business_name: string; business_type: string; target_location: string; conversion_goal: string; tone: string; style: string; target_words: number }
export type DraftEdit = { brief: Brief; title: string; outline: string; article: string; seo_title: string; meta_description: string }
export type Draft = DraftEdit & { id: string; status: 'outline_ready' | 'article_ready' | 'complete'; created_at: string; updated_at: string }
export type DraftSummary = Pick<Draft, 'id' | 'title' | 'status' | 'updated_at' | 'brief'>
export const DEFAULT_BRIEF: Brief = { topic: '', keyword: '', audience: 'General readers', business_name: '', business_type: '', target_location: '', conversion_goal: 'Inform readers', tone: 'Informative', style: 'Clear and explanatory', target_words: 1000 }
export function editable(d: Draft): DraftEdit {
  return { brief: d.brief, title: d.title, outline: d.outline, article: d.article, seo_title: d.seo_title, meta_description: d.meta_description }
}
export const wordCount = (text: string) => (text.match(/[\p{L}\p{N}_]+(?:['’-][\p{L}\p{N}_]+)*/gu) || []).length
export const statusLabel = (status: Draft['status']) => ({ outline_ready: 'Outline ready', article_ready: 'Needs metadata', complete: 'Ready to review' })[status]
export function markdownExport(d: Draft) {
  return `# ${d.title}\n\n${d.article || d.outline}\n\n---\n\nSEO title: ${d.seo_title}\n\nMeta description: ${d.meta_description}\n\nTarget keyword: ${d.brief.keyword}\n`
}
export async function api<T>(path: string, method = 'GET', data?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${path}`, {
      method, headers: { 'Content-Type': 'application/json' }, body: data === undefined ? undefined : JSON.stringify(data), signal: AbortSignal.timeout(240000),
    })
  } catch (error) {
    throw new Error(error instanceof Error && /timeout/i.test(error.name) ? 'The request timed out. Reopen your draft to check saved progress.' : 'Cannot reach the server. Check that the backend is running, then try again.')
  }
  const payload = await response.json().catch(() => null)
  if (!response.ok || !payload?.success) throw new Error(payload?.error || 'The server returned an unexpected response. Please try again.')
  return payload.data as T
}
