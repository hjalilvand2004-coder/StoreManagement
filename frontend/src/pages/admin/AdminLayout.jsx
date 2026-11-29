import { useState, useEffect } from 'react'
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom'
import { reports, orders, catalog, auth } from '../../api'
import { formatNumber, formatDate, ORDER_STATUS } from '../../utils'
import { useApp } from '../../store/AppContext'
import { Loading, EmptyState } from '../../components/Loading'
import { Bar, Doughnut } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, ArcElement } from 'chart.js'
import AccountingPanel from './AccountingPanel'
import AccTablePage from './AccTablePage'
import InventoryPanel from './InventoryPanel'
import SiteSettingsPage from './SiteSettingsPage'
import FinanceLayout from '../finance/FinanceLayout'
import FinanceLogin from '../finance/FinanceLogin'
import FinanceDashboard from '../finance/FinanceDashboard'
import FinanceVouchers from '../finance/FinanceVouchers'
import FinanceAssistant from '../finance/FinanceAssistant'
import FinanceAnalytics from '../finance/FinanceAnalytics'
import FinanceExpenseDrill from '../finance/FinanceExpenseDrill'
import { FinanceJournal, FinanceTrial, FinancePnl, FinanceBalance } from '../finance/FinanceReports'
import { FinanceGeneralLedger, FinanceMoinPage, FinanceTafsilLedger } from '../finance/FinanceLedgers'
import { FinanceMemberSettlement } from '../finance/FinanceSettlement'
import { FinanceAudit, FinanceProfiles } from '../finance/FinanceAuditProfiles'
import { FinanceMembers, FinanceAccounts, FinanceBanks, FinanceExpenses, FinanceFunding, FinancePayments, FinanceWallet, FinanceServices, FinanceSettings } from '../finance/FinancePages'
ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, ArcElement)

function AccRoutes() {
  return (
    <Routes>
      <Route index element={<AccountingPanel />} />
      <Route path=":tableName" element={<AccTablePage />} />
    </Routes>
  )
}

function FinanceRoutes() {
  return (
    <Routes>
      <Route path="login" element={<FinanceLogin />} />
      <Route element={<FinanceLayout />}>
        <Route index element={<FinanceDashboard />} />
        <Route path="assistant" element={<FinanceAssistant />} />
        <Route path="analytics" element={<FinanceAnalytics />} />
        <Route path="vouchers" element={<FinanceVouchers />} />
        <Route path="journal" element={<FinanceJournal />} />
        <Route path="ledgers" element={<FinanceGeneralLedger />} />
        <Route path="ledgers/moin/:code" element={<FinanceMoinPage />} />
        <Route path="ledgers/tafsil" element={<FinanceTafsilLedger />} />
        <Route path="trial" element={<FinanceTrial />} />
        <Route path="pnl" element={<FinancePnl />} />
        <Route path="balance" element={<FinanceBalance />} />
        <Route path="expense-drill" element={<FinanceExpenseDrill />} />
        <Route path="accounts" element={<FinanceAccounts />} />
        <Route path="members" element={<FinanceMembers />} />
        <Route path="settlement" element={<FinanceMemberSettlement />} />
        <Route path="expenses" element={<FinanceExpenses />} />
        <Route path="funding" element={<FinanceFunding />} />
        <Route path="payments" element={<FinancePayments />} />
        <Route path="wallet" element={<FinanceWallet />} />
        <Route path="services" element={<FinanceServices />} />
        <Route path="banks" element={<FinanceBanks />} />
        <Route path="profiles" element={<FinanceProfiles />} />
        <Route path="audit" element={<FinanceAudit />} />
        <Route path="settings" element={<FinanceSettings />} />
      </Route>
    </Routes>
  )
}

const menuItems = [
  { to: '/admin', label: 'داشبورد', icon: '📊' },
  { to: '/admin/orders', label: 'سفارش‌ها', icon: '📦' },
  { to: '/admin/products', label: 'محصولات', icon: '🛍️' },
  { to: '/admin/categories', label: 'دسته‌بندی', icon: '🗂️' },
  { to: '/admin/customers', label: 'مشتریان', icon: '👥' },
  { to: '/admin/reports', label: 'گزارش‌ها', icon: '📈' },
  { to: '/admin/acc', label: 'حسابداری', icon: '💼' },
  { to: '/admin/finance', label: 'امور مالی', icon: '💰' },
  { to: '/admin/inventory', label: 'انبارداری', icon: '🏭' },
  { to: '/admin/settings', label: 'تنظیمات', icon: '⚙️' },
]

