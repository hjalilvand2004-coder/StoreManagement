import { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { auth } from '../../api'
import { useApp } from '../../store/AppContext'

export default function LoginPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const redirect = params.get('redirect') || '/'
  const { login } = useApp()

  const [mode, setMode] = useState('login')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [family, setFamily] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      const data = mode === 'login'
        ? await auth.login({ phone, password })
        : await auth.register({ phone, password, name, family })
      login(data.access_token, data.user)
      navigate(redirect)
    } catch (err) { setError(err.message) } finally { setLoading(false) }
  }

  return (
    <div className="min-h-[calc(100vh-200px)] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        <div className="rounded-3xl p-8 shadow-xl bg-white">
          <div className="text-center mb-6">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg"
                 style={{ background: 'linear-gradient(135deg, #14b8a6, #0d9488)' }}>
              <svg className="w-9 h-9 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 2v20M2 12h20" /><circle cx="12" cy="12" r="10" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-slate-800">{mode === 'login' ? 'ورود به حساب' : 'ثبت‌نام'}</h1>
            <p className="text-sm text-slate-500 mt-1">به فروشگاه سلامت خوش آمدید</p>
          </div>

          <div className="flex gap-2 mb-6 bg-slate-100 p-1 rounded-xl">
            <button onClick={() => setMode('login')} className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${mode === 'login' ? 'bg-white text-teal-600 shadow' : 'text-slate-600'}`}>ورود</button>
            <button onClick={() => setMode('register')} className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${mode === 'register' ? 'bg-white text-teal-600 shadow' : 'text-slate-600'}`}>ثبت‌نام</button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">نام</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
                <div><label className="label">نام خانوادگی</label><input className="input" value={family} onChange={(e) => setFamily(e.target.value)} /></div>
              </div>
            )}
            <div>
              <label className="label">شماره موبایل <span className="text-red-500">*</span></label>
              <input type="tel" className="input persian-num" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09123456789" required pattern="09\d{9}" />
            </div>
            <div>
              <label className="label">رمز عبور <span className="text-red-500">*</span></label>
              <input type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="حداقل ۶ کاراکتر" required minLength={6} />
            </div>

            {error && <div className="bg-red-50 border-r-4 border-red-500 text-red-700 px-4 py-2 rounded-xl text-sm">⚠️ {error}</div>}

            <button type="submit" disabled={loading} className="btn-primary w-full justify-center">
              {loading ? <><span className="spinner"></span>صبر کنید...</> : (mode === 'login' ? 'ورود' : 'ثبت‌نام')}
            </button>
          </form>

          {mode === 'login' && (
            <div className="mt-6 p-4 bg-teal-50 rounded-xl text-xs text-slate-600">
              <div className="font-bold mb-1">حساب‌های نمونه:</div>
              <div>👤 مشتری: 09120000002 / 123456</div>
              <div>⚙️ ادمین: 09120000001 / 123456</div>
              <div>🚚 پیک: 09120000004 / 123456</div>
              <div>💼 کارشناس فروش: 09120000005 / 123456</div>
            </div>
          )}

          <div className="mt-4 text-center text-sm">
            <Link to="/" className="text-slate-500 hover:text-teal-600">← بازگشت به فروشگاه</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
