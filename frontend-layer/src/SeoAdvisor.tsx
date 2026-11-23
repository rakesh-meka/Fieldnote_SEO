import { useState, type FormEvent } from 'react'
import { api } from './blog'

type Role = 'user' | 'assistant'
type HistoryItem = { role: Role; content: string }
type Action = {
  priority: 'Do first' | 'Next' | 'Later'
  area: 'Content' | 'On-page' | 'Local SEO' | 'Technical' | 'Trust' | 'Measurement'
  action: string
  reason: string
  steps: string[]
  effort: 'Low' | 'Medium' | 'High'
}
type Strategy = {
  search_intent: string
  target_query: string
  reader_need: string
  evidence_supplied: string[]
  information_gaps: string[]
  local_relevance: string
  content_direction: string
  focus_areas: string[]
}
type Recommendations = {
  summary: string
  action_plan: Action[]
  suggested_title: string
  suggested_meta_description: string
  suggested_h1: string
  content_gaps: string[]
  local_actions: string[]
  technical_checks: string[]
  measurement_plan: string[]
  information_to_collect: string[]
  limitations: string[]
}
type AdvisorResult = { strategy: Strategy; recommendations: Recommendations }
type Turn = { id: number; role: Role; content: string; result?: AdvisorResult }
type Context = {
  business_name: string
  business_type: string
  website_url: string
  page_url: string
  target_location: string
  primary_keyword: string
  audience: string
  conversion_goal: string
  tone: string
  page_content: string
}

const initialContext: Context = {
  business_name: '',
  business_type: '',
  website_url: '',
  page_url: '',
  target_location: '',
  primary_keyword: '',
  audience: '',
  conversion_goal: 'Leads',
  tone: 'Clear and practical',
  page_content: '',
}

const examples = [
  'I run an online AI training business in Hyderabad. How can I improve my page for “best online AI training in Hyderabad”?',
  'Review this service page structure and tell me the highest-impact SEO fixes.',
  'Plan a useful local landing page for my business without keyword stuffing.',
]

function getSearchRecommendations(context: Context) {
  const brand = context.business_name.trim()
  const service = context.business_type.trim()
  const location = context.target_location.trim()
  const phrase = context.primary_keyword.trim()
  const website = context.website_url.trim()
  const page = context.page_url.trim()
  const audience = context.audience.trim()
  const pageContent = context.page_content.trim()
  const goal = context.conversion_goal.trim()
  const customGoal = Boolean(goal && goal.toLowerCase() !== 'leads')
  const hasUrl = Boolean(website || page)
  const hasContext = [
    brand,
    service,
    location,
    phrase,
    website,
    page,
    audience,
    pageContent,
    customGoal ? goal : '',
  ].some(Boolean)

  if (!hasContext) return examples

  const pageType = service ? `${service} page` : 'page'
  const subject = brand || 'my business'
  const firstPrompt = phrase || brand || service || location
    ? `How can ${subject} make its ${pageType} more useful${phrase ? ` for people searching for “${phrase}”` : ''}${location ? ` in ${location}` : ''}?`
    : pageContent
      ? 'Review the page copy I shared and suggest its three most useful SEO improvements.'
      : hasUrl
        ? 'What should I manually check on the website or page URL I shared?'
        : audience
          ? `How can I make this page more useful for ${audience}?`
          : `How can I make this page better support ${goal}?`

  const secondPrompt = audience
    ? `What does ${audience} need to know before taking the next step${customGoal ? ` toward ${goal}` : ''}?`
    : pageContent
      ? 'Which reader questions or proof points are missing from the copy I shared?'
      : phrase
        ? `What questions should a page targeting “${phrase}” answer first?`
        : location
          ? `What local details would help customers in ${location} make a confident choice?`
          : hasUrl
            ? 'How can I manually check whether the page title, headings, and links match its purpose?'
            : service
              ? `What questions do customers usually ask before choosing a ${service} provider?`
              : brand
                ? `What real proof points could ${brand} share to build reader trust?`
                : customGoal
                  ? `How can I support ${goal.toLowerCase()} without pressuring visitors?`
                  : 'What questions should the page answer first?'

  const thirdPrompt = location
    ? `Would a separate page for ${location} be useful if I genuinely serve the area and can add distinct local information?`
    : pageContent
      ? 'Which claims or proof points in my page copy need verification before publishing?'
      : hasUrl
        ? 'What page details should I share so the advice can be specific without assuming the URL was reviewed?'
        : phrase
          ? `What search intent is likely behind “${phrase}”?`
          : audience
            ? `What examples or proof would help ${audience} choose with confidence?`
            : service
              ? `What simple technical SEO checks should I do for my ${service} page?`
              : brand
                ? `What are the first three SEO improvements for ${brand}’s website?`
                : customGoal
                  ? `What should a visitor know before they ${goal.toLowerCase()}?`
                  : 'What information would make the advice more specific?'

  return [...new Set([firstPrompt, secondPrompt, thirdPrompt])]
}

