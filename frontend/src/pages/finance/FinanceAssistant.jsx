import { useState, useEffect, useRef } from 'react'
import { useOutletContext } from 'react-router-dom'
import { finance } from '../../api'
import { toFa } from './financeUtils'

export default function FinanceAssistant() {
  const { user } = useOutletContext()
  const [ov, setOv] = useState(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [history, setHistory] = useState([])  // [{role:'user'|'bot', text}]
  const [asking, setAsking] = useState(false)
  const scrollRef = useRef(null)

  const load = () => { finance.assistantOverview().then(setOv).catch((e) => setErr(e.message)) }
  useEffect(() => { load() }, [])
  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight }, [history])

  const ask = async (text) => {
    const question = (text ?? q).trim()
    if (!question || asking) return
    setQ('')
    setHistory((h) => [...h, { role: 'user', text: question }])
    setAsking(true)
    try {
      const r = await finance.assistantAsk(question)
      setHistory((h) => [...h, { role: 'bot', text: r.answer, refs: r.refs, insights: r.insights }])
    } catch (e) {
      setHistory((h) => [...h, { role: 'bot', text: 'خطا: ' + e.message, error: true }])
    } finally { setAsking(false) }
  }

  if (err) return <div className="bg-rose-50 text-rose-600 p-4 rounded-xl text-sm">{err}</div>
  if (!ov) return <div className="p-8 text-center text-slate-400">در حال بارگذاری دستیار…</div>

  const sevColor = { danger: 'bg-rose-50 border-rose-200 text-rose-700', warning: 'bg-amber-50 border-amber-200 text-amber-700', info: 'bg-blue-50 border-blue-200 text-blue-700', success: 'bg-emerald-50 border-emerald-200 text-emerald-700' }

  return (
    <div className="space-y-4">
      {/* هدر دستیار */}
      <div className="card !bg-gradient-to-l !from-indigo-600 !to-purple-700 !text-white">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center text-2xl">🤖</div>
          <div className="flex-1">
            <h1 className="text-lg font-bold">دستیار هوشمند مالی</h1>
            <p className="text-xs text-indigo-100">{ov.greeting}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* ستون چپ: راهنما نقش + آمار */}
        <div className="space-y-4">
          <div className="card">
            <h3 className="font-bold text-slate-800 mb-2 flex items-center gap-2">👤 نقش شما</h3>
            <div className="text-sm text-indigo-600 font-bold mb-2">{ov.role_label}</div>
            <p className="text-xs text-slate-600 leading-6">{ov.role_guide}</p>
          </div>
          {ov.stats && ov.stats.length > 0 && (
            <div className="card">
              <h3 className="font-bold text-slate-800 mb-3">📊 شاخص‌های کلیدی</h3>
              <div className="grid grid-cols-2 gap-2">
                {ov.stats.map((s, i) => (
                  <div key={i} className="bg-slate-50 p-2.5 rounded-xl">
                    <div className="text-[11px] text-slate-500">{s.label}</div>
                    <div className="font-bold text-slate-800 text-sm mt-0.5 persian-num">{s.value}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ستون وسط: بینش‌ها */}
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-3">💡 تحلیل‌ها و راهنمایی‌ها</h3>
          {ov.insights && ov.insights.length > 0 ? (
            <div className="space-y-2">
              {ov.insights.map((ins, i) => (
                <div key={i} className={`p-3 rounded-xl border text-xs ${sevColor[ins.severity] || sevColor.info}`}>
                  <div className="font-bold mb-1">{ins.title}</div>
                  <div className="leading-6 opacity-90">{ins.text}</div>
                  {ins.actions && ins.actions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {ins.actions.map((a, j) => (
                        <button key={j} onClick={() => ask(a.prompt || a.text)}
                          className="bg-white/70 hover:bg-white px-2 py-1 rounded-md text-[11px] font-medium border border-current border-opacity-30">
                          {a.text}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : <div className="text-sm text-slate-400 py-4 text-center">تحلیل خاصی در حال حاضر نیست</div>}
          <div className="mt-3 pt-3 border-t border-slate-100 text-[10px] text-slate-400 leading-5">{ov.disclaimer}</div>
        </div>

        {/* ستون راست: چت */}
        <div className="card !p-0 flex flex-col" style={{ minHeight: '420px' }}>
          <div className="px-4 py-3 border-b border-slate-100">
            <h3 className="font-bold text-slate-800 text-sm">💬 پرسش از دستیار</h3>
          </div>
          {/* chips */}
          <div className="px-3 py-2 border-b border-slate-50 flex flex-wrap gap-1.5">
            {ov.chips && ov.chips.map((c, i) => (
              <button key={i} onClick={() => ask(c)} disabled={asking}
                className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] px-2 py-1 rounded-full transition-colors disabled:opacity-50">
                {c}
              </button>
            ))}
          </div>
          {/* تاریخچه چت */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {history.length === 0 && (
              <div className="text-center text-slate-400 text-xs py-8">
                سوال خود را بپرسید یا روی یکی از سوالات پیشنهادی بالا کلیک کنید
              </div>
            )}
            {history.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-start' : 'justify-end'}`}>
                <div className={`max-w-[85%] p-2.5 rounded-2xl text-xs leading-6 ${
                  m.role === 'user'
                    ? 'bg-indigo-600 text-white rounded-bl-sm'
                    : m.error ? 'bg-rose-50 text-rose-700 rounded-br-sm' : 'bg-slate-100 text-slate-700 rounded-br-sm'
                }`}>
                  <div className="whitespace-pre-wrap">{m.text}</div>
                  {m.refs && m.refs.length > 0 && (
                    <div className="mt-1.5 pt-1.5 border-t border-current border-opacity-20 text-[10px] opacity-80">
                      ارجاع: {m.refs.join('، ')}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {asking && <div className="text-center text-slate-400 text-xs animate-pulse">در حال تفکر…</div>}
          </div>
          {/* ورودی */}
          <div className="p-2 border-t border-slate-100 flex gap-2">
            <input
              className="input !text-xs !py-2 flex-1"
              placeholder="سوال خود را بنویسید…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') ask() }}
              disabled={asking}
            />
            <button onClick={() => ask()} disabled={asking || !q.trim()}
              className="btn btn-primary !bg-indigo-600 !text-xs !px-3 disabled:opacity-50">
              ارسال
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
