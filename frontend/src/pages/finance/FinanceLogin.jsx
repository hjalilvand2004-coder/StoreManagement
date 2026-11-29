import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { finance } from '../../api'

export default function FinanceLogin() {
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('123456')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => { if (finance.getToken()) navigate('/admin/finance', { replace: true }) }, [])

  const submit = async (e) => {
    e.preventDefault()
    setErr(''); setLoading(true)
    try {
      await finance.login({ username, password })
      const from = location.state?.from || '/admin/finance'
      navigate(from, { replace: true })
    } catch (e2) { setErr(e2.message) }
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'linear-gradient(135deg, #1e293b, #312e81)' }}>
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8">
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-3xl mb-3" style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}>💼</div>
          <h1 className="text-xl font-bold text-slate-800">ورود به امور مالی</h1>
          <p className="text-sm text-slate-500 mt-1">حسابداری دوطرفه و مدیریت مالی</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">نام کاربری</label>
            <input className="input" value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">رمز عبور</label>
            <input type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          {err && <div className="bg-rose-50 text-rose-600 text-sm p-3 rounded-xl">{err}</div>}
          <button type="submit" disabled={loading} className="btn btn-primary w-full !bg-indigo-600">
            {loading ? 'در حال ورود…' : 'ورود'}
          </button>
        </form>
        <div className="mt-5 p-3 bg-slate-50 rounded-xl text-xs text-slate-600">
          <div className="font-bold mb-1">👤 کاربران نمونه (رمز: 123456):</div>
          <div className="grid grid-cols-2 gap-1 persian-num">
            <span>admin — مدیر</span><span>finance — مدیر مالی</span>
            <span>acc — حسابدار</span><span>ceo — مدیرعامل</span>
          </div>
        </div>
        <button onClick={() => navigate('/admin')} className="mt-4 text-xs text-slate-400 hover:text-slate-600 w-full text-center">← بازگشت به پنل مدیریت فروشگاه</button>
      </div>
    </div>
  )
}
