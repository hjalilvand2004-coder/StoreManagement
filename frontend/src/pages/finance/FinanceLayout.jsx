import { useState, useEffect } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { finance } from '../../api'
import FinanceWidgets from './FinanceWidgets'

const NAV = [
  { to: '/admin/finance', label: 'داشبورد', icon: '📊', end: true },
  { to: '/admin/finance/assistant', label: 'دستیار هوشمند', icon: '🤖' },
  { to: '/admin/finance/analytics', label: 'تحلیل‌های هوشمند', icon: '🧠' },
  { to: '/admin/finance/expense-drill', label: 'دریل‌داون هزینه', icon: '🔍' },
  { to: '/admin/finance/vouchers', label: 'اسناد حسابداری', icon: '📒' },
  { to: '/admin/finance/journal', label: 'دفتر روزنامه', icon: '📔' },
  { to: '/admin/finance/ledgers', label: 'دفتر کل', icon: '📚' },
  { to: '/admin/finance/ledgers/tafsil', label: 'دفتر تفصیلی', icon: '📇' },
  { to: '/admin/finance/trial', label: 'تراز آزمایشی', icon: '⚖️' },
  { to: '/admin/finance/pnl', label: 'سود و زیان', icon: '📈' },
  { to: '/admin/finance/balance', label: 'ترازنامه', icon: '🏦' },
  { to: '/admin/finance/accounts', label: 'کدینگ حساب‌ها', icon: '🔢' },
  { to: '/admin/finance/members', label: 'اعضا/شرکا', icon: '👥' },
  { to: '/admin/finance/settlement', label: 'تسویه اعضا', icon: '📋' },
  { to: '/admin/finance/expenses', label: 'هزینه‌ها', icon: '💸' },
  { to: '/admin/finance/funding', label: 'تأمین مالی', icon: '💰' },
  { to: '/admin/finance/payments', label: 'پرداخت‌ها', icon: '🔄' },
  { to: '/admin/finance/wallet', label: 'کیف پول', icon: '👛' },
  { to: '/admin/finance/services', label: 'خدمات اعضا', icon: '🛠️' },
  { to: '/admin/finance/banks', label: 'بانک‌ها/صندوق', icon: '🏛️' },
  { to: '/admin/finance/profiles', label: 'پروفایل‌ها', icon: '👥' },
  { to: '/admin/finance/audit', label: 'ردپای حسابرسی', icon: '🔍' },
  { to: '/admin/finance/settings', label: 'تنظیمات مالی', icon: '⚙️' },
]

export default function FinanceLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [user, setUser] = useState(null)

  useEffect(() => {
    if (!finance.getToken()) {
      navigate('/admin/finance/login', { replace: true, state: { from: location.pathname } })
      return
    }
    finance.me().then(setUser).catch(() => {
      finance.logout()
      navigate('/admin/finance/login', { replace: true, state: { from: location.pathname } })
    })
  }, [])

  if (!user) return <div className="p-8 text-center text-slate-400">در حال بارگذاری…</div>

  const logout = () => { finance.logout(); navigate('/admin/finance/login') }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* سایدبار */}
      <aside className={`fixed md:sticky top-0 right-0 z-40 h-screen w-60 flex-shrink-0 transform transition-transform duration-300 overflow-y-auto ${open ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}`}
        style={{ background: 'linear-gradient(180deg, #1e293b, #312e81)' }}>
        <div className="p-4 border-b border-white/5">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}>💼</div>
            <div>
              <div className="font-bold text-white text-sm">امور مالی</div>
              <div className="text-[10px] text-slate-400">حسابداری دوطرفه</div>
            </div>
          </div>
        </div>
        <nav className="p-2 space-y-0.5">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)}
              className={({ isActive }) => `block px-3 py-2 rounded-lg text-xs font-medium transition-all ${isActive ? 'bg-indigo-500 text-white' : 'text-slate-300 hover:bg-white/10'}`}>
              <span className="ml-1.5">{item.icon}</span>{item.label}
            </NavLink>
          ))}
          <button onClick={logout} className="block w-full text-right px-3 py-2 rounded-lg text-xs font-medium text-rose-300 hover:bg-rose-500/10 mt-3 border-t border-white/5 pt-3">
            ↩ خروج از حساب مالی
          </button>
        </nav>
      </aside>

      {/* محتوا */}
      <div className="flex-1 min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 py-3 sticky top-0 z-20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => setOpen(true)} className="md:hidden p-2 rounded-xl hover:bg-slate-100">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
              </button>
              <h2 className="text-base font-bold text-slate-800">
                {NAV.find((i) => location.pathname === i.to || (i.to !== '/admin/finance' && location.pathname.startsWith(i.to)))?.label || 'امور مالی'}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500 hidden md:block">{user.full_name}</span>
              <span className="badge badge-indigo">{user.role_label || user.role}</span>
            </div>
          </div>
        </header>
        <main className="p-4 md:p-6">
          <Outlet context={{ user }} />
        </main>
      </div>

      {/* ویجت شناور دستیار + مرکز وضعیت — در همه صفحات در دسترس */}
      <FinanceWidgets user={user} />
    </div>
  )
}