export default function AdminLayout() {
  const { user, loading } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  useEffect(() => { if (!loading && (!user || user.role !== 'admin')) navigate('/login?redirect=/admin') }, [user, loading])
  if (loading) return <Loading />
  if (!user || user.role !== 'admin') return null

  return (
    <div className="flex min-h-screen">
      <aside className={`fixed md:sticky top-0 right-0 z-40 h-screen w-64 flex-shrink-0 transform transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}`}
             style={{ background: 'linear-gradient(180deg, #0f172a, #134e4a)' }}>
        <div className="p-4 border-b border-white/5">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ background: 'linear-gradient(135deg, #14b8a6, #0d9488)' }}>⚙️</div>
            <div><div className="font-bold text-white text-sm">پنل مدیریت</div><div className="text-[10px] text-slate-400">StoreManagement</div></div>
          </div>
        </div>
        <nav className="p-3 space-y-1">
          {menuItems.map((item) => {
            const active = location.pathname === item.to || (item.to !== '/admin' && location.pathname.startsWith(item.to))
            return (
              <Link key={item.to} to={item.to} onClick={() => setSidebarOpen(false)}
                className={`block px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${active ? 'bg-teal-500 text-white' : 'text-slate-300 hover:bg-white/10'}`}>
                <span className="ml-2">{item.icon}</span>{item.label}
              </Link>
            )
          })}
          <Link to="/" className="block px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-white/10 mt-4 border-t border-white/5 pt-4">← بازگشت به فروشگاه</Link>
        </nav>
      </aside>
      <div className="flex-1 min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 py-3 sticky top-0 z-20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebarOpen(true)} className="md:hidden p-2 rounded-xl hover:bg-slate-100"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg></button>
              <h2 className="text-lg font-bold text-slate-800">{menuItems.find((i) => location.pathname.startsWith(i.to))?.label || 'پنل مدیریت'}</h2>
            </div>
            <div className="text-sm text-slate-600 persian-num hidden md:block">{formatDate(new Date().toISOString())}</div>
          </div>
        </header>
        <main className="p-4 md:p-6">
          <Routes>
            <Route index element={<AdminDashboard />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="acc/*" element={<AccRoutes />} />
            <Route path="finance/*" element={<FinanceRoutes />} />
            <Route path="inventory" element={<InventoryPanel />} />
            <Route path="settings" element={<SiteSettingsPage />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

function AdminDashboard() {
  const [data, setData] = useState(null)
  useEffect(() => { reports.admin().then(setData) }, [])
  if (!data) return <Loading />
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-slate-800 mb-1">داشبورد مدیریت</h1><p className="text-sm text-slate-500">خلاصه وضعیت فروشگاه</p></div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="stat-card stat-card-green"><div className="stat-icon stat-icon-green">💰</div><div className="stat-label">فروش کل</div><div className="stat-value text-xl persian-num">{formatNumber(data.total_sales)}</div><div className="text-xs text-slate-500 mt-1">ریال</div></div>
        <div className="stat-card stat-card-teal"><div className="stat-icon stat-icon-teal">📈</div><div className="stat-label">سود ناخالص</div><div className="stat-value text-xl persian-num">{formatNumber(data.gross_profit)}</div><div className="text-xs text-slate-500 mt-1">ریال</div></div>
        <div className="stat-card stat-card-blue"><div className="stat-icon stat-icon-blue">📦</div><div className="stat-label">کل سفارش‌ها</div><div className="stat-value text-xl persian-num">{formatNumber(data.counts.orders)}</div></div>
        <div className="stat-card stat-card-purple"><div className="stat-icon stat-icon-purple">👥</div><div className="stat-label">مشتریان</div><div className="stat-value text-xl persian-num">{formatNumber(data.counts.customers)}</div></div>
      </div>
      <div className="card">
        <h3 className="font-bold text-slate-800 mb-3">آمار رکوردها</h3>
        <div className="grid grid-cols-3 md:grid-cols-7 gap-3">
          {Object.entries(data.counts).map(([k, v]) => (
            <div key={k} className="bg-slate-50 p-3 rounded-xl text-center">
              <div className="text-xl font-bold text-teal-600 persian-num">{formatNumber(v)}</div>
              <div className="text-[10px] text-slate-500 mt-1 font-bold uppercase">{k.replace(/_/g, ' ')}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-3">فروش ماهانه</h3>
          {data.monthly_sales && data.monthly_sales.length > 0 ? (
            <div style={{ height: '250px' }}>
              <Bar data={{ labels: data.monthly_sales.map(m => m.month), datasets: [{ label: 'فروش', data: data.monthly_sales.map(m => m.total), backgroundColor: 'rgba(20,184,166,0.8)', borderColor: '#14b8a6', borderWidth: 2, borderRadius: 8 }] }}
                options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { ticks: { callback: (v) => formatNumber(v) } } } }} />
            </div>
          ) : <EmptyState message="داده‌ای موجود نیست" />}
        </div>
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-3">توزیع وضعیت سفارش‌ها</h3>
          {data.status_distribution && data.status_distribution.length > 0 ? (
            <div style={{ height: '250px' }}>
              <Doughnut data={{ labels: data.status_distribution.map(s => s.label), datasets: [{ data: data.status_distribution.map(s => s.count), backgroundColor: ['#f59e0b', '#3b82f6', '#14b8a6', '#a855f7', '#10b981', '#ef4444'] }] }}
                options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }} />
            </div>
          ) : <EmptyState message="داده‌ای موجود نیست" />}
        </div>
      </div>
      <div className="card">
        <h3 className="font-bold text-slate-800 mb-3">سفارش‌های اخیر</h3>
        {data.recent_orders && data.recent_orders.length > 0 ? (
          <div className="space-y-2">
            {data.recent_orders.map((o) => (
              <div key={o.id} className="flex items-center justify-between bg-slate-50 p-3 rounded-xl">
                <div><div className="font-bold text-sm persian-num">{o.order_number}</div><div className="text-xs text-slate-500 persian-num">{o.customer_name} - {o.customer_phone}</div></div>
                <div className="flex items-center gap-2"><span className={`badge status-${o.status}`}>{o.status_label}</span><span className="font-bold text-teal-600 persian-num text-sm">{formatNumber(o.total)}</span></div>
              </div>
            ))}
          </div>
        ) : <EmptyState message="سفارشی ثبت نشده" />}
      </div>
    </div>
  )
}

