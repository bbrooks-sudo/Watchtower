'use client'
import { useState, useEffect, useRef } from 'react'
import { Card, Badge, Avatar, AiFlag } from '@/components/ui'
import { formatCurrency } from '@/lib/utils'

const SUGGESTIONS = [
  'Give me this week\'s summary',
  'Who billed the most?',
  'Show all flagged invoices',
  "Who hasn't submitted yet?",
  'Any rate ceiling violations?',
]

export default function ReportsClient() {
  const [reports, setReports] = useState<any[]>([])
  const [selected, setSelected] = useState<any>(null)
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([
    { role: 'assistant', content: "Hi — I've reviewed this week's reports. Ask me anything about submissions, flags, or billing patterns." },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const chatRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch('/api/reports').then(r => r.json()).then(d => setReports(d.reports || []))
  }, [])

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight
  }, [messages])

  const send = async (text?: string) => {
    const msg = text || input
    if (!msg.trim() || loading) return
    setInput('')
    const newMsgs = [...messages, { role: 'user', content: msg }]
    setMessages(newMsgs)
    setLoading(true)
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMsgs.map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content })) }),
      })
      const data = await res.json()
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply || 'Could not respond.' }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Error reaching AI. Please try again.' }])
    }
    setLoading(false)
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', height: 'calc(100vh - 52px)', overflow: 'hidden' }}>
      {/* Reports list */}
      <div style={{ borderRight: '0.5px solid #E0E8F0', display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#fff' }}>
        <div style={{ padding: '10px 14px', background: '#F7F6F2', borderBottom: '0.5px solid #E0E8F0', fontSize: 11, fontWeight: 600, color: '#0A2240' }}>
          Reports this week ({reports.length})
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: 10 }}>
          {reports.length === 0 && (
            <div style={{ padding: 24, textAlign: 'center', color: '#7A8FA6', fontSize: 12 }}>No reports this week yet</div>
          )}
          {reports.map((r: any) => (
            <div
              key={r.id}
              onClick={() => setSelected(selected?.id === r.id ? null : r)}
              style={{
                background: selected?.id === r.id ? '#E8F0F8' : '#fff',
                border: `0.5px solid ${selected?.id === r.id ? '#0F3460' : '#E0E8F0'}`,
                borderRadius: 8, padding: 10, marginBottom: 6, cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Avatar name={r.contractors?.users?.full_name || '?'} size={22} />
                  <span style={{ fontSize: 12, fontWeight: 600 }}>{r.contractors?.users?.full_name}</span>
                </div>
                <Badge variant={r.status === 'APPROVED' ? 'ok' : r.status === 'REVISION_REQUESTED' ? 'red' : 'warn'}>
                  {r.status === 'UNDER_REVIEW' ? '✦ review' : r.status.toLowerCase()}
                </Badge>
              </div>
              <div style={{ fontSize: 10, color: '#7A8FA6' }}>
                {r.hours_worked}h · {formatCurrency(r.invoices?.[0]?.amount || 0)}
              </div>
              {selected?.id === r.id && r.summary && (
                <div style={{ fontSize: 10, color: '#0A2240', marginTop: 6, lineHeight: 1.5, borderTop: '0.5px solid #E0E8F0', paddingTop: 6 }}>
                  {r.summary}
                </div>
              )}
              {selected?.id === r.id && r.ai_review && (
                <div style={{ fontSize: 10, color: '#8A5A00', background: '#FEF3CD', padding: '6px 8px', borderRadius: 5, marginTop: 6 }}>
                  ✦ {r.ai_review}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* AI chat */}
      <div style={{ display: 'flex', flexDirection: 'column', background: '#F7F6F2' }}>
        <div ref={chatRef} style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {messages.map((m, i) => (
            <div key={i}>
              {m.role === 'assistant' ? (
                <div style={{ display: 'flex', gap: 8 }}>
                  <div style={{ width: 28, height: 28, background: '#0F3460', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#E8A020', flexShrink: 0 }}>✦</div>
                  <div className="chat-bubble-ai">{m.content}</div>
                </div>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <div className="chat-bubble-user">{m.content}</div>
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div style={{ display: 'flex', gap: 8 }}>
              <div style={{ width: 28, height: 28, background: '#0F3460', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#E8A020' }}>✦</div>
              <div className="chat-bubble-ai" style={{ color: '#7A8FA6' }}>Thinking...</div>
            </div>
          )}
          {messages.length === 1 && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginLeft: 36 }}>
              {SUGGESTIONS.map(s => (
                <button key={s} onClick={() => send(s)} style={{ background: '#fff', border: '0.5px solid #E0E8F0', borderRadius: 16, padding: '5px 12px', fontSize: 11, color: '#0F3460', cursor: 'pointer', fontFamily: 'Inter, sans-serif', fontWeight: 500 }}>
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Input */}
        <div style={{ display: 'flex', gap: 8, padding: '12px 18px', borderTop: '0.5px solid #E0E8F0', background: '#fff' }}>
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
            placeholder="Ask about any report, contractor, or invoice..."
            style={{ flex: 1, border: '0.5px solid #E0E8F0', borderRadius: 22, padding: '9px 16px', fontSize: 13, background: '#F7F6F2', color: '#0A2240', fontFamily: 'Inter, sans-serif', outline: 'none' }}
          />
          <button onClick={() => send()} style={{ width: 38, height: 38, background: '#0F3460', color: '#fff', border: 'none', borderRadius: '50%', fontSize: 16, cursor: 'pointer' }}>→</button>
        </div>
      </div>
    </div>
  )
}