function adviceText(result: AdvisorResult) {
  const { strategy, recommendations: a } = result

  return [
    a.summary,
    'Search intent: ' + strategy.search_intent,
    'Target query: ' + strategy.target_query,
    'Reader need: ' + strategy.reader_need,
    'Content direction: ' + strategy.content_direction,
    '',
    'Priority actions:',
    ...a.action_plan.map(
      (item, i) =>
        (i + 1) +
        '. ' +
        item.priority +
        ' · ' +
        item.area +
        ' · ' +
        item.action +
        '\n' +
        item.reason +
        '\n' +
        item.steps.map(step => '- ' + step).join('\n'),
    ),
    '',
    'Suggested title: ' + a.suggested_title,
    'Suggested meta description: ' + a.suggested_meta_description,
    'Suggested H1: ' + a.suggested_h1,
    '',
    'Content gaps:',
    ...a.content_gaps.map(item => '- ' + item),
    '',
    'Local search:',
    ...a.local_actions.map(item => '- ' + item),
    '',
    'Technical checks:',
    ...a.technical_checks.map(item => '- ' + item),
    '',
    'Measurement:',
    ...a.measurement_plan.map(item => '- ' + item),
    '',
    'Information to collect:',
    ...a.information_to_collect.map(item => '- ' + item),
    '',
    'Limitations:',
    ...a.limitations,
  ].join('\n')
}

function assistantHistory(result: AdvisorResult) {
  return adviceText(result).slice(0, 4800)
}

