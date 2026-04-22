import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  buildLocalMuseumAnswer,
  retrieveAncientArchContext,
  type AncientArchReferenceLink,
} from '../../content/askAncientArchKnowledge'
import { toModeRoute } from '../../utils/routeMode'

type AskRole = 'user' | 'assistant'

interface AskMessage {
  id: string
  role: AskRole
  content: string
  references?: AncientArchReferenceLink[]
}

const STORAGE_KEY = 'cbs.ask-ancient-arch.history.v1'
const PROMPT_SAMPLES = ['赵州桥为什么能保留这么久', '太和殿为什么会让人感到压迫', '民居为什么会因气候不同而变化']

function createMessage(role: AskRole, content: string, references?: AncientArchReferenceLink[]): AskMessage {
  return {
    id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    role,
    content,
    references,
  }
}

function parseStoredMessages(rawValue: string | null) {
  if (!rawValue) return []

  try {
    const parsed = JSON.parse(rawValue)
    if (!Array.isArray(parsed)) return []

    return parsed.filter((item): item is AskMessage => {
      return typeof item?.id === 'string' && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string'
    })
  } catch {
    return []
  }
}

export default function AskAncientArch({
  presentMode = false,
  showTrigger = true,
}: {
  presentMode?: boolean
  showTrigger?: boolean
}) {
  const navigate = useNavigate()
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const bodyRef = useRef<HTMLDivElement | null>(null)
  const messageRefs = useRef<Record<string, HTMLElement | null>>({})
  const scrollAnchorMessageIdRef = useRef<string | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [messages, setMessages] = useState<AskMessage[]>(() => {
    if (typeof window === 'undefined') return []
    return parseStoredMessages(window.localStorage.getItem(STORAGE_KEY))
  })

  const quickLinks = useMemo(() => {
    return PROMPT_SAMPLES
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages))
  }, [messages])

  useEffect(() => {
    if (!isOpen) return

    const frame = window.requestAnimationFrame(() => {
      textareaRef.current?.focus()
    })

    return () => window.cancelAnimationFrame(frame)
  }, [isOpen])

  useEffect(() => {
    const scrollContainer = bodyRef.current
    const messageId = scrollAnchorMessageIdRef.current
    if (!scrollContainer || !messageId) return

    const frame = window.requestAnimationFrame(() => {
      const anchor = messageRefs.current[messageId]
      if (!anchor) return

      scrollContainer.scrollTo({
        top: Math.max(anchor.offsetTop - 2, 0),
        behavior: 'smooth',
      })
      scrollAnchorMessageIdRef.current = null
    })

    return () => window.cancelAnimationFrame(frame)
  }, [messages])

  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setIsOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  const sendQuestion = async (questionText?: string) => {
    const question = (questionText ?? draft).trim()
    if (!question || isLoading) return

    const retrieval = retrieveAncientArchContext(question)
    const userMessage = createMessage('user', question)
    const requestHistory = [...messages, userMessage]
      .slice(-6)
      .map((message) => ({ role: message.role, content: message.content }))

    scrollAnchorMessageIdRef.current = userMessage.id
    setMessages((current) => [...current, userMessage])
    setDraft('')
    setIsLoading(true)
    setIsOpen(true)

    try {
      const response = await fetch('/api/ask-ancient-arch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question,
          context: retrieval.context,
          history: requestHistory,
          references: retrieval.references,
        }),
      })

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`)
      }

      const payload = await response.json()
      const answer = typeof payload?.answer === 'string' && payload.answer.trim() ? payload.answer.trim() : buildLocalMuseumAnswer(question, retrieval.chunks)
      const references = Array.isArray(payload?.references) && payload.references.length > 0 ? payload.references : retrieval.references

      setMessages((current) => [...current, createMessage('assistant', answer, references)])
    } catch {
      const fallbackAnswer = `${buildLocalMuseumAnswer(
        question,
        retrieval.chunks,
      )}\n\n当前部署环境尚未连通 DeepSeek 服务时，会先回退到“馆内摘要问答”模式。配置好服务端环境变量后，这里会自动切换为完整问答。`

      setMessages((current) => [...current, createMessage('assistant', fallbackAnswer, retrieval.references)])
    } finally {
      setIsLoading(false)
    }
  }

  if (!showTrigger) {
    return null
  }

  return (
    <>
      <button
        type="button"
        className={`ask-btn${isOpen ? ' open' : ''}`}
        onClick={() => setIsOpen((current) => !current)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls="ask-ancient-arch-panel"
      >
        问古建 <span>Ask</span>
      </button>

      <aside
        id="ask-ancient-arch-panel"
        className={`ask-drawer${isOpen ? ' open' : ''}`}
        role="dialog"
        aria-modal="false"
        aria-hidden={!isOpen}
      >
        <div className="ask-drawer__head">
          <div>
            <p className="t-over">Ask Ancient Architecture</p>
            <h2>问古建</h2>
            <p className="ask-drawer__sub">DeepSeek + 六章摘要检索增强</p>
          </div>
          <div className="ask-drawer__actions">
            <button
              type="button"
              className="ask-drawer__text-button"
              onClick={() => {
                setMessages([])
              }}
            >
              清空
            </button>
            <button type="button" className="ask-drawer__icon-button" onClick={() => setIsOpen(false)} aria-label="关闭问古建">
              ×
            </button>
          </div>
        </div>

        <div ref={bodyRef} className="ask-drawer__body">
          {messages.length === 0 ? (
            <div className="ask-empty">
              <p className="ask-empty__lead">从六章内容里直接追问结构、礼制、居住环境与营造技术。</p>
              <div className="ask-empty__samples">
                {quickLinks.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    className="ask-empty__sample"
                    onClick={() => {
                      void sendQuestion(sample)
                    }}
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((message) => (
              <article
                key={message.id}
                ref={(element) => {
                  messageRefs.current[message.id] = element
                }}
                className={`ask-msg ask-msg--${message.role}`}
              >
                <span className="ask-msg__meta">{message.role === 'user' ? '提问' : '馆内回答'}</span>
                <div className="ask-msg__bubble">
                  {message.content.split(/\n{2,}/).map((paragraph, index) => (
                    <p key={`${message.id}-${index}`}>{paragraph}</p>
                  ))}
                </div>

                {message.role === 'assistant' && message.references?.length ? (
                  <div className="ask-msg__refs">
                    <span className="ask-msg__refs-label">延伸阅读</span>
                    <div className="ask-msg__refs-list">
                      {message.references.map((reference) => (
                        <button
                          key={`${message.id}-${reference.chapterId}`}
                          type="button"
                          className="ask-msg__ref"
                          style={{ '--ask-accent': reference.accent } as React.CSSProperties}
                          onClick={() => {
                            navigate(toModeRoute(reference.route, presentMode))
                            setIsOpen(false)
                          }}
                        >
                          <strong>{reference.title}</strong>
                          <span>{reference.summary}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </article>
            ))
          )}

          {isLoading ? (
            <div className="ask-loading">
              <span className="ask-loading__dot" />
              <span>正在整理六章资料并生成回答…</span>
            </div>
          ) : null}
        </div>

        <div className="ask-drawer__composer">
          <textarea
            ref={textareaRef}
            className="ask-drawer__textarea"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="例如：赵州桥为什么能保留这么久？"
            rows={3}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                void sendQuestion()
              }
            }}
          />
          <button
            type="button"
            className="ask-drawer__submit"
            onClick={() => {
              void sendQuestion()
            }}
            disabled={isLoading || !draft.trim()}
          >
            发送
          </button>
        </div>
      </aside>
    </>
  )
}
