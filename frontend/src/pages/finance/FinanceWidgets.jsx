import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { finance } from '../../api'

/**
 * ویجت شناور دستیار + مرکز وضعیت — در همه صفحات امور مالی در دسترس
 * (معادل Assistant.jsx و StatusCenter.jsx مالیار)
 *  - زنگ اعلان مرکز وضعیت: موارد نیازمند اقدام (هزینه/مصوبه/خدمت/شارژ/پرداخت در انتظار)
 *  - پنل گفتگوی شناور دستیار: chips + پرسش‌وپاسخ نقش‌محور
 */
export default function FinanceWidgets({ user }) {
  const [showAssistant, setShowAssistant] = useState(false)
  const [showStatus, setShowStatus] = useState(false)
  const [statusCount, setStatusCount] = useState(0)
  const [statusItems, setStatusItems] = useState([])
  const [ov, setOv] = useState(null)
  const navigate = useNavigate()

  // مرکز وضعیت — شمارش موارد نیازمند اقدام از داشبورد
  const loadStatus = async () => {
    try {
      const d = await finance.dashboard()
      const items = []
      // کارتابل تأییدها از دستیار
      const a = await finance.assistantOverview().catch(() => null)
      if (a && a.insights) {
        a.insights.forEach((i) => {
          if (i.severity === 'danger' || i.severity === 'warning') {
            items.push({ kind: i.id || i.type, severity: i.severity, title: i.title, text: i.text, actions: i.actions })
          }
        })
      }
      // هشدارهای نقدینگی و سررسید
      if (d.alerts) {
        d.alerts.forEach((al) => items.push({ kind: al.type, severity: al.severity, title: al.title, text: al.text, refs: al.refs }))
      }
      setStatusItems(items)
      setStatusCount(items.length)
    } catch (e) {}
  }
  useEffect(() => {
    if (!user) return
    loadStatus()
    const t = setInterval(loadStatus, 60000)  // به‌روزرسانی هر دقیقه
    return () => clearInterval(t)
  }, [user])

  // overview دستیار هنگام باز کردن
  useEffect(() => {
    if (showAssistant && !ov) finance.assistantOverview().then(setOv).catch(() => {})
  }, [showAssistant])

  // اگر کاربر عضو است، ویجت دستیار برای او هم فعال باشد اما مرکز وضعیت فقط برای کارکنان
  const isStaff = user && user.role !== 'member'

  return (
    <>
      {/* دکمه‌های شناور پایین چپ */}
      <div className="fixed bottom-4 left-4 z-50 flex flex-col gap-2">
        {isStaff && (
          <button onClick={() => { setShowStatus((s) => !s); setShowAssistant(false) }}
            className="relative w-12 h-12 rounded-full bg-white shadow-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-xl transition-all">
            🔔
            {statusCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center persian-num">
                {statusCount > 9 ? '۹+' : toFaSmall(statusCount)}
              </span>
            )}
          </button>
        )}
        <button onClick={() => { setShowAssistant((s) => !s); setShowStatus(false) }}
          className={`w-12 h-12 rounded-full shadow-lg flex items-center justify-center text-xl transition-all ${showAssistant ? 'bg-indigo-700 text-white' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}>
          🤖
        </button>
      </div>

      {/* پنل گفتگوی شناور دستیار */}
      {showAssistant && (
        <FloatingAssistant ov={ov} onClose={() => setShowAssistant(false)} />
      )}

      {/* مرکز وضعیت */}
      {showStatus && isStaff && (
        <StatusPanel items={statusItems} onClose={() => setShowStatus(false)} navigate={navigate} onRefresh={loadStatus} />
      )}
    </>
  )
}

// ----- پنل گفتگوی شناور دستیار -----
function FloatingAssistant({ ov, onClose }) {
  const [history, setHistory] = useState([])
  const [q, setQ] = useState('')
  const [asking, setAsking] = useState(false)
  const scrollRef = useRef(null)

  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight }, [history])

  const ask = async (text) => {
    const question = (text ?? q).trim()
    if (!question || asking) return
    setQ('')
    setHistory((h) => [...h, { role: 'user', text: question }])
    setAsking(true)
    try {
      const r = await finance.assistantAsk(question)
      setHistory((h) => [...h, { role: 'bot', text: r.answer }])
    } catch (e) {
      setHistory((h) => [...h, { role: 'bot', text: 'خطا: ' + e.message, error: true }])
    } finally { setAsking(false) }
  }

  return (
    <div className="fixed bottom-20 left-4 z-50 w-[92vw] max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden" style={{ height: 'min(70vh, 560px)' }}>
      {/* هدر */}
      <div className="bg-gradient-to-l from-indigo-600 to-purple-600 text-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">🤖</span>
          <div>
            <div className="font-bold text-sm">دستیار هوشمند</div>
            {ov && <div className="text-[10px] text-indigo-100">{ov.role_label}</div>}
          </div>
        </div>
        <button onClick={onClose} className="text-white/80 hover:text-white text-lg">✕</button>
      </div>

      {/* chips سوالات پیشنهادی */}
      {ov && ov.chips && (
        <div className="px-3 py-2 border-b border-slate-100 flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
          {ov.chips.map((c, i) => (
            <button key={i} onClick={() => ask(c)} disabled={asking}
              className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] px-2 py-0.5 rounded-full disabled:opacity-50">
              {c}
            </button>
          ))}
        </div>
      )}

      {/* تاریخچه چت */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2">
        {history.length === 0 && ov && (
          <div className="bg-slate-50 p-3 rounded-xl text-xs text-slate-600 leading-6">
            {ov.greeting}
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
  )
}

// ----- مرکز وضعیت -----
function StatusPanel({ items, onClose, navigate, onRefresh }) {
  const sev = {
    danger: { color: 'bg-rose-50 border-rose-200 text-rose-700', icon: '🚨' },
    warning: { color: 'bg-amber-50 border-amber-200 text-amber-700', icon: '⚠️' },
    info: { color: 'bg-blue-50 border-blue-200 text-blue-700', icon: 'ℹ️' },
  }

  // مسیر پیشنهادی برای هر نوع مورد
  const routeFor = (kind) => {
    const map = {
      approvals: '/admin/finance/expenses', growth: '/admin/finance/analytics',
      duplicate: '/admin/finance/analytics', cash_forecast: '/admin/finance/analytics',
      due: '/admin/finance/settlement',
    }
    return map[kind] || '/admin/finance'
  }

  return (
    <div className="fixed bottom-20 left-4 z-50 w-[92vw] max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden" style={{ height: 'min(70vh, 560px)' }}>
      <div className="bg-gradient-to-l from-slate-700 to-slate-900 text-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">🔔</span>
          <div>
            <div className="font-bold text-sm">مرکز وضعیت</div>
            <div className="text-[10px] text-slate-300 persian-num">{items.length} مورد نیازمند اقدام</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onRefresh} className="text-white/80 hover:text-white text-sm">↻</button>
          <button onClick={onClose} className="text-white/80 hover:text-white text-lg">✕</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {items.length === 0 ? (
          <div className="text-center py-10">
            <div className="text-4xl mb-2">✨</div>
            <div className="text-slate-500 text-sm">همه چیز مرتب است — مورد نیازمند اقدامی وجود ندارد</div>
          </div>
        ) : (
          items.map((it, i) => {
            const s = sev[it.severity] || sev.info
            return (
              <div key={i} className={`p-2.5 rounded-xl border text-xs ${s.color}`}>
                <div className="flex items-start gap-2">
                  <span className="text-base flex-shrink-0">{s.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold mb-0.5">{it.title}</div>
                    <div className="leading-5 opacity-90">{it.text}</div>
                  </div>
                </div>
                <button onClick={() => { navigate(routeFor(it.kind)); onClose() }}
                  className="mt-1.5 text-[10px] bg-white/70 hover:bg-white px-2 py-0.5 rounded-md border border-current border-opacity-30">
                  مشاهده ←
                </button>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

function toFaSmall(n) {
  return String(n).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d])
}
