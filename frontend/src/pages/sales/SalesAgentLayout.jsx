import { useState, useEffect } from 'react'
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom'
import { advancedSales as aSales, catalog, sales, inventory } from '../../api'
import { formatNumber, formatCurrency, formatDate } from '../../utils'
import { useApp } from '../../store/AppContext'
import { Loading, EmptyState } from '../../components/Loading'
import Modal from '../../components/Modal'
import { Bar, Doughnut, Line } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, ArcElement } from 'chart.js'
ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, ArcElement)

const menuItems = [
  { to: '/agent', label: 'داشبورد', icon: '📊' },
  { to: '/agent/invoices', label: 'فاکتور فروش', icon: '🧾' },
  { to: '/agent/new-invoice', label: 'صدور فاکتور', icon: '➕' },
  { to: '/agent/pre-invoices', label: 'پیش‌فاکتور', icon: '📝' },
  { to: '/agent/purchase', label: 'فاکتور خرید', icon: '🛒' },
  { to: '/agent/customers', label: 'مشتریان', icon: '👥' },
  { to: '/agent/suppliers', label: 'تأمین‌کنندگان', icon: '🏭' },
  { to: '/agent/checks', label: 'چک‌ها', icon: '🏧' },
  { to: '/agent/cash', label: 'صندوق و بانک', icon: '💰' },
  { to: '/agent/settlements', label: 'تسویه حساب', icon: '⚖️' },
  { to: '/agent/reports', label: 'گزارش‌ها', icon: '📈' },
]

