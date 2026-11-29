import { useState, useEffect } from 'react'
import { Routes, Route, Link, useNavigate } from 'react-router-dom'
import { auth, orders, wallet, reports } from '../../api'
import { formatNumber, formatDate, ORDER_STATUS } from '../../utils'
import { useApp } from '../../store/AppContext'
import { Loading, EmptyState } from '../../components/Loading'

export default function AccountLayout() {
  const { user, loading } = useApp()
  const navigate = useNavigate()
  useEffect(() => { if (!loading && !user) navigate('/login?redirect=/account') }, [user, loading])
  if (loading) return <Loading />
  if (!user) return null

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
      <aside className="md:col-span-1">
        <div className="card !p-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold text-lg"
                 style={{ background: 'linear-gradient(135deg, #14b8a6, #0d9488)' }}>
              {(user.name || user.phone)[0]}
            </div>
            <div className="min-w-0">
              <div className="font-bold text-slate-800 truncate">{user.name} {user.family}</div>
              <div className="text-xs text-slate-500 persian-num">{user.phone}</div>
            </div>
          </div>
          <nav className="space-y-1">
            <Link to="/account" className="block px-3 py-2 rounded-xl text-sm text-slate-700 hover:bg-slate-100">📊 داشبورد</Link>
            <Link to="/account/orders" className="block px-3 py-2 rounded-xl text-sm text-slate-700 hover:bg-slate-100">📦 سفارش‌های من</Link>
            <Link to="/account/addresses" className="block px-3 py-2 rounded-xl text-sm text-slate-700 hover:bg-slate-100">📍 آدرس‌ها</Link>
            <Link to="/account/wallet" className="block px-3 py-2 rounded-xl text-sm text-slate-700 hover:bg-slate-100">💰 کیف پول</Link>
            <Link to="/account/profile" className="block px-3 py-2 rounded-xl text-sm text-slate-700 hover:bg-slate-100">👤 پروفایل</Link>
          </nav>
        </div>
      </aside>
      <div className="md:col-span-3">
        <Routes>
          <Route index element={<DashboardTab />} />
          <Route path="orders" element={<OrdersTab />} />
          <Route path="addresses" element={<AddressesTab />} />
          <Route path="wallet" element={<WalletTab />} />
          <Route path="profile" element={<ProfileTab />} />
        </Routes>
      </div>
    </div>
  )
}

function DashboardTab() {
  const [data, setData] = useState(null)
  useEffect(() => { reports.customer().then(setData) }, [])
  if (!data) return <Loading />
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800 mb-4">داشبورد</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="stat-card stat-card-teal"><div className="stat-icon stat-icon-teal">📦</div><div className="stat-label">کل سفارش‌ها</div><div className="stat-value text-xl persian-num">{formatNumber(data.total_orders)}</div></div>
        <div className="stat-card stat-card-gold"><div className="stat-icon stat-icon-gold">⏳</div><div className="stat-label">در انتظار</div><div className="stat-value text-xl persian-num">{formatNumber(data.pending)}</div></div>
        <div className="stat-card stat-card-purple"><div className="stat-icon stat-icon-purple">🚚</div><div className="stat-label">در حال انجام</div><div className="stat-value text-xl persian-num">{formatNumber(data.in_progress)}</div></div>
        <div className="stat-card stat-card-green"><div className="stat-icon stat-icon-green">✅</div><div className="stat-label">تحویل شده</div><div className="stat-value text-xl persian-num">{formatNumber(data.delivered)}</div></div>
      </div>
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-slate-800">موجودی کیف پول</h3>
          <span className="text-2xl font-bold text-emerald-600 persian-num">{formatNumber(data.wallet_balance)} ریال</span>
        </div>
        <Link to="/account/wallet" className="btn-secondary !text-xs">شارژ کیف پول</Link>
      </div>
      <div className="card mt-4">
        <h3 className="font-bold text-slate-800 mb-3">سفارش‌های اخیر</h3>
        {data.recent_orders && data.recent_orders.length > 0 ? (
          <div className="space-y-2">
            {data.recent_orders.map((o) => (
              <Link key={o.id} to="/account/orders" className="block bg-slate-50 hover:bg-slate-100 p-3 rounded-xl">
                <div className="flex items-center justify-between">
                  <div><div className="font-bold text-sm persian-num">{o.order_number}</div><div className="text-xs text-slate-500 persian-num">{formatDate(o.created_at)}</div></div>
                  <div className="flex items-center gap-2"><span className={`badge status-${o.status}`}>{o.status_label}</span><span className="font-bold text-teal-600 text-sm persian-num">{formatNumber(o.total)} ریال</span></div>
                </div>
              </Link>
            ))}
          </div>
        ) : <EmptyState message="هنوز سفارشی ثبت نکرده‌اید" icon="📦" />}
      </div>
    </div>
  )
}

