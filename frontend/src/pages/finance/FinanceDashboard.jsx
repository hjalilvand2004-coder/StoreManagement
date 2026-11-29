import { useState, useEffect } from 'react'
import { useOutletContext, Link } from 'react-router-dom'
import { finance } from '../../api'
import { rial, toman, formatJalali, formatJalaliLong, toFa } from './financeUtils'
import { Bar, Doughnut } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement } from 'chart.js'
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement)

export default function FinanceDashboard() {
  const { user } = useOutletContext()
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    finance.dashboard().then(setData).catch((e) => setErr(e.message))
  }, [])

  if (err) return <div className="bg-rose-50 text-rose-600 p-4 rounded-xl text-sm">{err}</div>
  if (!data) return <div className="p-8 text-center text-slate-400">در حال بارگذاری داشبورد…</div>

  const pnl = data.pnl_year || {}
  const cashTotal = data.cash_total || 0

  return (
    <div className="space-y-6">
      {/* خوش‌آمد */}
      <div className="card !bg-gradient-to-l !from-indigo-600 !to-purple-600 !text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">داشبورد امور مالی</h1>
            <p className="text-sm text-indigo-100 mt-1 persian-num">امروز: {data.today_jalali ? formatJalaliLong(data.today_jalali) : '—'}</p>
          </div>
          <div className="text-left">
            <div className="text-xs text-indigo-100">سال مالی</div>
            <div className="text-lg font-bold persian-num">{data.fiscal?.label || '—'}</div>
          </div>
        </div>
      </div>

      {/* کارت‌های کلیدی */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon="💵" label="موجودی نقد و بانک" value={`${rial(cashTotal)} ر`} color="green" />
        <StatCard icon="📈" label="درآمد سال مالی" value={`${rial(pnl.total_revenue)} ر`} color="blue" />
        <StatCard icon="📉" label="هزینه سال مالی" value={`${rial(pnl.total_expense)} ر`} color="red" />
        <StatCard icon="💰" label="سود/زیان" value={`${rial(pnl.profit)} ر`} color={pnl.profit >= 0 ? 'teal' : 'red'} />
      </div>

      {/* موجودی به تفکیک حساب */}
      {data.cash_detail && data.cash_detail.length > 0 && (
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-3">موجودی نقد و بانک به تفکیک</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {data.cash_detail.map((c, i) => (
              <div key={i} className="bg-slate-50 p-3 rounded-xl">
                <div className="text-xs text-slate-500">{c.name || c.code}</div>
                <div className="font-bold text-slate-800 text-sm mt-1 persian-num">{rial(c.balance)} ریال</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* نمودار ماهانه */}
        {data.monthly && data.monthly.length > 0 && (
          <div className="card">
            <h3 className="font-bold text-slate-800 mb-3">گردش ماهانه</h3>
            <div style={{ height: '240px' }}>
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

        {/* توزیع هزینه‌ها */}
        {data.categories && data.categories.length > 0 && (
          <div className="card">
            <h3 className="font-bold text-slate-800 mb-3">سهم هزینه‌ها</h3>
            <div style={{ height: '240px' }}>
              <Doughnut data={{
                labels: data.categories.map((c) => c.name),
                datasets: [{ data: data.categories.map((c) => c.amount), backgroundColor: ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#a855f7', '#14b8a6', '#ec4899'] }]
              }} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { font: { size: 10 } } } } }} />
            </div>
          </div>
        )}
      </div>

      {/* هشدارها و فعالیت اخیر */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-3">🔔 هشدارها</h3>
          {data.alerts && data.alerts.length > 0 ? (
            <div className="space-y-2">
              {data.alerts.slice(0, 6).map((a, i) => (
                <div key={i} className={`p-2.5 rounded-lg text-sm ${a.level === 'danger' ? 'bg-rose-50 text-rose-700' : a.level === 'warning' ? 'bg-amber-50 text-amber-700' : 'bg-blue-50 text-blue-700'}`}>
                  {a.icon || '•'} {a.text}
                </div>
              ))}
            </div>
          ) : <div className="text-sm text-slate-400">هشداری وجود ندارد</div>}
        </div>
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-3">📋 فعالیت اخیر</h3>
          {data.recent_activity && data.recent_activity.length > 0 ? (
            <div className="space-y-2">
              {data.recent_activity.slice(0, 6).map((a, i) => (
                <div key={i} className="flex items-center justify-between bg-slate-50 p-2.5 rounded-lg text-sm">
                  <span className="text-slate-700">{a.text || a.action}</span>
                  <span className="text-xs text-slate-400 persian-num">{a.ts ? formatJalali(a.ts.slice(0, 10)) : ''}</span>
                </div>
              ))}
            </div>
          ) : <div className="text-sm text-slate-400">فعالیتی ثبت نشده</div>}
        </div>
      </div>

      {/* میانبرها */}
      <div className="card">
        <h3 className="font-bold text-slate-800 mb-3">دسترسی سریع</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <QuickLink to="/admin/finance/vouchers" icon="📒" label="ثبت سند جدید" />
          <QuickLink to="/admin/finance/expenses" icon="💸" label="ثبت هزینه" />
          <QuickLink to="/admin/finance/trial" icon="⚖️" label="تراز آزمایشی" />
          <QuickLink to="/admin/finance/balance" icon="🏦" label="ترازنامه" />
        </div>
      </div>
    </div>
  )
}

function StatCard({ icon, label, value, color }) {
  const colors = { green: 'text-emerald-600 bg-emerald-50', blue: 'text-blue-600 bg-blue-50', red: 'text-rose-600 bg-rose-50', teal: 'text-teal-600 bg-teal-50', purple: 'text-purple-600 bg-purple-50' }
  return (
    <div className="card !p-4">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg mb-2 ${colors[color] || colors.blue}`}>{icon}</div>
      <div className="text-xs text-slate-500">{label}</div>
      <div className="font-bold text-slate-800 text-sm mt-1 persian-num">{value}</div>
    </div>
  )
}

function QuickLink({ to, icon, label }) {
  return (
    <Link to={to} className="bg-slate-50 hover:bg-indigo-50 p-3 rounded-xl text-center transition-colors">
      <div className="text-2xl mb-1">{icon}</div>
      <div className="text-xs font-medium text-slate-700">{label}</div>
    </Link>
  )
}
