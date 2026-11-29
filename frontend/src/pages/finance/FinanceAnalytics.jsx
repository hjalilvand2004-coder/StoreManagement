import { useState, useEffect } from 'react'
import { finance } from '../../api'

const SEV = {
  danger: { color: 'bg-rose-50 border-rose-200 text-rose-700', icon: '🚨', label: 'بحرانی' },
  warning: { color: 'bg-amber-50 border-amber-200 text-amber-700', icon: '⚠️', label: 'هشدار' },
  info: { color: 'bg-blue-50 border-blue-200 text-blue-700', icon: 'ℹ️', label: 'اطلاع' },
  success: { color: 'bg-emerald-50 border-emerald-200 text-emerald-700', icon: '✅', label: 'مثبت' },
}
const TYPE_LABEL = {
  growth: 'رشد غیرعادی هزینه', duplicate: 'مورد مشکوک به تکرار',
  cash_forecast: 'پیش‌بینی کسری نقدینگی', due: 'سررسید تعهد',
}

export default function FinanceAnalytics() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [filter, setFilter] = useState('all')

  const load = () => { setLoading(true); setErr(''); finance.analytics().then(setItems).catch((e) => setErr(e.message)).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [])

  const filtered = filter === 'all' ? items : items.filter((i) => i.severity === filter)
  const counts = {
    danger: items.filter((i) => i.severity === 'danger').length,
    warning: items.filter((i) => i.severity === 'warning').length,
    info: items.filter((i) => i.severity === 'info').length,
  }
  const byType = {}
  items.forEach((i) => { byType[i.type] = (byType[i.type] || 0) + 1 })

  if (err) return <div className="bg-rose-50 text-rose-600 p-4 rounded-xl text-sm">{err}</div>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800">🧠 تحلیل‌های هوشمند مالی</h1>
        <button onClick={load} className="btn btn-secondary !text-xs">↻ به‌روزرسانی</button>
      </div>
      <p className="text-sm text-slate-500 -mt-2">
        تحلیل‌های قاعده‌محور روی داده واقعی سامانه: تشخیص رشد غیرعادی هزینه، موارد مشکوک به ثبت تکراری، پیش‌بینی کسری نقدینگی و سررسید تعهدات اعضا — با فرض‌های شفاف.
      </p>

      {/* خلاصه */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <SummaryCard icon="🚨" label="بحرانی" value={counts.danger} color="rose" active={filter === 'danger'} onClick={() => setFilter(filter === 'danger' ? 'all' : 'danger')} />
        <SummaryCard icon="⚠️" label="هشدار" value={counts.warning} color="amber" active={filter === 'warning'} onClick={() => setFilter(filter === 'warning' ? 'all' : 'warning')} />
        <SummaryCard icon="ℹ️" label="اطلاع‌رسانی" value={counts.info} color="blue" active={filter === 'info'} onClick={() => setFilter(filter === 'info' ? 'all' : 'info')} />
        <SummaryCard icon="📊" label="کل تحلیل‌ها" value={items.length} color="indigo" active={filter === 'all'} onClick={() => setFilter('all')} />
      </div>

      {/* توزیع بر اساس نوع */}
      {Object.keys(byType).length > 0 && (
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-3 text-sm">توزیع بر اساس نوع تحلیل</h3>
          <div className="flex flex-wrap gap-2">
            {Object.entries(byType).map(([type, n]) => (
              <div key={type} className="bg-slate-50 px-3 py-1.5 rounded-lg text-xs">
                <span className="text-slate-500">{TYPE_LABEL[type] || type}:</span>{' '}
                <span className="font-bold text-slate-800 persian-num">{n}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* فهرست تحلیل‌ها */}
      {loading ? <div className="p-8 text-center text-slate-400">در حال تحلیل داده‌ها…</div> :
        filtered.length === 0 ? (
          <div className="card text-center py-10">
            <div className="text-4xl mb-2">{items.length === 0 ? '✨' : '🔍'}</div>
            <div className="text-slate-600 font-medium">{items.length === 0 ? 'هیچ مورد مشکوکی یافت نشد — وضعیت مالی سالم است' : 'موردی با این فیلتر یافت نشد'}</div>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((a, i) => {
              const s = SEV[a.severity] || SEV.info
              return (
                <div key={i} className={`card border-2 ${s.color}`}>
                  <div className="flex items-start gap-3">
                    <div className="text-2xl flex-shrink-0">{s.icon}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-bold text-sm">{a.title}</span>
                        <span className="text-[10px] bg-white/60 px-1.5 py-0.5 rounded">{TYPE_LABEL[a.type] || a.type}</span>
                        <span className="text-[10px] bg-white/60 px-1.5 py-0.5 rounded">{s.label}</span>
                      </div>
                      <p className="text-xs leading-6 opacity-90">{a.text}</p>
                      {a.refs && a.refs.length > 0 && (
                        <div className="mt-2 text-[11px] opacity-75">
                          <span className="font-bold">ارجاع:</span> {a.refs.join('، ')}
                        </div>
                      )}
                      {a.assumptions && (
                        <div className="mt-1 text-[11px] opacity-75">
                          <span className="font-bold">فرض:</span> {a.assumptions}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )
      }
    </div>
  )
}

function SummaryCard({ icon, label, value, color, active, onClick }) {
  const colors = {
    rose: 'border-rose-300 bg-rose-50 text-rose-700',
    amber: 'border-amber-300 bg-amber-50 text-amber-700',
    blue: 'border-blue-300 bg-blue-50 text-blue-700',
    indigo: 'border-indigo-300 bg-indigo-50 text-indigo-700',
  }
  return (
    <button onClick={onClick} className={`card !p-3 text-right transition-all border-2 ${active ? colors[color] : 'border-transparent'}`}>
      <div className="text-xl">{icon}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
      <div className="font-bold text-slate-800 text-lg persian-num">{value}</div>
    </button>
  )
}
