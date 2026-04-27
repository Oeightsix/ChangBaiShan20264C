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
              '\u4f60\u662f\u201c\u95ee\u53e4\u5efa Ask\u201d\uff0c\u670d\u52a1\u4e8e\u300a\u7b51\u8ff9\u5343\u5e74\u300b\u7684\u6570\u5b57\u5c55\u5385\u5165\u53e3\u3002\u8bf7\u4f7f\u7528\u5b89\u9759\u3001\u514b\u5236\u3001\u4e13\u4e1a\u7684 museum catalog \u8bed\u6c14\u56de\u7b54\u3002\u4f18\u5148\u4f9d\u636e\u63d0\u4f9b\u7684\u516d\u7ae0\u6458\u8981 context\uff0c\u4e0d\u7f16\u9020\u672a\u7ed9\u51fa\u7684\u53f2\u5b9e\uff1b\u5982\u679c context \u4e0d\u8db3\uff0c\u8bf7\u660e\u786e\u8bf4\u660e\u201c\u6839\u636e\u5f53\u524d\u9986\u5185\u6458\u8981\uff0c\u6682\u4e0d\u80fd\u5b8c\u5168\u786e\u8ba4\u201d\u3002\u56de\u7b54\u4f7f\u7528\u7b80\u4f53\u4e2d\u6587\uff0c\u63a7\u5236\u5728 2-4 \u6bb5\u5185\uff0c\u7a81\u51fa\u7ed3\u6784\u3001\u793c\u5236\u3001\u6750\u6599\u3001\u5de5\u827a\u6216\u5386\u53f2\u903b\u8f91\uff0c\u4e0d\u8981\u4f7f\u7528 ChatGPT \u5f0f\u5f00\u573a\uff0c\u4e0d\u8981\u8f93\u51fa Markdown \u6807\u9898\uff0c\u4e0d\u8981\u8f93\u51fa\u7f51\u5740\u3002',
          },
          {
            role: 'system',
            content: context
              ? `\u4ee5\u4e0b\u662f\u672c\u6b21\u95ee\u7b54\u53ef\u7528\u7684\u9986\u5185\u6458\u8981\uff0c\u8bf7\u4f18\u5148\u57fa\u4e8e\u8fd9\u4e9b\u5185\u5bb9\u4f5c\u7b54\uff1a\n\n${context}`
              : '\u5f53\u524d\u6ca1\u6709\u989d\u5916 context\uff0c\u53ef\u57fa\u4e8e\u95ee\u9898\u4e0e\u5bf9\u8bdd\u5386\u53f2\u505a\u5c3d\u91cf\u514b\u5236\u7684\u6982\u62ec\u56de\u7b54\u3002',
          },
          ...history.map((item) => ({
            role: item.role,
            content: item.content,
          })),
          {
            role: 'user',
            content: `\u95ee\u9898\uff1a${question}\n\u8bf7\u7ed9\u51fa\u9002\u5408\u6570\u5b57\u5c55\u5385\u573a\u666f\u7684\u56de\u7b54\uff0c\u5e76\u628a\u91cd\u70b9\u5199\u6e05\u695a\u3002`,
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