function AdviceCard({ result }: { result: AdvisorResult }) {
  const { strategy, recommendations } = result

  return (
    <div className="seo-advice-card">
      <p className="seo-card-kicker">
        SEO STRATEGY · {strategy.search_intent.toUpperCase()} INTENT
      </p>

      <h3>Recommended direction</h3>
      <p className="seo-summary">{recommendations.summary}</p>

      <div className="seo-intent">
        <strong>Target query</strong>
        <span>{strategy.target_query}</span>
        <strong>Reader needs</strong>
        <span>{strategy.reader_need}</span>
        <strong>Local relevance</strong>
        <span>{strategy.local_relevance}</span>
      </div>

      <div className="seo-direction">
        <strong>Recommended content direction</strong>
        <p>{strategy.content_direction}</p>
        <div>
          {strategy.focus_areas.map((area, i) => (
            <span key={i}>{area}</span>
          ))}
        </div>
      </div>

      <h4>Priority action plan</h4>
      <div className="seo-actions">
        {recommendations.action_plan.map((item, i) => (
          <section className="seo-action" key={i}>
            <div className="seo-action-head">
              <span
                className={
                  'seo-priority priority-' +
                  item.priority.toLowerCase().replace(' ', '-')
                }
              >
                {item.priority}
              </span>
              <span className="seo-action-area">
                {item.area} · {item.effort} effort
              </span>
            </div>
            <h5>{item.action}</h5>
            <p>{item.reason}</p>
            <ol>
              {item.steps.map((step, j) => (
                <li key={j}>{step}</li>
              ))}
            </ol>
          </section>
        ))}
      </div>

      <h4>Suggested search appearance</h4>
      <div className="seo-copy-suggestions">
        <div>
          <span>Title</span>
          <strong>{recommendations.suggested_title}</strong>
        </div>
        <div>
          <span>Meta description</span>
          <p>{recommendations.suggested_meta_description}</p>
        </div>
        <div>
          <span>Page H1</span>
          <strong>{recommendations.suggested_h1}</strong>
        </div>
      </div>

      <div className="seo-lists">
        <section>
          <h4>Content opportunities</h4>
          <ul>
            {recommendations.content_gaps.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>

        {recommendations.local_actions.length > 0 && (
          <section>
            <h4>Local search</h4>
            <ul>
              {recommendations.local_actions.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h4>Checks to verify</h4>
          <ul>
            {recommendations.technical_checks.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>

        <section>
          <h4>How to measure progress</h4>
          <ul>
            {recommendations.measurement_plan.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>
      </div>

      {(strategy.evidence_supplied.length > 0 ||
        recommendations.information_to_collect.length > 0 ||
        strategy.information_gaps.length > 0) && (
        <details className="seo-more">
          <summary>Evidence used and information still needed</summary>

          {strategy.evidence_supplied.length > 0 && (
            <>
              <h4>Provided context</h4>
              <ul>
                {strategy.evidence_supplied.map((item, i) => (
                  <li key={'e' + i}>{item}</li>
                ))}
              </ul>
            </>
          )}

          {[
            ...new Set([
              ...recommendations.information_to_collect,
              ...strategy.information_gaps,
            ]),
          ].length > 0 && (
            <>
              <h4>Useful next details</h4>
              <ul>
                {[
                  ...new Set([
                    ...recommendations.information_to_collect,
                    ...strategy.information_gaps,
                  ]),
                ].map((item, i) => (
                  <li key={'g' + i}>{item}</li>
                ))}
              </ul>
            </>
          )}
        </details>
      )}

      <p className="seo-limitations">
        {recommendations.limitations.join(' ')}
      </p>
    </div>
  )
}

export default function SeoAdvisor({
  onWriteBlog,
}: {
  onWriteBlog: () => void
}) {
  const [context, setContext] = useState<Context>(initialContext)
  const [question, setQuestion] = useState('')
  const [turns, setTurns] = useState<Turn[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')

  const update = (key: keyof Context, value: string) => {
    setContext(current => ({ ...current, [key]: value }))
  }

  const searchRecommendations = getSearchRecommendations(context)

  async function submit(event?: FormEvent) {
    event?.preventDefault()

    const prompt = question.trim()
    if (!prompt || busy) return

    const history: HistoryItem[] = turns
      .map(turn => ({ role: turn.role, content: turn.content }))
      .slice(-8)

    const userTurn: Turn = {
      id: Date.now(),
      role: 'user',
      content: prompt,
    }

    setTurns(current => [...current, userTurn])
    setQuestion('')
    setBusy(true)
    setError('')

    try {
      const result = await api<AdvisorResult>('/api/seo/advice', 'POST', {
        ...context,
        question: prompt,
        history,
      })

      setTurns(current => [
        ...current,
        {
          id: Date.now() + 1,
          role: 'assistant',
          content: assistantHistory(result),
          result,
        },
      ])
    } catch (e) {
      setTurns(current => current.filter(turn => turn.id !== userTurn.id))
      setQuestion(prompt)
      setError(
        e instanceof Error
          ? e.message
          : 'Could not get SEO advice. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied('Copied')
      window.setTimeout(() => setCopied(''), 1800)
    } catch {
      setError(
        'Clipboard access was denied. You can select and copy the text manually.',
      )
    }
  }

  return (
    <section className="seo-advisor-view">
      <div className="seo-methods" aria-label="Methods used">
        <span>Prompt chaining</span>
        <span>Structured output</span>
        <span>SEO prompt design</span>
        <span>Tone &amp; style control</span>
      </div>

      <div className="seo-advisor-intro">
        <div>
          <p className="eyebrow">YOUR SEO DESK</p>
          <h2>Make it easier for the right people to find you.</h2>
          <p>
            Bring a question, a page, or just a search phrase. We’ll turn what
            you know into a grounded plan you can put to work.
          </p>
        </div>

        <div className="seo-intro-actions">
          <button
            className="secondary"
            type="button"
            onClick={() => {
              setTurns([])
              setQuestion('')
              setError('')
            }}
            disabled={busy}
          >
            New conversation
          </button>
          <button className="secondary" type="button" onClick={onWriteBlog}>
            Create a blog post <span aria-hidden="true">↗</span>
          </button>
        </div>
      </div>

      <div className="seo-context-panel">
        <div className="seo-context-heading">
          <div>
            <h3>A little context goes a long way</h3>
            <p>Add what you know; leave the rest blank. Your real-world details make the advice more useful.</p>
          </div>
          <span>OPTIONAL DETAILS</span>
        </div>

        <div className="seo-context-grid">
          <label>
            Business or brand
            <input
              maxLength={120}
              value={context.business_name}
              onChange={e => update('business_name', e.target.value)}
              placeholder="e.g. LearnAI Academy"
            />
          </label>

          <label>
            Service or industry
            <input
              maxLength={160}
              value={context.business_type}
              onChange={e => update('business_type', e.target.value)}
              placeholder="e.g. Online AI training"
            />
          </label>

          <label>
            Target city or area
            <input
              maxLength={160}
              value={context.target_location}
              onChange={e => update('target_location', e.target.value)}
              placeholder="e.g. Hyderabad"
            />
          </label>

          <label>
            Primary search phrase
            <input
              maxLength={160}
              value={context.primary_keyword}
              onChange={e => update('primary_keyword', e.target.value)}
              placeholder="e.g. best online AI training in Hyderabad"
            />
          </label>
        </div>

        <details className="seo-context-more">
          <summary>Add page, audience, and goal details</summary>

          <div className="seo-context-grid">
            <label>
              Website URL
              <input
                type="url"
                maxLength={500}
                value={context.website_url}
                onChange={e => update('website_url', e.target.value)}
                placeholder="https://example.com"
              />
            </label>

            <label>
              Page URL
              <input
                type="url"
                maxLength={500}
                value={context.page_url}
                onChange={e => update('page_url', e.target.value)}
                placeholder="https://example.com/hyderabad"
              />
            </label>

            <label>
              Who should find this page?
              <input
                maxLength={200}
                value={context.audience}
                onChange={e => update('audience', e.target.value)}
                placeholder="e.g. Working professionals changing careers"
              />
            </label>

            <label>
              What should they do?
              <input
                maxLength={160}
                value={context.conversion_goal}
                onChange={e => update('conversion_goal', e.target.value)}
                placeholder="Leads, enroll, book a call…"
              />
            </label>

            <label>
              Response tone
              <select
                value={context.tone}
                onChange={e => update('tone', e.target.value)}
              >
                {['Clear and practical', 'Friendly', 'Professional', 'Direct'].map(
                  tone => (
                    <option key={tone}>{tone}</option>
                  ),
                )}
              </select>
            </label>

            <label className="seo-full-field">
              Page text or notes
              <textarea
                rows={4}
                maxLength={12000}
                value={context.page_content}
                onChange={e => update('page_content', e.target.value)}
                placeholder="Paste the page section you want reviewed, key services, proof points, and any facts the assistant may use."
              />
            </label>
          </div>

          <p className="seo-data-note">
            A URL is treated as context only. This workspace does not crawl
            pages, inspect live search results, or access analytics.
          </p>
        </details>
      </div>

      {turns.length === 0 ? (
        <div className="seo-welcome">
          <span className="seo-welcome-icon">✦</span>
          <div>
            <h3>What are you trying to improve?</h3>
            <p>
              {searchRecommendations === examples
                ? 'Try a question, then refine the plan with follow-ups.'
                : 'Based on the context you shared, choose a suggestion. It will be added to the question box so you can edit it before sending.'}
            </p>
          </div>

          <div className="seo-examples">
            {searchRecommendations.map((recommendation, i) => (
              <button
                type="button"
                key={i}
                onClick={() => setQuestion(recommendation)}
              >
                {recommendation}
                <span>↗</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="seo-thread" aria-live="polite">
          {turns.map(turn =>
            turn.role === 'user' ? (
              <article className="seo-user-message" key={turn.id}>
                <span>YOU</span>
                <p>{turn.content}</p>
              </article>
            ) : (
              <article className="seo-assistant-message" key={turn.id}>
                <div className="seo-assistant-avatar">✦</div>
                <div className="seo-assistant-body">
                  <div className="seo-message-meta">
                    <strong>SEO Advisor</strong>
                    <span>Strategy + action plan</span>
                  </div>
                  {turn.result && <AdviceCard result={turn.result} />}
                  <button
                    className="seo-copy-button"
                    type="button"
                    onClick={() =>
                      void copyText(
                        turn.result ? adviceText(turn.result) : turn.content,
                      )
                    }
                  >
                    {copied || 'Copy advice'}
                  </button>
                </div>
              </article>
            ),
          )}

          {busy && (
            <div className="seo-busy" role="status">
              <span className="spinner" />
              Building the strategy, then prioritizing actions…
            </div>
          )}
        </div>
      )}

      <form className="seo-composer" onSubmit={submit}>
        <label className="sr-only" htmlFor="seo-question">
          Ask an SEO question
        </label>
        <textarea
          id="seo-question"
          rows={3}
          maxLength={1200}
          value={question}
          onChange={e => setQuestion(e.target.value)}
          placeholder="Ask for an SEO audit, local page plan, blog outline, or next-step advice…"
        />

        <div className="seo-composer-footer">
          <span>Specific question + real page details = more useful advice.</span>
          <button
            className="primary"
            type="submit"
            disabled={busy || question.trim().length < 4}
          >
            {busy ? 'Thinking…' : 'Get SEO plan'}{' '}
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="error-message" role="alert">
          <span>{error}</span>
          <button
            className="icon-button"
            type="button"
            aria-label="Dismiss error"
            onClick={() => setError('')}
          >
            ×
          </button>
        </div>
      )}

      <p className="seo-footer-note">
        SEO can improve a page’s relevance and usefulness; no tool can promise
        the top search position. Verify technical checks and facts before making
        changes.
      </p>
    </section>
  )
}
