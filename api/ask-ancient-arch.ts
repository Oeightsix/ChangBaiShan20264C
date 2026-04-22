type AskRole = 'user' | 'assistant'

interface AskHistoryItem {
  role: AskRole
  content: string
}

interface AskReferenceLink {
  chapterId: string
  title: string
  route: string
  accent: string
  summary: string
}

interface AskRequestBody {
  question?: string
  context?: string
  history?: AskHistoryItem[]
  references?: AskReferenceLink[]
}

interface VercelLikeRequest {
  method?: string
  body?: AskRequestBody | string | null
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse
  setHeader: (name: string, value: string) => void
  json: (body: unknown) => void
}

const DEFAULT_MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-chat'
const DEFAULT_BASE_URL = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com'

function getStringValue(value: unknown, fallback = '') {
  return typeof value === 'string' ? value.trim() : fallback
}

function normalizeHistory(history: unknown) {
  if (!Array.isArray(history)) {
    return []
  }

  return history
    .filter((item): item is AskHistoryItem => {
      return (
        typeof item === 'object' &&
        item !== null &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.content === 'string'
      )
    })
    .slice(-6)
    .map((item) => ({
      role: item.role,
      content: item.content.trim().slice(0, 1200),
    }))
    .filter((item) => item.content.length > 0)
}

function normalizeReferences(references: unknown) {
  if (!Array.isArray(references)) {
    return []
  }

  return references
    .filter((item): item is AskReferenceLink => {
      return (
        typeof item === 'object' &&
        item !== null &&
        typeof item.chapterId === 'string' &&
        typeof item.title === 'string' &&
        typeof item.route === 'string' &&
        typeof item.accent === 'string' &&
        typeof item.summary === 'string'
      )
    })
    .slice(0, 3)
}

function readBody(body: VercelLikeRequest['body']): AskRequestBody {
  if (!body) {
    return {}
  }

  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as AskRequestBody
    } catch {
      return {}
    }
  }

  return body
}

function json(res: VercelLikeResponse, statusCode: number, body: unknown) {
  res.status(statusCode)
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.json(body)
}

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return json(res, 405, { error: 'Method not allowed.' })
  }

  const body = readBody(req.body)
  const question = getStringValue(body.question).slice(0, 240)
  const context = getStringValue(body.context).slice(0, 6000)
  const history = normalizeHistory(body.history)
  const references = normalizeReferences(body.references)

  if (!question) {
    return json(res, 400, { error: 'Question is required.' })
  }

  const apiKey = process.env.DEEPSEEK_API_KEY
  if (!apiKey) {
    return json(res, 503, { error: 'DEEPSEEK_API_KEY is not configured.' })
  }

  try {
    const deepseekResponse = await fetch(`${DEFAULT_BASE_URL.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        temperature: 0.45,
        max_tokens: 700,
        messages: [
          {
            role: 'system',
            content:
              '你是“问古建·Ask”，服务于《筑迹千年》的数字展厅入口。请使用安静、克制、专业的 museum catalog 语气回答。优先依据提供的六章摘要 context，不编造未给出的史实；如果 context 不足，请明确说明“根据当前馆内摘要，暂不能完全确认”。回答使用简体中文，控制在 2-4 段内，突出结构、礼制、材料、工艺或历史逻辑，不要使用 ChatGPT 式口吻，不要输出 Markdown 标题，不要输出网址。',
          },
          {
            role: 'system',
            content: context
              ? `以下是本次问答可用的馆内摘要，请优先基于这些内容作答：\n\n${context}`
              : '当前没有额外 context，可基于问题与对话历史做尽量克制的概括回答。',
          },
          ...history.map((item) => ({
            role: item.role,
            content: item.content,
          })),
          {
            role: 'user',
            content: `问题：${question}\n请给出适合数字展厅场景的回答，并把重点写清楚。`,
          },
        ],
      }),
    })

    if (!deepseekResponse.ok) {
      const errorText = await deepseekResponse.text()
      return json(res, 502, {
        error: 'DeepSeek request failed.',
        detail: errorText.slice(0, 500),
      })
    }

    const payload = (await deepseekResponse.json()) as {
      choices?: Array<{
        message?: {
          content?: string
        }
      }>
    }

    const answer = getStringValue(payload?.choices?.[0]?.message?.content)
    if (!answer) {
      return json(res, 502, { error: 'DeepSeek returned an empty answer.' })
    }

    return json(res, 200, {
      answer,
      references,
    })
  } catch (error) {
    return json(res, 500, {
      error: 'Unexpected server error.',
      detail: error instanceof Error ? error.message : 'Unknown error.',
    })
  }
}