function AdminOrders() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [selected, setSelected] = useState(null)
  const [deliveryAgents, setDeliveryAgents] = useState([])
  const load = () => { setLoading(true); orders.listOrders({ status: statusFilter, page: 1, page_size: 100 }).then(setList).finally(() => setLoading(false)) }
  useEffect(() => { load(); auth.listUsers({ role: 'delivery' }).then(setDeliveryAgents).catch(() => {}) }, [statusFilter])
  const updateStatus = async (id, status) => { try { await orders.updateStatus(id, { status }); load() } catch (err) { alert('خطا: ' + err.message) } }
  const assignDelivery = async (id, did) => { try { await orders.assignDelivery(id, did); load(); alert('✓ پیک اختصاص یافت') } catch (err) { alert('خطا: ' + err.message) } }

  if (selected) {
    return (
      <div>
        <button onClick={() => setSelected(null)} className="btn-secondary mb-4">→ بازگشت</button>
        <h1 className="text-2xl font-bold text-slate-800 mb-4">سفارش {selected.order_number}</h1>
        <div className="card mb-4">
          <h3 className="font-bold mb-3">مدیریت سفارش</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm mb-4">
            <div><span className="text-slate-500">مشتری:</span> {selected.customer_name || '-'}</div>
            <div><span className="text-slate-500">تلفن:</span> <span className="persian-num">{selected.customer_phone || '-'}</span></div>
            <div><span className="text-slate-500">تاریخ:</span> <span className="persian-num">{formatDate(selected.created_at)}</span></div>
            <div><span className="text-slate-500">مبلغ:</span> <span className="font-bold text-teal-600 persian-num">{formatNumber(selected.total)} ریال</span></div>
            <div><span className="text-slate-500">پرداخت:</span> {selected.payment_method} - {selected.payment_status}</div>
            <div><span className="text-slate-500">اقلام:</span> <span className="persian-num">{selected.items_count}</span></div>
          </div>
          <div className="mb-3">
            <div className="text-sm font-bold text-slate-700 mb-2">تغییر وضعیت:</div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(ORDER_STATUS).map(([code, info]) => (
                <button key={code} onClick={() => updateStatus(selected.id, code)} className={`btn !py-1.5 !px-3 !text-xs ${selected.status === code ? 'btn-primary' : 'btn-secondary'}`}>{info.icon} {info.label}</button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-sm font-bold text-slate-700 mb-2">اختصاص پیک:</div>
            <select className="input !text-sm" onChange={(e) => e.target.value && assignDelivery(selected.id, parseInt(e.target.value))} defaultValue="">
              <option value="">انتخاب پیک...</option>
              {deliveryAgents.map((d) => <option key={d.id} value={d.id}>{d.name} {d.family} - {d.phone}</option>)}
            </select>
          </div>
        </div>
        <div className="card">
          <h3 className="font-bold mb-3">اقلام</h3>
          <div className="space-y-2">
            {(selected.items || []).map((item) => (
              <div key={item.id} className="flex items-center justify-between bg-slate-50 p-3 rounded-xl">
                <div><div className="font-bold text-sm">{item.product_name}</div><div className="text-xs text-slate-500 persian-num">{item.quantity} × {formatNumber(item.unit_price)}</div></div>
                <div className="font-bold text-teal-600 persian-num">{formatNumber(item.total_price)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800 mb-4">سفارش‌ها</h1>
      <div className="card !p-3 mb-4 flex flex-wrap gap-2">
        <button onClick={() => setStatusFilter('')} className={`btn !text-xs !py-1.5 ${!statusFilter ? 'btn-primary' : 'btn-secondary'}`}>همه</button>
        {Object.entries(ORDER_STATUS).map(([code, info]) => (
          <button key={code} onClick={() => setStatusFilter(code)} className={`btn !text-xs !py-1.5 ${statusFilter === code ? 'btn-primary' : 'btn-secondary'}`}>{info.icon} {info.label}</button>
        ))}
      </div>
      {loading ? <Loading /> : list.length === 0 ? <EmptyState message="سفارشی یافت نشد" icon="📦" /> : (
        <div className="space-y-2">
          {list.map((o) => (
            <div key={o.id} className="card !p-4 cursor-pointer hover:bg-slate-50" onClick={() => setSelected(o)}>
              <div className="flex items-center justify-between mb-1"><div className="font-bold persian-num">{o.order_number}</div><span className={`badge status-${o.status}`}>{o.status_label}</span></div>
              <div className="text-sm text-slate-600 persian-num">{o.customer_name} | {formatDate(o.created_at)} | {o.items_count} کالا</div>
              <div className="text-sm font-bold text-teal-600 persian-num mt-1">{formatNumber(o.total)} ریال</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function AdminProducts() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const load = () => { setLoading(true); catalog.listProducts({ page: 1, page_size: 100 }).then((d) => setList(d.items || [])).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [])
  const toggleFeatured = async (p) => { try { await catalog.updateProduct(p.id, { is_featured: !p.is_featured }); load() } catch (err) { alert('خطا: ' + err.message) } }
  const toggleActive = async (p) => { try { await catalog.updateProduct(p.id, { is_active: !p.is_active }); load() } catch (err) { alert('خطا: ' + err.message) } }
  if (loading) return <Loading />
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800 mb-4">محصولات ({list.length})</h1>
      <div className="space-y-2">
        {list.map((p) => (
          <div key={p.id} className="card !p-3 flex items-center gap-3">
            <div className="product-image !w-14 !h-14 flex-shrink-0">{p.image}</div>
            <div className="flex-1">
              <div className="font-bold text-sm text-slate-800">{p.name}</div>
              <div className="text-xs text-slate-500 persian-num">کد: {p.code} | موجودی: {formatNumber(p.stock)} {p.unit} | فروش: {formatNumber(p.sold_count || 0)}</div>
              <div className="font-bold text-teal-600 text-sm persian-num">{formatNumber(p.price)} ریال</div>
            </div>
            <div className="flex gap-1">
              <button onClick={() => toggleFeatured(p)} className={`btn-ghost text-xs ${p.is_featured ? 'text-amber-500' : ''}`}>{p.is_featured ? '⭐' : '☆'}</button>
              <button onClick={() => toggleActive(p)} className={`btn-ghost text-xs ${p.is_active ? 'text-emerald-600' : 'text-slate-400'}`}>{p.is_active ? '✓' : '✗'}</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function AdminCategories() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', icon: '', color: '#14b8a6', description: '' })
  const load = () => { setLoading(true); catalog.listCategories().then(setList).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [])
  const submit = async (e) => { e.preventDefault(); try { await catalog.createCategory(form); setForm({ name: '', icon: '', color: '#14b8a6', description: '' }); setShowForm(false); load() } catch (err) { alert('خطا: ' + err.message) } }
  if (loading) return <Loading />
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-slate-800">دسته‌بندی‌ها</h1>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary !text-xs">+ دسته جدید</button>
      </div>
      {showForm && (
        <form onSubmit={submit} className="card mb-4 grid grid-cols-2 gap-3">
          <input className="input" placeholder="نام دسته" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="input" placeholder="آیکون (ایموجی)" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} />
          <input className="input" type="color" placeholder="رنگ" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
          <input className="input" placeholder="توضیح" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <button type="submit" className="btn-primary col-span-2">ذخیره</button>
        </form>
      )}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {list.map((c) => (
          <div key={c.id} className="card !p-3 text-center relative">
            <button onClick={async () => { await catalog.deleteCategory(c.id); load() }} className="absolute top-1 left-1 text-red-500 text-xs">✕</button>
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-2" style={{ background: c.color + '15' }}>{c.icon}</div>
            <div className="font-bold text-sm text-slate-700">{c.name}</div>
            <div className="text-[10px] text-slate-400 mt-1 persian-num">{c.products_count} محصول</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function AdminCustomers() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(() => { auth.listUsers({ page: 1, page_size: 100 }).then(setList).finally(() => setLoading(false)) }, [])
  if (loading) return <Loading />
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800 mb-4">کاربران ({list.length})</h1>
      <div className="card !p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50"><tr>
              <th className="px-4 py-3 text-right">نام</th><th className="px-4 py-3 text-right">موبایل</th><th className="px-4 py-3 text-right">نقش</th><th className="px-4 py-3 text-right">کیف پول</th><th className="px-4 py-3 text-right">تاریخ عضویت</th>
            </tr></thead>
            <tbody>
              {list.map((u) => (
                <tr key={u.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold">{u.name} {u.family}</td>
                  <td className="px-4 py-3 persian-num">{u.phone}</td>
                  <td className="px-4 py-3"><span className={`badge badge-${u.role === 'admin' ? 'red' : u.role === 'delivery' ? 'purple' : 'blue'}`}>{u.role === 'admin' ? 'مدیر' : u.role === 'delivery' ? 'پیک' : 'مشتری'}</span></td>
                  <td className="px-4 py-3 persian-num font-bold">{formatNumber(u.wallet_balance)}</td>
                  <td className="px-4 py-3 persian-num text-xs text-slate-500">{formatDate(u.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function AdminReports() {
  const [sales, setSales] = useState(null)
  const [products, setProducts] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => { Promise.all([reports.adminSales(), reports.adminProducts()]).then(([s, p]) => { setSales(s); setProducts(p) }).finally(() => setLoading(false)) }, [])
  if (loading) return <Loading />
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800 mb-4">گزارش‌ها</h1>
      {sales && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="stat-card stat-card-green"><div className="stat-label">درآمد کل</div><div className="stat-value persian-num">{formatNumber(sales.total_revenue)}</div></div>
          <div className="stat-card stat-card-red"><div className="stat-label">هزینه کل</div><div className="stat-value persian-num">{formatNumber(sales.total_cost)}</div></div>
          <div className="stat-card stat-card-teal"><div className="stat-label">سود خالص</div><div className="stat-value persian-num">{formatNumber(sales.total_profit)}</div></div>
        </div>
      )}
      {products && (
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-3">گزارش محصولات</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                <th className="px-3 py-2 text-right">نام</th><th className="px-3 py-2 text-right">قیمت</th><th className="px-3 py-2 text-right">موجودی</th><th className="px-3 py-2 text-right">فروش</th><th className="px-3 py-2 text-right">درآمد</th><th className="px-3 py-2 text-right">وضعیت</th>
              </tr></thead>
              <tbody>
                {products.items.map((p) => (
                  <tr key={p.id} className="border-b border-slate-100">
                    <td className="px-3 py-2 font-bold">{p.name}</td>
                    <td className="px-3 py-2 persian-num">{formatNumber(p.price)}</td>
                    <td className="px-3 py-2 persian-num">{formatNumber(p.stock)}</td>
                    <td className="px-3 py-2 persian-num">{formatNumber(p.sold)}</td>
                    <td className="px-3 py-2 persian-num font-bold text-teal-600">{formatNumber(p.revenue)}</td>
                    <td className="px-3 py-2">{p.is_low_stock ? <span className="badge badge-red">کم موجود</span> : <span className="badge badge-green">نرمال</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
