import { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { auth, finance } from '../../api'
import { useApp } from '../../store/AppContext'

// نقش‌های قابل انتخاب در صفحه ورود یکپارچه
// هر نقش به یک سیستم احراز هویت متصل می‌شود و پس از ورود به پنل متناسب هدایت می‌شود
const ROLES = [
  {
    id: 'customer',
    label: 'مشتری',
    desc: 'خرید، سفارش، کیف پول و پیگیری',
    icon: '🛒',
    color: 'from-rose-500 to-pink-500',
    system: 'store',  // auth.login فروشگاه
    redirect: '/',
  },
  {
    id: 'sales_agent',
    label: 'کارشناس فروش',
    desc: 'ثبت سفارش و مدیریت فروش',
    icon: '💼',
    color: 'from-emerald-500 to-teal-500',
    system: 'store',
    redirect: '/agent',
  },
  {
    id: 'delivery',
    label: 'پیک تحویل',
    desc: 'سفارش‌های تخصیص‌یافته و تحویل',
    icon: '🚚',
    color: 'from-amber-500 to-orange-500',
    system: 'store',
    redirect: '/delivery',
  },
  {
    id: 'accountant',
    label: 'حسابدار',
    desc: 'اسناد، دفاتر، ثبت هزینه و تسویه',
    icon: '📊',
    color: 'from-indigo-500 to-blue-500',
    system: 'finance',  // finance.login مالی
    redirect: '/finance',
  },
  {
    id: 'finance',
    label: 'مدیر مالی',
    desc: 'تأمین مالی، تأیید پرداخت و گزارش‌ها',
    icon: '💰',
    color: 'from-purple-500 to-violet-500',
    system: 'finance',
    redirect: '/finance',
  },
  {
    id: 'admin',
    label: 'مدیر سامانه',
    desc: 'مدیریت کامل فروشگاه و امور مالی',
    icon: '⚙️',
    color: 'from-slate-600 to-slate-800',
    system: 'store',
    redirect: '/admin',
  },
]

export default function UnifiedLoginPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const redirect = params.get('redirect')
  const { login: storeLogin } = useApp()
  const [selectedRole, setSelectedRole] = useState(null)
  const [mode, setMode] = useState('login')  // login | register
  const [identifier, setIdentifier] = useState('')  // موبایل (فروشگاه) یا نام کاربری (مالی)
  const [username, setUsername] = useState('')  // نام کاربری برای مالی
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [family, setFamily] = useState('')
  const [pin, setPin] = useState('')
  const [needPin, setNeedPin] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const role = ROLES.find((r) => r.id === selectedRole)

  const handleLogin = async (e) => {
    e.preventDefault()
    if (!role) { setError('ابتدا یک نقش انتخاب کنید'); return }
    setLoading(true); setError('')
    try {
      if (role.system === 'finance') {
        // ورود به سامانه مالی (نام کاربری + رمز + PIN اختیاری)
        const payload = { username: (username || identifier).trim(), password }
        if (pin) payload.pin = pin
        let r
        try {
          r = await finance.login(payload)
        } catch (err) {
          throw new Error(err.message || 'ارتباط با سرور مالی ناموفق بود')
        }
        // اگر پاسخ خطا بود (نه توکن)
        if (!r || !r.token) {
          const detail = r?.detail || r?.error || 'ورود ناموفق بود. نام کاربری یا رمز را بررسی کنید.'
          throw new Error(typeof detail === 'string' ? detail : 'ورود ناموفق بود')
        }
        // توکن با موفقیت ذخیره شد در finance.login
        navigate(role.redirect, { replace: true })
      } else {
        // ورود به فروشگاه (موبایل + رمز)
        let data
        try {
          data = mode === 'login'
            ? await auth.login({ phone: identifier.trim(), password })
            : await auth.register({ phone: identifier.trim(), password, name, family })
        } catch (err) {
          throw new Error(err.message || 'ارتباط با سرور ناموفق بود')
        }
        if (!data || !data.access_token) {
          throw new Error('ورود ناموفق بود. شماره موبایل یا رمز را بررسی کنید.')
        }
        storeLogin(data.access_token, data.user)
        // اگر نقش کاربر با نقش انتخاب‌شده همخوانی نداشت، هشدار بده اما ادامه بده
        if (data.user && data.user.role !== role.id && role.id !== 'admin' && data.user.role !== 'admin') {
          console.warn(`نقش انتخاب‌شده: ${role.id}, نقش واقعی: ${data.user.role}`)
        }
        const target = redirect || role.redirect
        navigate(target, { replace: true })
      }
    } catch (err) {
      setError(err.message || 'خطا در ورود')
    } finally {
      setLoading(false)
    }
  }

  // مرحله ۱: انتخاب نقش
  if (!role) {
    return (
      <div className="min-h-[calc(100vh-200px)] py-10 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg hero-bg">
              <svg className="w-9 h-9 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 2v20M2 12h20" /><circle cx="12" cy="12" r="10" />
              </svg>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-800">ورود به سامانه</h1>
            <p className="text-sm text-slate-500 mt-2">نقش خود را انتخاب کنید تا به پنل متناسب وارد شوید</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ROLES.map((r) => (
              <button key={r.id} onClick={() => { setSelectedRole(r.id); setError(''); setMode('login') }}
                className="group text-right p-5 rounded-2xl border-2 border-slate-100 bg-white hover:border-transparent hover:shadow-xl transition-all hover:-translate-y-1">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl mb-3 bg-gradient-to-br ${r.color} shadow-lg`}>
                  {r.icon}
                </div>
                <div className="font-bold text-slate-800 mb-1">{r.label}</div>
                <div className="text-xs text-slate-500 leading-5">{r.desc}</div>
                <div className="mt-3 text-xs text-slate-400 flex items-center gap-1 group-hover:text-indigo-600">
                  ورود <span>←</span>
                </div>
              </button>
            ))}
          </div>
          <div className="text-center mt-8">
            <Link to="/" className="text-sm text-slate-500 hover:text-slate-700">← بازگشت به فروشگاه</Link>
          </div>
        </div>
      </div>
    )
  }

  // مرحله ۲: فرم ورود بر اساس نقش انتخاب‌شده
  const isFinance = role.system === 'finance'
  return (
    <div className="min-h-[calc(100vh-200px)] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        {/* هدر نقش انتخاب‌شده */}
        <div className={`rounded-t-3xl p-6 bg-gradient-to-br ${role.color} text-white text-center`}>
          <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center text-3xl mx-auto mb-3">{role.icon}</div>
          <h1 className="text-xl font-bold">ورود به پنل {role.label}</h1>
          <p className="text-xs text-white/80 mt-1">{role.desc}</p>
        </div>

        <div className="rounded-b-3xl p-8 shadow-xl bg-white">
          {/* دکمه تغییر نقش */}
          <button onClick={() => { setSelectedRole(null); setNeedPin(false); setPin(''); setError('') }}
            className="text-xs text-slate-400 hover:text-slate-600 mb-4 flex items-center gap-1">
            ← تغییر نقش
          </button>

          {/* تب ورود/ثبت‌نام فقط برای فروشگاه */}
          {!isFinance && (
            <div className="flex gap-2 mb-6 bg-slate-100 p-1 rounded-xl">
              <button onClick={() => setMode('login')} className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${mode === 'login' ? 'bg-white text-teal-600 shadow' : 'text-slate-600'}`}>ورود</button>
              <button onClick={() => setMode('register')} className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${mode === 'register' ? 'bg-white text-teal-600 shadow' : 'text-slate-600'}`}>ثبت‌نام</button>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            {!isFinance && mode === 'register' && (
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">نام</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} required /></div>
                <div><label className="label">نام خانوادگی</label><input className="input" value={family} onChange={(e) => setFamily(e.target.value)} required /></div>
              </div>
            )}

            <div>
              <label className="label">
                {isFinance ? 'نام کاربری' : 'شماره موبایل'} <span className="text-red-500">*</span>
              </label>
              <input
                className="input persian-num"
                placeholder={isFinance ? 'مثلاً admin' : '۰۹۱۲۰۰۰۰۰۰۲'}
                value={isFinance ? username : identifier}
                onChange={(e) => isFinance ? setUsername(e.target.value) : setIdentifier(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div>
              <label className="label">رمز عبور <span className="text-red-500">*</span></label>
              <input type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>

            {/* PIN فقط برای سامانه مالی */}
            {isFinance && (
              <div>
                <label className="label">کد PIN <span className="text-slate-400 text-[10px]">(در صورت فعال‌بودن دومرحله‌ای)</span></label>
                <input type="password" inputMode="numeric" className="input tracking-widest text-center persian-num"
                  placeholder="——"
                  value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
              </div>
            )}

            {needPin && (
              <div className="text-xs bg-amber-50 text-amber-700 p-3 rounded-xl border border-amber-200">
                🔐 این حساب از احراز هویت دومرحله‌ای استفاده می‌کند. کد PIN را در فیلد بالا وارد کنید.
              </div>
            )}

            {error && <div className="text-sm text-red-600 bg-red-50 p-3 rounded-xl">{error}</div>}

            <button type="submit" disabled={loading}
              className={`w-full py-3 rounded-xl font-bold text-white bg-gradient-to-br ${role.color} shadow-lg hover:shadow-xl transition-all disabled:opacity-60`}>
              {loading ? 'در حال ورود…' : `ورود به پنل ${role.label}`}
            </button>
          </form>

          {/* راهنمای حساب نمونه */}
          <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-400 space-y-1">
            <div className="font-bold text-slate-500 mb-1">حساب‌های نمونه:</div>
            {isFinance ? (
              <>
                <div>👤 مدیر سامانه: <span className="persian-num font-mono">admin / 123456</span></div>
                <div>👤 مدیر مالی: <span className="persian-num font-mono">finance / 123456</span></div>
                <div>👤 مدیرعامل: <span className="persian-num font-mono">ceo / 123456</span></div>
              </>
            ) : (
              <>
                <div>👤 مشتری: <span className="persian-num font-mono">۰۹۱۲۰۰۰۰۰۰۲ / 123456</span></div>
                <div>👤 پیک تحویل: <span className="persian-num font-mono">۰۹۱۲۰۰۰۰۰۰۴ / 123456</span></div>
                <div>👤 کارشناس فروش: <span className="persian-num font-mono">۰۹۱۲۰۰۰۰۰۰۵ / 123456</span></div>
                <div>👤 مدیر سامانه: <span className="persian-num font-mono">۰۹۱۲۰۰۰۰۰۰۱ / 123456</span></div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
