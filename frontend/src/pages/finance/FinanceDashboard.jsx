import { useState, useEffect } from 'react'
import { useOutletContext, Link } from 'react-router-dom'
import { finance } from '../../api'
import { rial, toman, formatJalali, formatJalaliLong, toFa } from './financeUtils'
import { Bar, Doughnut, Line } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, ArcElement } from 'chart.js'
ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, ArcElement)

export default function FinanceDashboard() {
  const { user } = useOutletContext()
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  const [an, setAn] = useState([])

  useEffect(() => {
    finance.dashboard().then(setData).catch((e) => setErr(e.message))
    finance.analytics().then(setAn).catch(() => {})
  }, [])

  if (err) return <div className="bg-rose-50 text-rose-600 p-4 rounded-xl text-sm">{err}</div>
  if (!data) return <div className="p-8 text-center text-slate-400">در حال بارگذاری داشبورد…</div>

  const pnl = data.pnl_year || {}
  const cashTotal = data.cash_total || 0
  const profit = pnl.profit || 0
  const profitMargin = pnl.total_revenue ? (profit / pnl.total_revenue * 100) : 0

  return (
    <div className="space-y-6">
      {/* خوش‌آمد */}
      <div className="card !bg-gradient-to-l !from-indigo-600 !to-purple-600 !text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">داشبورد امور مالی</h1>
            <p className="text-sm text-indigo-100 mt-1 persian-num">امروز: {data.today_jalali ? formatJalaliLong(data.today_jalali) : '—'} · {user?.full_name}</p>
          </div>
          <div className="text-left">
            <div className="text-xs text-indigo-100">سال مالی</div>
            <div className="text-lg font-bold persian-num">{data.fiscal?.label || '—'}</div>
            {data.fiscal?.closed && <span className="text-[10px] bg-rose-500 px-2 py-0.5 rounded-full">دوره بسته</span>}
          </div>
        </div>
      </div>

      {/* چیدمان دو ستونی: محتوا + ویجت هوشمند سمت چپ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* ستون اصلی (۲/۳) */}
        <div className="lg:col-span-2 space-y-4">
          {/* کارت‌های کلیدی */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard icon="💵" label="موجودی نقد و بانک" value={`${rial(cashTotal)} ر`} color="green" sub={data.cash_detail ? `${data.cash_detail.length} حساب` : ''} />
            <StatCard icon="📈" label="درآمد سال مالی" value={`${rial(pnl.total_revenue)} ر`} color="blue" />
            <StatCard icon="📉" label="هزینه سال مالی" value={`${rial(pnl.total_expense)} ر`} color="red" />
            <StatCard icon="💰" label="سود/زیان" value={`${rial(profit)} ر`} color={profit >= 0 ? 'teal' : 'red'} sub={`حاشیه ${profitMargin.toFixed(1)}٪`} />
          </div>

          {/* موجودی به تفکیک حساب */}
          {data.cash_detail && data.cash_detail.length > 0 && (
            <div className="card">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-slate-800 text-sm">موجودی نقد و بانک به تفکیک</h3>
                <Link to="/admin/finance/banks" className="text-xs text-indigo-600 hover:underline">مدیریت حساب‌ها ←</Link>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {data.cash_detail.map((c, i) => (
                  <div key={i} className="bg-slate-50 p-2.5 rounded-xl">
                    <div className="text-[10px] text-slate-500">{c.name || c.code}</div>
                    <div className="font-bold text-slate-800 text-sm mt-0.5 persian-num">{rial(c.amount || c.balance)} ریال</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* نمودارها */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.monthly && data.monthly.length > 0 && (
              <div className="card">
                <h3 className="font-bold text-slate-800 mb-3 text-sm">گردش ماهانه (۶ ماه اخیر)</h3>
                <div style={{ height: '220px' }}>
                  <Bar data={{
                    labels: data.monthly.map((m) => m.label || m.month),
                    datasets: [
                      { label: 'درآمد', data: data.monthly.map((m) => m.revenue || 0), backgroundColor: 'rgba(34,197,94,0.8)', borderRadius: 6 },
                      { label: 'هزینه', data: data.monthly.map((m) => m.expense || 0), backgroundColor: 'rgba(239,68,68,0.8)', borderRadius: 6 },
                    ]
                  }} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { font: { size: 11 } } } } }} />
                </div>
              </div>
            )}
            {data.categories && data.categories.length > 0 && (
              <div className="card">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-slate-800 text-sm">سهم هزینه‌ها</h3>
                  <Link to="/admin/finance/expense-drill" className="text-xs text-indigo-600 hover:underline">دریل‌داون ←</Link>
                </div>
                <div style={{ height: '220px' }}>
                  <Doughnut data={{
                    labels: data.categories.map((c) => c.name),
                    datasets: [{ data: data.categories.map((c) => c.amount), backgroundColor: ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#a855f7', '#14b8a6'] }]
                  }} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { font: { size: 10 } } } } }} />
                </div>
              </div>
            )}
          </div>

          {/* دریل‌داون سریع تأمین مالی */}
          {data.fundings && data.fundings.length > 0 && (
            <div className="card">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-slate-800 text-sm">پیشرفت وصول تأمین مالی</h3>
                <Link to="/admin/finance/funding" className="text-xs text-indigo-600 hover:underline">همه مصوبات ←</Link>
              </div>
              <div className="space-y-3">
                {data.fundings.slice(0, 5).map((f) => (
                  <div key={f.id}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-700">{f.title}</span>
                        <span className="text-slate-400 persian-num">{f.no}</span>
                        {f.due_date && <span className="text-[10px] text-slate-400">سررسید {formatJalali(f.due_date)}</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="persian-num text-slate-500">{rial(f.collected)} / {rial(f.amount)}</span>
                        <span className="font-bold persian-num text-indigo-600">{f.progress}٪</span>
                      </div>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${f.progress >= 100 ? 'bg-emerald-500' : f.progress >= 50 ? 'bg-indigo-500' : 'bg-amber-500'}`} style={{ width: `${f.progress}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* بدهی به فروشندگان + خدمات */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <MiniStat icon="🏷️" label="بدهی به فروشندگان" value={rial(data.unpaid_expenses)} color="rose" link="/admin/finance/expenses" />
            <MiniStat icon="🛠️" label="خدمات در انتظار" value={`${data.services?.pending_count || 0} مورد`} sub={rial(data.services?.pending_amount || 0)} color="amber" link="/admin/finance/services" />
            <MiniStat icon="✅" label="خدمات جبران‌شده" value={rial(data.services?.compensated_amount || 0)} color="emerald" link="/admin/finance/services" />
          </div>
        </div>

        {/* ویجت هوشمند سمت چپ (۱/۳) */}
        <div className="space-y-4">
          {/* زنگ هشدارهای هوشمند */}
          <SmartWidget title="هشدارهای هوشمند" icon="🧠" link="/admin/finance/analytics" badge={an.length}>
            {an.length === 0 ? (
              <div className="text-center py-4">
                <div className="text-2xl mb-1">✨</div>
                <div className="text-xs text-slate-400">هشداری نیست</div>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {an.slice(0, 5).map((a, i) => (
                  <div key={i} className={`p-2 rounded-lg text-[11px] leading-5 ${
                    a.severity === 'danger' ? 'bg-rose-50 text-rose-700' :
                    a.severity === 'warning' ? 'bg-amber-50 text-amber-700' : 'bg-blue-50 text-blue-700'
                  }`}>
                    <div className="font-bold">{a.title}</div>
                    <div className="opacity-80 line-clamp-2">{a.text}</div>
                  </div>
                ))}
                {an.length > 5 && <Link to="/admin/finance/analytics" className="block text-center text-[11px] text-indigo-600 hover:underline pt-1">+ {an.length - 5} مورد دیگر</Link>}
              </div>
            )}
          </SmartWidget>

          {/* مانده اعضا — سریع‌ترین بدهکاران */}
          {data.members && data.members.length > 0 && (
            <SmartWidget title="مانده تعهد اعضا" icon="👥" link="/admin/finance/settlement">
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {data.members.filter((m) => m.remaining > 0).sort((a, b) => b.remaining - a.remaining).slice(0, 5).map((m) => (
                  <div key={m.id} className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 truncate">{m.name}</span>
                    <span className="font-bold text-rose-600 persian-num flex-shrink-0">{rial(m.remaining)}</span>
                  </div>
                ))}
                {data.members.filter((m) => m.remaining > 0).length === 0 && <div className="text-center text-xs text-slate-400 py-2">همه تسویه‌اند ✓</div>}
              </div>
            </SmartWidget>
          )}

          {/* فعالیت اخیر */}
          <SmartWidget title="فعالیت اخیر" icon="📋" link="/admin/finance/audit">
            {data.recent_activity && data.recent_activity.length > 0 ? (
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {data.recent_activity.slice(0, 6).map((a, i) => (
                  <div key={i} className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-600 truncate">{a.text || a.action}</span>
                    <span className="text-slate-400 persian-num flex-shrink-0">{a.ts ? formatJalali(a.ts.slice(0, 10)) : ''}</span>
                  </div>
                ))}
              </div>
            ) : <div className="text-center text-xs text-slate-400 py-2">فعالیتی ثبت نشده</div>}
          </SmartWidget>

          {/* میانبرهای سریع */}
          <div className="card">
            <h3 className="font-bold text-slate-800 mb-3 text-sm">⚡ دسترسی سریع</h3>
            <div className="grid grid-cols-2 gap-2">
              <QuickLink to="/admin/finance/vouchers" icon="📒" label="ثبت سند" />
              <QuickLink to="/admin/finance/expenses" icon="💸" label="ثبت هزینه" />
              <QuickLink to="/admin/finance/trial" icon="⚖️" label="تراز آزمایشی" />
              <QuickLink to="/admin/finance/assistant" icon="🤖" label="دستیار" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function StatCard({ icon, label, value, color, sub }) {
  const colors = { green: 'text-emerald-600 bg-emerald-50', blue: 'text-blue-600 bg-blue-50', red: 'text-rose-600 bg-rose-50', teal: 'text-teal-600 bg-teal-50', purple: 'text-purple-600 bg-purple-50' }
  return (
    <div className="card !p-3">
      <div className="flex items-center justify-between mb-1">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg ${colors[color] || colors.blue}`}>{icon}</div>
        {sub && <span className="text-[10px] text-slate-400 persian-num">{sub}</span>}
      </div>
      <div className="text-[11px] text-slate-500">{label}</div>
      <div className="font-bold text-slate-800 text-sm mt-0.5 persian-num">{value}</div>
    </div>
  )
}

function MiniStat({ icon, label, value, sub, color, link }) {
  const colors = { rose: 'text-rose-600', amber: 'text-amber-600', emerald: 'text-emerald-600' }
  return (
    <Link to={link} className="card !p-3 hover:!shadow-md transition-shadow">
      <div className="flex items-center gap-2 mb-1">
        <span className="text-lg">{icon}</span>
        <span className="text-[11px] text-slate-500">{label}</span>
      </div>
      <div className={`font-bold text-sm persian-num ${colors[color]}`}>{value}</div>
      {sub && <div className="text-[10px] text-slate-400 persian-num mt-0.5">{sub} ریال</div>}
    </Link>
  )
}

function SmartWidget({ title, icon, link, badge, children }) {
  return (
    <div className="card">
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
        <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5"><span>{icon}</span>{title}</h3>
        <div className="flex items-center gap-2">
          {badge > 0 && <span className="badge badge-rose text-[10px] persian-num">{toFa(badge)}</span>}
          {link && <Link to={link} className="text-[11px] text-indigo-600 hover:underline">بیشتر ←</Link>}
        </div>
      </div>
      {children}
    </div>
  )
}

function QuickLink({ to, icon, label }) {
  return (
    <Link to={to} className="bg-slate-50 hover:bg-indigo-50 p-2.5 rounded-xl text-center transition-colors">
      <div className="text-xl mb-0.5">{icon}</div>
      <div className="text-[11px] font-medium text-slate-700">{label}</div>
    </Link>
  )
}