function OrdersTab() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  useEffect(() => { orders.myOrders({ page: 1, page_size: 50 }).then(setOrders).finally(() => setLoading(false)) }, [])
  if (loading) return <Loading />
  if (selected) {
    return (
      <div>
        <button onClick={() => setSelected(null)} className="btn-secondary mb-4">→ بازگشت</button>
        <h1 className="text-2xl font-bold text-slate-800 mb-2">سفارش {selected.order_number}</h1>
        <div className="text-sm text-slate-500 persian-num mb-4">{formatDate(selected.created_at)}</div>
        <div className="card mb-4">
          <h3 className="font-bold text-slate-800 mb-3">مراحل سفارش</h3>
          <div className="flex justify-between">
            {Object.entries(ORDER_STATUS).slice(0, 6).map(([code, info]) => {
              const statusOrder = ['pending', 'confirmed', 'processing', 'shipping', 'delivered']
              const isCurrent = statusOrder.indexOf(selected.status) >= statusOrder.indexOf(code)
              return (
                <div key={code} className="flex-1 text-center">
                  <div className={`w-10 h-10 rounded-full mx-auto flex items-center justify-center text-lg ${isCurrent ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}>{info.icon}</div>
                  <div className={`text-[10px] mt-1 ${isCurrent ? 'font-bold text-slate-700' : 'text-slate-400'}`}>{info.label}</div>
                </div>
              )
            })}
          </div>
        </div>
        <div className="card mb-4">
          <h3 className="font-bold text-slate-800 mb-3">اقلام سفارش</h3>
          <div className="space-y-2">
            {selected.items.map((item) => (
              <div key={item.id} className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl">
                <div className="product-image !w-14 !h-14 flex-shrink-0">{item.product_image}</div>
                <div className="flex-1">
                  <div className="font-bold text-sm text-slate-800">{item.product_name}</div>
                  <div className="text-xs text-slate-500 persian-num">{item.quantity} × {formatNumber(item.unit_price)}</div>
                </div>
                <div className="font-bold text-teal-600 text-sm persian-num">{formatNumber(item.total_price)}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-3">خلاصه پرداخت</h3>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between"><span>جمع کالاها:</span><span className="persian-num font-bold">{formatNumber(selected.subtotal)}</span></div>
            <div className="flex justify-between"><span>تخفیف:</span><span className="persian-num font-bold text-emerald-600">{formatNumber(selected.discount)}</span></div>
            <div className="flex justify-between"><span>هزینه ارسال:</span><span className="persian-num font-bold">{formatNumber(selected.shipping_cost)}</span></div>
            <div className="flex justify-between pt-2 border-t border-slate-100"><span className="font-bold">مبلغ کل:</span><span className="font-bold text-teal-600 text-lg persian-num">{formatNumber(selected.total)} ریال</span></div>
          </div>
        </div>
      </div>
    )
  }
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800 mb-4">سفارش‌های من</h1>
      {orders.length === 0 ? <EmptyState message="سفارشی ثبت نکرده‌اید" icon="📦" /> : (
        <div className="space-y-3">
          {orders.map((o) => (
            <div key={o.id} className="card !p-4 cursor-pointer hover:bg-slate-50" onClick={() => setSelected(o)}>
              <div className="flex items-center justify-between mb-2">
                <div><div className="font-bold text-slate-800 persian-num">{o.order_number}</div><div className="text-xs text-slate-500 persian-num">{formatDate(o.created_at)}</div></div>
                <span className={`badge status-${o.status}`}>{o.status_label}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <div className="text-slate-600">{o.items_count} کالا</div>
                <div className="font-bold text-teal-600 persian-num">{formatNumber(o.total)} ریال</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function AddressesTab() {
  const [addresses, setAddresses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', province: '', city: '', address: '', postal_code: '', phone: '' })
  const load = () => { setLoading(true); auth.listAddresses().then(setAddresses).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [])
  const submit = async (e) => {
    e.preventDefault()
    try { await auth.addAddress(form); setForm({ title: '', province: '', city: '', address: '', postal_code: '', phone: '' }); setShowForm(false); load() }
    catch (err) { alert('خطا: ' + err.message) }
  }
  if (loading) return <Loading />
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-slate-800">آدرس‌های من</h1>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary !text-xs">+ آدرس جدید</button>
      </div>
      {showForm && (
        <form onSubmit={submit} className="card mb-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          <input className="input" placeholder="عنوان" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <input className="input" placeholder="استان" value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} />
          <input className="input" placeholder="شهر" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          <input className="input" placeholder="کد پستی" value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} />
          <textarea className="input md:col-span-2" rows={2} placeholder="آدرس کامل" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required />
          <input className="input" placeholder="تلفن" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <div className="md:col-span-2 flex gap-2"><button type="submit" className="btn-primary">ذخیره</button><button type="button" onClick={() => setShowForm(false)} className="btn-secondary">انصراف</button></div>
        </form>
      )}
      {addresses.length === 0 ? <EmptyState message="آدرسی ثبت نکرده‌اید" icon="📍" /> : (
        <div className="space-y-3">
          {addresses.map((a) => (
            <div key={a.id} className="card !p-4 flex justify-between items-start">
              <div>
                <div className="font-bold text-slate-800">{a.title} {a.is_default && <span className="badge badge-teal">پیش‌فرض</span>}</div>
                <div className="text-sm text-slate-600 mt-1">{a.province} - {a.city}</div>
                <div className="text-sm text-slate-600">{a.address}</div>
                <div className="text-xs text-slate-500 persian-num mt-1">{a.postal_code} - {a.phone}</div>
              </div>
              <button onClick={async () => { await auth.deleteAddress(a.id); load() }} className="btn-ghost text-red-500 text-xs">حذف</button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function WalletTab() {
  const [balance, setBalance] = useState(0)
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [topupAmount, setTopupAmount] = useState('')
  const load = () => { setLoading(true); Promise.all([wallet.balance(), wallet.transactions({ page: 1, page_size: 20 })]).then(([b, t]) => { setBalance(b.balance); setTransactions(t) }).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [])
  const handleTopup = async (e) => {
    e.preventDefault()
    const amount = parseInt(topupAmount)
    if (!amount || amount < 1000) { alert('حداقل ۱۰۰۰ ریال'); return }
    try { await wallet.topup(amount); setTopupAmount(''); load(); alert('✓ شارژ شد') } catch (err) { alert('خطا: ' + err.message) }
  }
  if (loading) return <Loading />
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800 mb-4">کیف پول</h1>
      <div className="stat-card stat-card-green mb-6">
        <div className="stat-icon stat-icon-green">💰</div>
        <div className="stat-label">موجودی فعلی</div>
        <div className="stat-value text-3xl persian-num">{formatNumber(balance)} <span className="text-sm">ریال</span></div>
      </div>
      <form onSubmit={handleTopup} className="card mb-6">
        <h3 className="font-bold text-slate-800 mb-3">شارژ کیف پول</h3>
        <div className="flex gap-2">
          <input type="number" className="input persian-num" placeholder="مبلغ به ریال" value={topupAmount} onChange={(e) => setTopupAmount(e.target.value)} min={1000} />
          <button type="submit" className="btn-primary">شارژ</button>
        </div>
        <div className="flex gap-2 mt-2">
          {[100000, 200000, 500000, 1000000].map((amt) => (
            <button key={amt} type="button" onClick={() => setTopupAmount(amt.toString())} className="btn-secondary !text-xs !py-1.5"><span className="persian-num">{formatNumber(amt)}</span></button>
          ))}
        </div>
      </form>
      <div className="card">
        <h3 className="font-bold text-slate-800 mb-3">تاریخچه تراکنش‌ها</h3>
        {transactions.length === 0 ? <EmptyState message="تراکنشی ثبت نشده" icon="💸" /> : (
          <div className="space-y-2">
            {transactions.map((t) => (
              <div key={t.id} className="flex items-center justify-between bg-slate-50 p-3 rounded-xl">
                <div><div className="font-bold text-sm text-slate-800">{t.description}</div><div className="text-xs text-slate-500 persian-num">{formatDate(t.created_at)}</div></div>
                <div className={`font-bold persian-num ${t.amount >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{t.amount >= 0 ? '+' : ''}{formatNumber(t.amount)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function ProfileTab() {
  const { user, refreshUser } = useApp()
  const [form, setForm] = useState({ name: user?.name || '', family: user?.family || '', email: user?.email || '' })
  const [saving, setSaving] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setSaving(true)
    try { await auth.updateMe(form); await refreshUser(); alert('✓ ذخیره شد') } catch (err) { alert('خطا: ' + err.message) } finally { setSaving(false) }
  }
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800 mb-4">پروفایل</h1>
      <form onSubmit={submit} className="card space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">نام</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">نام خانوادگی</label><input className="input" value={form.family} onChange={(e) => setForm({ ...form, family: e.target.value })} /></div>
        </div>
        <div><label className="label">شماره موبایل</label><input className="input persian-num" value={user.phone} disabled /></div>
        <div><label className="label">ایمیل</label><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        <button type="submit" disabled={saving} className="btn-primary">{saving ? 'در حال ذخیره...' : 'ذخیره'}</button>
      </form>
    </div>
  )
}