export default function SalesAgentLayout() {
  const { user, loading } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    if (!loading && (!user || (user.role !== 'sales_agent' && user.role !== 'admin'))) {
      navigate('/login?redirect=/agent')
    }
  }, [user, loading])

  if (loading) return <Loading />
  if (!user || (user.role !== 'sales_agent' && user.role !== 'admin')) return null

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className={`fixed md:sticky top-0 right-0 z-40 h-screen w-64 flex-shrink-0 transform transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}`}
             style={{ background: 'linear-gradient(180deg, #064e3b, #065f46)' }}>
        <div className="p-4 border-b border-white/5">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>💼</div>
            <div>
              <div className="font-bold text-white text-sm">پنل کارشناس فروش</div>
              <div className="text-[10px] text-slate-400">{user.name} {user.family}</div>
            </div>
          </div>
        </div>
        <nav className="p-3 space-y-1 overflow-y-auto h-[calc(100vh-80px)]">
          {menuItems.map((item) => {
            const active = location.pathname === item.to || (item.to !== '/agent' && location.pathname.startsWith(item.to))
            return (
              <Link key={item.to} to={item.to} onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${active ? 'bg-emerald-500 text-white shadow-md' : 'text-slate-300 hover:bg-white/10'}`}>
                <span>{item.icon}</span>{item.label}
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
              <button onClick={() => setSidebarOpen(true)} className="md:hidden p-2 rounded-xl hover:bg-slate-100">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
              </button>
              <h2 className="text-lg font-bold text-slate-800">{menuItems.find((i) => location.pathname.startsWith(i.to))?.label || 'پنل کارشناس'}</h2>
            </div>
            <div className="text-sm text-slate-600 persian-num hidden md:block">{formatDate(new Date().toISOString())}</div>
          </div>
        </header>
        <main className="p-4 md:p-6">
          <Routes>
            <Route index element={<AgentDashboard />} />
            <Route path="invoices" element={<InvoicesList />} />
            <Route path="new-invoice" element={<NewInvoice />} />
            <Route path="pre-invoices" element={<PreInvoicesList />} />
            <Route path="purchase" element={<PurchaseInvoicesList />} />
            <Route path="customers" element={<CustomersList />} />
            <Route path="suppliers" element={<SuppliersList />} />
            <Route path="checks" element={<ChecksList />} />
            <Route path="cash" element={<CashManagement />} />
            <Route path="settlements" element={<SettlementsList />} />
            <Route path="reports" element={<ReportsPage />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

function AgentDashboard() {
  const [data, setData] = useState(null)
  useEffect(() => { aSales.dashboard().then(setData) }, [])
  if (!data) return <Loading />
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-800 mb-1">داشبورد کارشناس فروش</h1>
        <p className="text-sm text-slate-500">خلاصه کامل فعالیت‌های فروش و مالی</p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="stat-card stat-card-green"><div className="stat-icon stat-icon-green">🧾</div><div className="stat-label">فاکتور فروش</div><div className="stat-value text-xl persian-num">{formatNumber(data.counts.invoices)}</div></div>
        <div className="stat-card stat-card-blue"><div className="stat-icon stat-icon-blue">🛒</div><div className="stat-label">فاکتور خرید</div><div className="stat-value text-xl persian-num">{formatNumber(data.counts.purchase_invoices)}</div></div>
        <div className="stat-card stat-card-gold"><div className="stat-icon stat-icon-gold">👥</div><div className="stat-label">مشتریان</div><div className="stat-value text-xl persian-num">{formatNumber(data.counts.customers)}</div></div>
        <div className="stat-card stat-card-purple"><div className="stat-icon stat-icon-purple">🏧</div><div className="stat-label">چک‌های معوق</div><div className="stat-value text-xl persian-num">{formatNumber(data.counts.pending_checks)}</div></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="stat-card stat-card-green"><div className="stat-icon stat-icon-green">💵</div><div className="stat-label">مجموع فروش</div><div className="stat-value text-xl persian-num">{formatNumber(data.total_sales)}</div><div className="text-xs text-slate-500">ریال</div></div>
        <div className="stat-card stat-card-red"><div className="stat-icon stat-icon-red">💸</div><div className="stat-label">مجموع خرید</div><div className="stat-value text-xl persian-num">{formatNumber(data.total_purchases)}</div><div className="text-xs text-slate-500">ریال</div></div>
        <div className="stat-card stat-card-teal"><div className="stat-icon stat-icon-teal">📥</div><div className="stat-label">مجموع دریافتی</div><div className="stat-value text-xl persian-num">{formatNumber(data.total_receipts)}</div><div className="text-xs text-slate-500">ریال</div></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-3">فاکتورهای فروش اخیر</h3>
          {data.recent_invoices && data.recent_invoices.length > 0 ? (
            <div className="space-y-2">
              {data.recent_invoices.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between bg-slate-50 p-3 rounded-xl">
                  <div><div className="font-bold text-sm persian-num">{inv.invoice_number}</div><div className="text-xs text-slate-500">{inv.customer_name} - {formatDate(inv.created_at)}</div></div>
                  <div className="font-bold text-emerald-600 persian-num text-sm">{formatNumber(inv.total)} ریال</div>
                </div>
              ))}
            </div>
          ) : <EmptyState message="فاکتوری صادر نشده" icon="🧾" />}
        </div>
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-3">فاکتورهای خرید اخیر</h3>
          {data.recent_purchases && data.recent_purchases.length > 0 ? (
            <div className="space-y-2">
              {data.recent_purchases.map((p) => (
                <div key={p.id} className="flex items-center justify-between bg-slate-50 p-3 rounded-xl">
                  <div><div className="font-bold text-sm persian-num">{p.invoice_number}</div><div className="text-xs text-slate-500">{p.supplier_name} - {formatDate(p.created_at)}</div></div>
                  <div className="font-bold text-red-600 persian-num text-sm">{formatNumber(p.total)} ریال</div>
                </div>
              ))}
            </div>
          ) : <EmptyState message="فاکتور خریدی ثبت نشده" icon="🛒" />}
        </div>
      </div>
      <div className="card">
        <h3 className="font-bold text-slate-800 mb-3">برترین مشتریان</h3>
        {data.top_customers && data.top_customers.length > 0 ? (
          <div className="space-y-2">
            {data.top_customers.map((c, i) => (
              <div key={i} className="flex items-center justify-between bg-slate-50 p-3 rounded-xl">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center justify-center persian-num">{i+1}</span>
                  <div><div className="font-bold text-sm">{c.name}</div><div className="text-xs text-slate-500">{c.code} - {c.tier}</div></div>
                </div>
                <div className="font-bold text-emerald-600 persian-num text-sm">{formatNumber(c.total)} ریال</div>
              </div>
            ))}
          </div>
        ) : <EmptyState message="داده‌ای موجود نیست" icon="👥" />}
      </div>
      <Link to="/agent/new-invoice" className="btn-primary w-full justify-center">➕ صدور فاکتور جدید</Link>
    </div>
  )
}

function InvoicesList() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const load = () => { setLoading(true); sales.listInvoices({ search, page: 1, page_size: 50 }).then((d) => setList(d.items || [])).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [search])
  return (
    <div>
      <div className="flex justify-between mb-4">
        <h1 className="text-2xl font-extrabold text-slate-800">فاکتورهای فروش</h1>
        <Link to="/agent/new-invoice" className="btn-primary !text-xs">➕ فاکتور جدید</Link>
      </div>
      <div className="card !p-3 mb-4 flex gap-2">
        <input type="text" className="input !text-sm" placeholder="جستجو..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {loading ? <Loading /> : list.length === 0 ? <EmptyState message="فاکتوری یافت نشد" icon="🧾" /> : (
        <div className="space-y-2">
          {list.map((inv) => (
            <div key={inv.id} className="card !p-4">
              <div className="flex justify-between mb-1">
                <div className="font-bold persian-num">{inv.invoice_number}</div>
                <span className={`badge status-${inv.status}`}>{inv.status === 'issued' ? 'صادر شده' : inv.status}</span>
              </div>
              <div className="text-sm text-slate-600">{inv.customer_name} - {inv.customer_phone || ''}</div>
              <div className="flex justify-between mt-2">
                <div className="text-xs text-slate-500 persian-num">{formatDate(inv.created_at)}</div>
                <div className="font-bold text-emerald-600 persian-num">{formatNumber(inv.total)} ریال</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function NewInvoice() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [customers, setCustomers] = useState([])
  const [search, setSearch] = useState('')
  const [items, setItems] = useState([])
  const [form, setForm] = useState({
    customer_user_id: '', customer_name: '', customer_phone: '', customer_address: '',
    invoice_type: 'normal', discount_percent: 0, tax_amount: 0, shipping_cost: 0,
    payment_method: 'cash', shipping_method: 'post', note: '', sal_code: '1403',
  })

  useEffect(() => {
    catalog.listCategories().then(setCategories).catch(() => {})
    aSales.listCustomers({ page: 1, page_size: 100 }).then((d) => setCustomers(d.items || []))
  }, [])

  // Load products filtered by category + search
  useEffect(() => {
    catalog.listProducts({
      page: 1, page_size: 100, search,
      category_id: selectedCategory || undefined,
    }).then((d) => setProducts(d.items || []))
  }, [search, selectedCategory])

  const selectCustomer = (c) => {
    setForm({
      ...form,
      customer_user_id: c.id, customer_name: c.name, customer_phone: c.phone || '',
      customer_address: c.address || '', discount_percent: c.discount_percent || 0,
    })
  }

  const addItem = (p) => {
    const existing = items.find((i) => i.product_id === p.id)
    if (existing) {
      setItems(items.map((i) => i.product_id === p.id ? { ...i, quantity: i.quantity + 1, total_price: (i.quantity + 1) * i.unit_price } : i))
    } else {
      setItems([...items, { product_id: p.id, product_name: p.name, product_code: p.code, product_image: p.image, quantity: 1, unit_price: Number(p.price), total_price: Number(p.price) }])
    }
  }
  const updateItem = (id, field, value) => {
    setItems(items.map((i) => { if (i.product_id !== id) return i; const u = { ...i, [field]: Number(value) }; u.total_price = u.quantity * u.unit_price; return u }))
  }
  const removeItem = (id) => setItems(items.filter((i) => i.product_id !== id))

  const subtotal = items.reduce((s, i) => s + i.total_price, 0)
  const discount = subtotal * (form.discount_percent || 0) / 100
  const total = subtotal - discount + Number(form.tax_amount || 0) + Number(form.shipping_cost || 0)

  const submit = async (e) => {
    e.preventDefault()
    if (items.length === 0) { alert('اقلام خالی است'); return }
    try {
      const payload = { ...form, items, discount_percent: Number(form.discount_percent), tax_amount: Number(form.tax_amount), shipping_cost: Number(form.shipping_cost) }
      const inv = await sales.createInvoice(payload)
      alert(`✓ فاکتور صادر شد: ${inv.invoice_number}`)
      window.location.href = '/agent/invoices'
    } catch (err) { alert('خطا: ' + err.message) }
  }

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-slate-800 mb-4">صدور فاکتور فروش</h1>
      <form onSubmit={submit} className="space-y-4">
        {/* Invoice type */}
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-3">نوع فاکتور</h3>
          <div className="grid grid-cols-3 gap-2">
            {[{v:'normal',l:'عادی',i:'👤'},{v:'special',l:'خاص',i:'⭐'},{v:'wholesale',l:'عمده',i:'📦'}].map(t => (
              <button key={t.v} type="button" onClick={() => setForm({ ...form, invoice_type: t.v })}
                className={`p-3 rounded-xl border-2 ${form.invoice_type === t.v ? 'bg-emerald-50 border-emerald-400' : 'border-slate-100'}`}>
                <div className="text-2xl mb-1">{t.i}</div>
                <div className="text-sm font-bold">{t.l}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Customer selection */}
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-3">انتخاب مشتری</h3>
          <select className="input mb-3" value={form.customer_user_id} onChange={(e) => {
            const c = customers.find(x => x.id === Number(e.target.value))
            if (c) selectCustomer(c)
          }}>
            <option value="">مشتری جدید (دستی)</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.code} - {c.name} ({c.tier_label})</option>)}
          </select>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input className="input" placeholder="نام مشتری *" value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} required />
            <input className="input persian-num" placeholder="تلفن" value={form.customer_phone} onChange={(e) => setForm({ ...form, customer_phone: e.target.value })} />
            <select className="input" value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })}>
              <option value="cash">نقدی</option><option value="card">کارتی</option><option value="check">چک</option><option value="credit">نسیه</option>
            </select>
            <div className="md:col-span-3"><textarea className="input" rows={2} placeholder="آدرس" value={form.customer_address} onChange={(e) => setForm({ ...form, customer_address: e.target.value })} /></div>
          </div>
        </div>

        {/* Items - with category grouping */}
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-3">افزودن اقلام</h3>
          
          {/* Search */}
          <input type="text" className="input !text-sm mb-3" placeholder="🔍 جستجوی محصول..." value={search} onChange={(e) => setSearch(e.target.value)} />
          
          {/* Category chips */}
          {!search && categories.length > 0 && (
            <div className="mb-3">
              <div className="text-xs font-bold text-slate-500 mb-2">انتخاب دسته‌بندی:</div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setSelectedCategory(null)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${!selectedCategory ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                  📦 همه دسته‌ها
                </button>
                {categories.map((c) => (
                  <button key={c.id} type="button" onClick={() => setSelectedCategory(c.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${selectedCategory === c.id ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                    {c.icon} {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          
          {/* Products grid - shows only filtered */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 max-h-60 overflow-y-auto">
            {products.length === 0 ? (
              <div className="col-span-4 text-center py-8 text-slate-400 text-sm">
                {selectedCategory ? 'محصولی در این دسته یافت نشد' : 'جستجو کنید...'}
              </div>
            ) : products.map((p) => (
              <button key={p.id} type="button" onClick={() => addItem(p)} className="bg-slate-50 hover:bg-emerald-50 p-2 rounded-xl text-center transition-all hover:scale-105">
                <div className="text-2xl mb-1">{p.image}</div>
                <div className="text-xs font-bold truncate">{p.name}</div>
                <div className="text-xs text-emerald-600 persian-num">{formatNumber(p.price)}</div>
              </button>
            ))}
          </div>
          <div className="text-xs text-slate-400 mt-2 text-center">
            {products.length} محصول نمایش داده شد
          </div>
        </div>

        {items.length > 0 && (
          <div className="card">
            <h3 className="font-bold text-slate-800 mb-3">اقلام فاکتور ({items.length})</h3>
            <div className="space-y-2">
              {items.map((it) => (
                <div key={it.product_id} className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl">
                  <div className="text-2xl">{it.product_image}</div>
                  <div className="flex-1"><div className="text-sm font-bold">{it.product_name}</div><div className="text-xs text-slate-500 persian-num">{formatNumber(it.unit_price)} × {it.quantity}</div></div>
                  <input type="number" className="input !w-16 !py-1 !text-sm persian-num" value={it.quantity} onChange={(e) => updateItem(it.product_id, 'quantity', e.target.value)} min="1" />
                  <input type="number" className="input !w-24 !py-1 !text-sm persian-num" value={it.unit_price} onChange={(e) => updateItem(it.product_id, 'unit_price', e.target.value)} />
                  <div className="font-bold text-emerald-600 persian-num text-sm w-24 text-left">{formatNumber(it.total_price)}</div>
                  <button type="button" onClick={() => removeItem(it.product_id)} className="text-red-500 px-2">✕</button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="card grid grid-cols-2 md:grid-cols-4 gap-3">
          <div><label className="label">تخفیف (٪)</label><input type="number" className="input persian-num" value={form.discount_percent} onChange={(e) => setForm({ ...form, discount_percent: e.target.value })} /></div>
          <div><label className="label">مالیات</label><input type="number" className="input persian-num" value={form.tax_amount} onChange={(e) => setForm({ ...form, tax_amount: e.target.value })} /></div>
          <div><label className="label">هزینه ارسال</label><input type="number" className="input persian-num" value={form.shipping_cost} onChange={(e) => setForm({ ...form, shipping_cost: e.target.value })} /></div>
          <div><label className="label">روش ارسال</label>
            <select className="input" value={form.shipping_method} onChange={(e) => setForm({ ...form, shipping_method: e.target.value })}>
              <option value="post">پست</option><option value="tipax">تیپاکس</option><option value="courier">پیک</option><option value="in_person">حضوری</option>
            </select>
          </div>
        </div>

        <div className="card bg-emerald-50">
          <div className="space-y-1 text-sm">
            <div className="flex justify-between"><span>جمع کل:</span><span className="persian-num font-bold">{formatNumber(subtotal)} ریال</span></div>
            <div className="flex justify-between"><span>تخفیف:</span><span className="persian-num font-bold text-red-600">{formatNumber(discount)} ریال</span></div>
            <div className="flex justify-between text-lg pt-2 border-t border-emerald-200"><span className="font-bold">مبلغ نهایی:</span><span className="font-bold text-emerald-700 persian-num">{formatNumber(total)} ریال</span></div>
          </div>
        </div>
        <button type="submit" className="btn-primary w-full justify-center">✓ صدور فاکتور</button>
      </form>
    </div>
  )
}

function PreInvoicesList() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(() => { sales.listPreInvoices({ page: 1, page_size: 50 }).then((d) => setList(d.items || [])).finally(() => setLoading(false)) }, [])
  return (
    <div>
      <h1 className="text-2xl font-extrabold text-slate-800 mb-4">پیش‌فاکتورها</h1>
      {loading ? <Loading /> : list.length === 0 ? <EmptyState message="پیش‌فاکتوری یافت نشد" icon="📝" /> : (
        <div className="space-y-2">
          {list.map((p) => (
            <div key={p.id} className="card !p-4">
              <div className="flex justify-between mb-1"><div className="font-bold persian-num">{p.pre_invoice_number}</div>
                <span className={`badge ${p.status === 'sent' ? 'badge-blue' : p.status === 'converted' ? 'badge-gray' : 'badge-gold'}`}>{p.status === 'draft' ? 'پیش‌نویس' : p.status === 'sent' ? 'ارسال شده' : p.status === 'converted' ? 'تبدیل شده' : p.status}</span>
              </div>
              <div className="text-sm text-slate-600">{p.customer_name}</div>
              <div className="flex justify-between mt-2"><div className="text-xs text-slate-500 persian-num">{formatDate(p.created_at)}</div><div className="font-bold text-blue-600 persian-num">{formatNumber(p.total)} ریال</div></div>
              {p.status !== 'converted' && <button onClick={async () => { if (confirm('تبدیل به فاکتور؟')) { await sales.convertPreToInvoice(p.id); window.location.reload() } }} className="btn-primary !text-xs !py-1.5 mt-2 w-full justify-center">تبدیل به فاکتور</button>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function PurchaseInvoicesList() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [suppliers, setSuppliers] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [products, setProducts] = useState([])
  const [items, setItems] = useState([])
  const [form, setForm] = useState({ supplier_id: '', warehouse_id: '', discount_amount: 0, tax_amount: 0, shipping_cost: 0, payment_method: 'credit', payment_status: 'unpaid', paid_amount: 0, due_date: '', invoice_date: '', note: '' })

  const load = () => { setLoading(true); aSales.listPurchaseInvoices({ page: 1, page_size: 50 }).then((d) => setList(d.items || [])).finally(() => setLoading(false)) }
  useEffect(() => {
    load()
    aSales.listSuppliers({ page: 1, page_size: 100 }).then((d) => setSuppliers(d.items || []))
    inventory.listWarehouses().then(setWarehouses).catch(() => {})
    catalog.listProducts({ page: 1, page_size: 100 }).then((d) => setProducts(d.items || []))
  }, [])

  const addItem = (p) => {
    setItems([...items, { product_id: p.id, product_name: p.name, product_code: p.code, quantity: 1, unit_price: Number(p.cost || p.price), total_price: Number(p.cost || p.price) }])
  }
  const updateItem = (idx, field, value) => {
    setItems(items.map((it, i) => { if (i !== idx) return it; const u = { ...it, [field]: Number(value) }; u.total_price = u.quantity * u.unit_price; return u }))
  }
  const removeItem = (idx) => setItems(items.filter((_, i) => i !== idx))

  const submit = async (e) => {
    e.preventDefault()
    if (items.length === 0) { alert('اقلام خالی است'); return }
    try {
      const payload = { ...form, items, supplier_id: Number(form.supplier_id), warehouse_id: form.warehouse_id ? Number(form.warehouse_id) : null, discount_amount: Number(form.discount_amount), tax_amount: Number(form.tax_amount), shipping_cost: Number(form.shipping_cost), paid_amount: Number(form.paid_amount) }
      const inv = await aSales.createPurchaseInvoice(payload)
      alert(`✓ فاکتور خرید ثبت شد: ${inv.invoice_number}`)
      setShowForm(false); setItems([]); load()
    } catch (err) { alert('خطا: ' + err.message) }
  }

  const subtotal = items.reduce((s, i) => s + i.total_price, 0)
  const total = subtotal - Number(form.discount_amount || 0) + Number(form.tax_amount || 0) + Number(form.shipping_cost || 0)

  return (
    <div>
      <div className="flex justify-between mb-4">
        <h1 className="text-2xl font-extrabold text-slate-800">فاکتورهای خرید</h1>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary !text-xs">➕ ثبت خرید جدید</button>
      </div>
      {showForm && (
        <form onSubmit={submit} className="card mb-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <select className="input" value={form.supplier_id} onChange={(e) => setForm({ ...form, supplier_id: e.target.value })} required>
              <option value="">انتخاب تأمین‌کننده *</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
            </select>
            <select className="input" value={form.warehouse_id} onChange={(e) => setForm({ ...form, warehouse_id: e.target.value })}>
              <option value="">انتخاب انبار</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            <input className="input persian-num" placeholder="تاریخ فاکتور 1403/..." value={form.invoice_date} onChange={(e) => setForm({ ...form, invoice_date: e.target.value })} />
            <input className="input persian-num" placeholder="سررسید پرداخت" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-40 overflow-y-auto">
            {products.slice(0, 9).map((p) => (
              <button key={p.id} type="button" onClick={() => addItem(p)} className="bg-slate-50 hover:bg-emerald-50 p-2 rounded-xl text-center">
                <div className="text-xl">{p.image}</div><div className="text-xs font-bold truncate">{p.name}</div>
              </button>
            ))}
          </div>
          {items.length > 0 && (
            <div className="space-y-2">
              {items.map((it, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl">
                  <div className="flex-1 text-sm font-bold">{it.product_name}</div>
                  <input type="number" className="input !w-16 !py-1 !text-sm persian-num" value={it.quantity} onChange={(e) => updateItem(idx, 'quantity', e.target.value)} placeholder="تعداد" />
                  <input type="number" className="input !w-24 !py-1 !text-sm persian-num" value={it.unit_price} onChange={(e) => updateItem(idx, 'unit_price', e.target.value)} placeholder="قیمت" />
                  <div className="font-bold text-red-600 persian-num text-sm w-24 text-left">{formatNumber(it.total_price)}</div>
                  <button type="button" onClick={() => removeItem(idx)} className="text-red-500">✕</button>
                </div>
              ))}
            </div>
          )}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <input type="number" className="input persian-num" placeholder="تخفیف" value={form.discount_amount} onChange={(e) => setForm({ ...form, discount_amount: e.target.value })} />
            <input type="number" className="input persian-num" placeholder="مالیات" value={form.tax_amount} onChange={(e) => setForm({ ...form, tax_amount: e.target.value })} />
            <input type="number" className="input persian-num" placeholder="هزینه حمل" value={form.shipping_cost} onChange={(e) => setForm({ ...form, shipping_cost: e.target.value })} />
            <input type="number" className="input persian-num" placeholder="مبلغ پرداخت شده" value={form.paid_amount} onChange={(e) => setForm({ ...form, paid_amount: e.target.value })} />
          </div>
          <div className="bg-red-50 p-3 rounded-xl text-sm flex justify-between"><span>مبلغ کل:</span><span className="font-bold text-red-600 persian-num">{formatNumber(total)} ریال</span></div>
          <button type="submit" className="btn-primary w-full justify-center">ثبت فاکتور خرید</button>
        </form>
      )}
      {loading ? <Loading /> : list.length === 0 ? <EmptyState message="فاکتور خریدی ثبت نشده" icon="🛒" /> : (
        <div className="space-y-2">
          {list.map((p) => (
            <div key={p.id} className="card !p-4">
              <div className="flex justify-between mb-1"><div className="font-bold persian-num">{p.invoice_number}</div>
                <span className={`badge ${p.payment_status === 'paid' ? 'badge-green' : 'badge-gold'}`}>{p.payment_status === 'paid' ? 'پرداخت شده' : p.payment_status === 'partial' ? 'جزئی' : 'پرداخت نشده'}</span>
              </div>
              <div className="text-sm text-slate-600">{p.supplier_name} - {p.items_count} قلم</div>
              <div className="flex justify-between mt-2"><div className="text-xs text-slate-500 persian-num">{p.invoice_date} | سررسید: {p.due_date || '-'}</div><div className="font-bold text-red-600 persian-num">{formatNumber(p.total)} ریال</div></div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function CustomersList() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [tierFilter, setTierFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', tier: 'normal', discount_percent: 0, credit_limit: 0, address: '' })

  const load = () => { setLoading(true); aSales.listCustomers({ search, tier: tierFilter, page: 1, page_size: 100 }).then((d) => setList(d.items || [])).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [search, tierFilter])

  const submit = async (e) => {
    e.preventDefault()
    try {
      await aSales.createCustomer({ ...form, discount_percent: Number(form.discount_percent), credit_limit: Number(form.credit_limit) })
      setShowForm(false); setForm({ name: '', phone: '', tier: 'normal', discount_percent: 0, credit_limit: 0, address: '' }); load()
    } catch (err) { alert('خطا: ' + err.message) }
  }

  const tierColors = { normal: 'badge-gray', special: 'badge-blue', vip: 'badge-gold', wholesale: 'badge-purple' }
  const tierLabels = { normal: 'عادی', special: 'خاص', vip: 'VIP', wholesale: 'عمده' }

  return (
    <div>
      <div className="flex justify-between mb-4">
        <h1 className="text-2xl font-extrabold text-slate-800">مشتریان</h1>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary !text-xs">➕ مشتری جدید</button>
      </div>
      {showForm && (
        <form onSubmit={submit} className="card mb-4 grid grid-cols-2 gap-3">
          <input className="input" placeholder="نام *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="input persian-num" placeholder="تلفن" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <select className="input" value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>
            <option value="normal">عادی</option><option value="special">خاص</option><option value="vip">VIP</option><option value="wholesale">عمده</option>
          </select>
          <input type="number" className="input persian-num" placeholder="تخفیف خودکار (٪)" value={form.discount_percent} onChange={(e) => setForm({ ...form, discount_percent: e.target.value })} />
          <input type="number" className="input persian-num" placeholder="سقف اعتبار" value={form.credit_limit} onChange={(e) => setForm({ ...form, credit_limit: e.target.value })} />
          <textarea className="input col-span-2" placeholder="آدرس" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <button type="submit" className="btn-primary col-span-2">ثبت مشتری</button>
        </form>
      )}
      <div className="card !p-3 mb-4 flex gap-2">
        <input type="text" className="input !text-sm" placeholder="جستجو..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input !text-sm !w-40" value={tierFilter} onChange={(e) => setTierFilter(e.target.value)}>
          <option value="">همه طبقات</option><option value="normal">عادی</option><option value="special">خاص</option><option value="vip">VIP</option><option value="wholesale">عمده</option>
        </select>
      </div>
      {loading ? <Loading /> : list.length === 0 ? <EmptyState message="مشتری یافت نشد" icon="👥" /> : (
        <div className="space-y-2">
          {list.map((c) => (
            <div key={c.id} className="card !p-4">
              <div className="flex justify-between mb-1">
                <div><span className="font-bold">{c.name}</span> <span className={`badge ${tierColors[c.tier]} !text-[10px]`}>{tierLabels[c.tier]}</span></div>
                <div className={`font-bold persian-num ${c.current_balance < 0 ? 'text-red-600' : c.current_balance > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
                  {formatNumber(Math.abs(c.current_balance))} {c.current_balance < 0 ? 'بدهکار' : c.current_balance > 0 ? 'بستانکار' : 'تسویه'}
                </div>
              </div>
              <div className="text-xs text-slate-500 persian-num">{c.code} - {c.phone || 'بدون تلفن'} | خرید: {formatNumber(c.total_purchases)} | اعتبار: {formatNumber(c.credit_limit)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function SuppliersList() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', contact_person: '', address: '' })

  const load = () => { setLoading(true); aSales.listSuppliers({ page: 1, page_size: 100 }).then((d) => setList(d.items || [])).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [])
  const submit = async (e) => { e.preventDefault(); try { await aSales.createSupplier(form); setShowForm(false); setForm({ name: '', phone: '', contact_person: '', address: '' }); load() } catch (err) { alert('خطا: ' + err.message) } }

  return (
    <div>
      <div className="flex justify-between mb-4">
        <h1 className="text-2xl font-extrabold text-slate-800">تأمین‌کنندگان</h1>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary !text-xs">➕ تأمین‌کننده جدید</button>
      </div>
      {showForm && (
        <form onSubmit={submit} className="card mb-4 grid grid-cols-2 gap-3">
          <input className="input" placeholder="نام *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="input persian-num" placeholder="تلفن" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <input className="input" placeholder="نام فرد ارتباطی" value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} />
          <textarea className="input col-span-2" placeholder="آدرس" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <button type="submit" className="btn-primary col-span-2">ثبت</button>
        </form>
      )}
      {loading ? <Loading /> : list.length === 0 ? <EmptyState message="تأمین‌کننده‌ای ثبت نشده" icon="🏭" /> : (
        <div className="space-y-2">
          {list.map((s) => (
            <div key={s.id} className="card !p-4">
              <div className="flex justify-between mb-1"><div className="font-bold">{s.name}</div>
                <div className={`font-bold persian-num ${s.current_balance > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                  {formatNumber(Math.abs(s.current_balance))} {s.current_balance > 0 ? 'بدهکار' : 'تسویه'}
                </div>
              </div>
              <div className="text-xs text-slate-500 persian-num">{s.code} - {s.phone || ''} | {s.contact_person || ''}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ChecksList() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ check_type: 'received', party_name: '', amount: '', bank_name: '', due_date: '', note: '' })

  const load = () => { setLoading(true); aSales.listChecks({ check_type: typeFilter, page: 1, page_size: 100 }).then((d) => setList(d.items || [])).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [typeFilter])

  const submit = async (e) => {
    e.preventDefault()
    try { await aSales.createCheck({ ...form, amount: Number(form.amount) }); setShowForm(false); setForm({ check_type: 'received', party_name: '', amount: '', bank_name: '', due_date: '', note: '' }); load() }
    catch (err) { alert('خطا: ' + err.message) }
  }

  return (
    <div>
      <div className="flex justify-between mb-4">
        <h1 className="text-2xl font-extrabold text-slate-800">مدیریت چک‌ها</h1>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary !text-xs">➕ ثبت چک</button>
      </div>
      {showForm && (
        <form onSubmit={submit} className="card mb-4 grid grid-cols-2 gap-3">
          <select className="input" value={form.check_type} onChange={(e) => setForm({ ...form, check_type: e.target.value })}>
            <option value="received">دریافتی از مشتری</option><option value="issued">پرداختی به تأمین‌کننده</option>
          </select>
          <input className="input" placeholder="نام طرف *" value={form.party_name} onChange={(e) => setForm({ ...form, party_name: e.target.value })} required />
          <input type="number" className="input persian-num" placeholder="مبلغ *" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
          <input className="input" placeholder="نام بانک" value={form.bank_name} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} />
          <input className="input persian-num" placeholder="سررسید 1403/..." value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} required />
          <textarea className="input col-span-2" placeholder="توضیحات" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          <button type="submit" className="btn-primary col-span-2">ثبت چک</button>
        </form>
      )}
      <div className="card !p-3 mb-4 flex gap-2">
        <button onClick={() => setTypeFilter('')} className={`btn !text-xs !py-1.5 ${!typeFilter ? 'btn-primary' : 'btn-secondary'}`}>همه</button>
        <button onClick={() => setTypeFilter('received')} className={`btn !text-xs !py-1.5 ${typeFilter === 'received' ? 'btn-primary' : 'btn-secondary'}`}>دریافتی</button>
        <button onClick={() => setTypeFilter('issued')} className={`btn !text-xs !py-1.5 ${typeFilter === 'issued' ? 'btn-primary' : 'btn-secondary'}`}>پرداختی</button>
      </div>
      {loading ? <Loading /> : list.length === 0 ? <EmptyState message="چکی ثبت نشده" icon="🏧" /> : (
        <div className="space-y-2">
          {list.map((c) => (
            <div key={c.id} className="card !p-4">
              <div className="flex justify-between mb-1">
                <div className="font-bold persian-num">{c.check_number}</div>
                <span className={`badge ${c.check_type === 'received' ? 'badge-green' : 'badge-red'}`}>{c.check_type === 'received' ? 'دریافتی' : 'پرداختی'}</span>
              </div>
              <div className="text-sm text-slate-600">{c.party_name} - {c.bank_name}</div>
              <div className="flex justify-between mt-2">
                <div className="text-xs text-slate-500 persian-num">سررسید: {c.due_date} | {c.status === 'pending' ? 'در جریان' : c.status === 'cleared' ? 'تسویه شده' : c.status}</div>
                <div className="font-bold persian-num">{formatNumber(c.amount)} ریال</div>
              </div>
              {c.status === 'pending' && (
                <button onClick={async () => { await aSales.updateCheckStatus(c.id, 'cleared'); load() }} className="btn-success !text-xs !py-1.5 mt-2 w-full justify-center">✓ تأیید تسویه</button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function CashManagement() {
  const [accounts, setAccounts] = useState([])
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ account_id: '', transaction_type: 'deposit', amount: '', party_name: '', payment_method: 'cash', description: '' })

  const load = () => {
    setLoading(true)
    Promise.all([aSales.listBankAccounts(), aSales.listCashTransactions({ page: 1, page_size: 50 })]).then(([a, t]) => {
      setAccounts(a); setTransactions(t.items || [])
    }).finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [])

  const submit = async (e) => {
    e.preventDefault()
    try {
      await aSales.createCashTransaction({ ...form, account_id: Number(form.account_id), amount: Number(form.amount) })
      setShowForm(false); setForm({ account_id: '', transaction_type: 'deposit', amount: '', party_name: '', payment_method: 'cash', description: '' }); load()
    } catch (err) { alert('خطا: ' + err.message) }
  }

  return (
    <div>
      <div className="flex justify-between mb-4">
        <h1 className="text-2xl font-extrabold text-slate-800">صندوق و بانک</h1>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary !text-xs">➕ ثبت تراکنش</button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        {accounts.map((a) => (
          <div key={a.id} className="card !p-3 text-center">
            <div className="text-2xl mb-1">{a.account_type === 'cash' ? '💵' : '🏦'}</div>
            <div className="font-bold text-sm">{a.name}</div>
            <div className="text-xs text-slate-500">{a.bank_name || 'صندوق'}</div>
            <div className="font-bold text-emerald-600 persian-num mt-1">{formatNumber(a.balance)}</div>
            <div className="text-[10px] text-slate-400">ریال</div>
          </div>
        ))}
      </div>
      {showForm && (
        <form onSubmit={submit} className="card mb-4 grid grid-cols-2 gap-3">
          <select className="input" value={form.account_id} onChange={(e) => setForm({ ...form, account_id: e.target.value })} required>
            <option value="">انتخاب حساب *</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <select className="input" value={form.transaction_type} onChange={(e) => setForm({ ...form, transaction_type: e.target.value })}>
            <option value="deposit">واریز</option><option value="withdraw">برداشت</option>
          </select>
          <input type="number" className="input persian-num" placeholder="مبلغ *" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
          <input className="input" placeholder="نام طرف" value={form.party_name} onChange={(e) => setForm({ ...form, party_name: e.target.value })} />
          <select className="input" value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })}>
            <option value="cash">نقدی</option><option value="card">کارتی</option><option value="transfer">انتقال</option>
          </select>
          <textarea className="input col-span-2" placeholder="توضیحات" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <button type="submit" className="btn-primary col-span-2">ثبت</button>
        </form>
      )}
      {loading ? <Loading /> : (
        <div className="card !p-0 overflow-hidden">
          <table className="data-table">
            <thead><tr><th>شماره</th><th>نوع</th><th>طرف</th><th>حساب</th><th>مبلغ</th><th>تاریخ</th></tr></thead>
            <tbody>
              {transactions.length === 0 ? <tr><td colSpan={6} className="text-center py-8 text-slate-400">تراکنشی ثبت نشده</td></tr> : transactions.map((t) => (
                <tr key={t.id}>
                  <td className="persian-num font-bold">{t.transaction_number}</td>
                  <td><span className={`badge ${t.transaction_type === 'deposit' ? 'badge-green' : 'badge-red'}`}>{t.transaction_type === 'deposit' ? 'واریز' : 'برداشت'}</span></td>
                  <td>{t.party_name || '-'}</td>
                  <td>{t.account_name}</td>
                  <td className={`persian-num font-bold ${t.transaction_type === 'deposit' ? 'text-emerald-600' : 'text-red-600'}`}>{formatNumber(t.amount)}</td>
                  <td className="persian-num text-xs">{t.transaction_date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function SettlementsList() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [customers, setCustomers] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ customer_id: '', amount: '', method: 'cash', note: '', settlement_date: '' })

  const load = () => { setLoading(true); aSales.listSettlements({ page: 1, page_size: 50 }).then((d) => setList(d.items || [])).finally(() => setLoading(false)) }
  useEffect(() => { load(); aSales.listCustomers({ page: 1, page_size: 100 }).then((d) => setCustomers(d.items || [])) }, [])

  const submit = async (e) => {
    e.preventDefault()
    try { await aSales.createSettlement({ ...form, customer_id: Number(form.customer_id), amount: Number(form.amount) }); setShowForm(false); setForm({ customer_id: '', amount: '', method: 'cash', note: '', settlement_date: '' }); load() }
    catch (err) { alert('خطا: ' + err.message) }
  }

  return (
    <div>
      <div className="flex justify-between mb-4">
        <h1 className="text-2xl font-extrabold text-slate-800">تسویه حساب</h1>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary !text-xs">➕ تسویه جدید</button>
      </div>
      {showForm && (
        <form onSubmit={submit} className="card mb-4 grid grid-cols-2 gap-3">
          <select className="input" value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })} required>
            <option value="">انتخاب مشتری *</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.name} - مانده: {formatNumber(c.current_balance)}</option>)}
          </select>
          <input type="number" className="input persian-num" placeholder="مبلغ تسویه *" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
          <select className="input" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
            <option value="cash">نقدی</option><option value="check">چک</option><option value="bank_transfer">انتقال بانکی</option><option value="offset">تهاتر</option>
          </select>
          <input className="input persian-num" placeholder="تاریخ" value={form.settlement_date} onChange={(e) => setForm({ ...form, settlement_date: e.target.value })} />
          <textarea className="input col-span-2" placeholder="توضیحات" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          <button type="submit" className="btn-primary col-span-2">ثبت تسویه</button>
        </form>
      )}
      {loading ? <Loading /> : list.length === 0 ? <EmptyState message="تسویه‌ای ثبت نشده" icon="⚖️" /> : (
        <div className="space-y-2">
          {list.map((s) => (
            <div key={s.id} className="card !p-4">
              <div className="flex justify-between mb-1"><div className="font-bold persian-num">{s.settlement_number}</div>
                <span className="badge badge-green">{s.settlement_method === 'cash' ? 'نقدی' : s.settlement_method === 'check' ? 'چک' : s.settlement_method === 'bank_transfer' ? 'بانکی' : 'تهاتر'}</span>
              </div>
              <div className="text-sm text-slate-600">{s.customer_name}</div>
              <div className="text-xs text-slate-500 persian-num mt-1">مانده قبلی: {formatNumber(s.previous_balance)} → مانده جدید: {formatNumber(s.new_balance)}</div>
              <div className="flex justify-between mt-2"><div className="text-xs text-slate-500 persian-num">{s.settlement_date}</div><div className="font-bold text-emerald-600 persian-num">{formatNumber(s.settlement_amount)} ریال</div></div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ReportsPage() {
  const [tab, setTab] = useState('profit-loss')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    const fetcher = {
      'profit-loss': () => aSales.reportProfitLoss({}),
      'customer-balance': () => aSales.reportCustomerBalance({}),
      'best-sellers': () => aSales.reportBestSellers({ limit: 10 }),
      'agent-performance': () => aSales.reportAgentPerformance(),
      'checks-calendar': () => aSales.reportChecksCalendar({ days_ahead: 60 }),
      'sales-daily': () => aSales.reportSalesDaily({}),
    }[tab]
    fetcher().then(setData).finally(() => setLoading(false))
  }, [tab])

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-slate-800 mb-4">گزارش‌های جامع</h1>
      <div className="grid grid-cols-3 md:grid-cols-6 gap-2 mb-4">
        {[{v:'profit-loss',l:'سود و زیان',i:'💰'},{v:'customer-balance',l:'تراز اشخاص',i:'⚖️'},{v:'best-sellers',l:'پرفروش‌ها',i:'🔥'},{v:'agent-performance',l:'عملکرد کارشناس',i:'📊'},{v:'checks-calendar',l:'سررسید چک',i:'🏧'},{v:'sales-daily',l:'فروش روزانه',i:'📈'}].map(t => (
          <button key={t.v} onClick={() => setTab(t.v)} className={`btn !text-xs !py-2 ${tab === t.v ? 'btn-primary' : 'btn-secondary'}`}>{t.i} {t.l}</button>
        ))}
      </div>
      {loading ? <Loading /> : (
        <div className="card">
          {tab === 'profit-loss' && data && (
            <div className="space-y-3">
              <h3 className="font-bold text-slate-800">گزارش سود و زیان</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div className="bg-emerald-50 p-3 rounded-xl"><div className="text-xs text-slate-500">فروش</div><div className="font-bold text-emerald-600 persian-num">{formatNumber(data.total_sales)}</div></div>
                <div className="bg-red-50 p-3 rounded-xl"><div className="text-xs text-slate-500">خرید</div><div className="font-bold text-red-600 persian-num">{formatNumber(data.total_purchases)}</div></div>
                <div className="bg-blue-50 p-3 rounded-xl"><div className="text-xs text-slate-500">هزینه کالا</div><div className="font-bold text-blue-600 persian-num">{formatNumber(data.total_cost)}</div></div>
                <div className="bg-amber-50 p-3 rounded-xl"><div className="text-xs text-slate-500">سود ناخالص</div><div className="font-bold text-amber-600 persian-num">{formatNumber(data.gross_profit)}</div></div>
                <div className="bg-purple-50 p-3 rounded-xl"><div className="text-xs text-slate-500">هزینه‌ها</div><div className="font-bold text-purple-600 persian-num">{formatNumber(data.total_expenses)}</div></div>
                <div className="bg-emerald-100 p-3 rounded-xl"><div className="text-xs text-slate-500">سود خالص</div><div className="font-bold text-emerald-700 persian-num">{formatNumber(data.net_profit)}</div></div>
              </div>
            </div>
          )}
          {tab === 'customer-balance' && data && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="bg-red-50 p-3 rounded-xl"><div className="text-xs">بدهکاران</div><div className="font-bold text-red-600 persian-num">{formatNumber(data.total_debt)}</div></div>
                <div className="bg-emerald-50 p-3 rounded-xl"><div className="text-xs">بستانکاران</div><div className="font-bold text-emerald-600 persian-num">{formatNumber(data.total_credit)}</div></div>
                <div className="bg-blue-50 p-3 rounded-xl"><div className="text-xs">تعداد مشتریان</div><div className="font-bold text-blue-600 persian-num">{formatNumber(data.total_customers)}</div></div>
              </div>
              <table className="data-table">
                <thead><tr><th>مشتری</th><th>طبقه</th><th>مانده</th><th>وضعیت</th></tr></thead>
                <tbody>
                  {data.items.map((c) => (
                    <tr key={c.id}><td className="font-bold">{c.name}</td><td>{c.tier}</td>
                      <td className={`persian-num font-bold ${c.balance < 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatNumber(Math.abs(c.balance))}</td>
                      <td><span className={`badge ${c.status === 'debtor' ? 'badge-red' : c.status === 'creditor' ? 'badge-green' : 'badge-gray'}`}>{c.status === 'debtor' ? 'بدهکار' : c.status === 'creditor' ? 'بستانکار' : 'تسویه'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {tab === 'best-sellers' && data && (
            <table className="data-table">
              <thead><tr><th>رتبه</th><th>محصول</th><th>تعداد فروش</th><th>درآمد</th></tr></thead>
              <tbody>
                {data.items.map((p, i) => (
                  <tr key={i}><td className="persian-num font-bold">{i+1}</td><td className="font-bold">{p.name}</td><td className="persian-num">{formatNumber(p.qty)}</td><td className="persian-num font-bold text-emerald-600">{formatNumber(p.revenue)}</td></tr>
                ))}
              </tbody>
            </table>
          )}
          {tab === 'agent-performance' && data && (
            <table className="data-table">
              <thead><tr><th>کارشناس</th><th>تعداد فاکتور</th><th>مجموع فروش</th><th>تخفیف داده شده</th></tr></thead>
              <tbody>
                {data.items.map((a, i) => (
                  <tr key={i}><td className="font-bold">{a.agent_name}</td><td className="persian-num">{a.invoices_count}</td><td className="persian-num font-bold text-emerald-600">{formatNumber(a.total_sales)}</td><td className="persian-num text-red-600">{formatNumber(a.total_discount)}</td></tr>
                ))}
              </tbody>
            </table>
          )}
          {tab === 'checks-calendar' && data && (
            <table className="data-table">
              <thead><tr><th>شماره چک</th><th>نوع</th><th>طرف</th><th>مبلغ</th><th>سررسید</th><th>روزهای باقی‌مانده</th></tr></thead>
              <tbody>
                {data.items.length === 0 ? <tr><td colSpan={6} className="text-center py-8 text-slate-400">چک معوقی وجود ندارد</td></tr> : data.items.map((c) => (
                  <tr key={c.id}>
                    <td className="persian-num font-bold">{c.check_number}</td>
                    <td><span className={`badge ${c.check_type === 'received' ? 'badge-green' : 'badge-red'}`}>{c.check_type === 'received' ? 'دریافتی' : 'پرداختی'}</span></td>
                    <td>{c.party_name}</td>
                    <td className="persian-num font-bold">{formatNumber(c.amount)}</td>
                    <td className="persian-num">{c.due_date}</td>
                    <td><span className={`badge ${c.status === 'overdue' ? 'badge-red' : c.status === 'due_soon' ? 'badge-gold' : 'badge-green'}`}>{c.days_left < 0 ? `${Math.abs(c.days_left)} روز گذشته` : `${c.days_left} روز`}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {tab === 'sales-daily' && data && (
            <table className="data-table">
              <thead><tr><th>تاریخ</th><th>تعداد فاکتور</th><th>مجموع فروش</th><th>تخفیف</th></tr></thead>
              <tbody>
                {data.items.length === 0 ? <tr><td colSpan={4} className="text-center py-8 text-slate-400">داده‌ای موجود نیست</td></tr> : data.items.map((d, i) => (
                  <tr key={i}><td className="persian-num">{d.date}</td><td className="persian-num">{d.count}</td><td className="persian-num font-bold text-emerald-600">{formatNumber(d.total)}</td><td className="persian-num text-red-600">{formatNumber(d.discount)}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}
