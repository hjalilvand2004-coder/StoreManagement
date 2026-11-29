import { useState, useEffect } from 'react'
import { inventory } from '../../api'
import { formatNumber, formatCurrency } from '../../utils'
import { Loading, EmptyState } from '../../components/Loading'
import Modal from '../../components/Modal'

export default function InventoryPanel() {
  const [warehouses, setWarehouses] = useState([])
  const [stock, setStock] = useState([])
  const [transactions, setTransactions] = useState([])
  const [stockTakes, setStockTakes] = useState([])
  const [tab, setTab] = useState('stock')
  const [loading, setLoading] = useState(true)
  const [showTransModal, setShowTransModal] = useState(false)
  const [transForm, setTransForm] = useState({
    warehouse_id: '', product_id: '', quantity: '', transaction_type: 'receipt', note: '',
  })
  const [products, setProducts] = useState([])

  const load = () => {
    setLoading(true)
    Promise.all([
      inventory.listWarehouses(),
      inventory.listStock({ page: 1, page_size: 50 }),
      inventory.listTransactions({ page: 1, page_size: 20 }),
      inventory.listStockTakes({ page: 1, page_size: 10 }),
    ]).then(([w, s, t, st]) => {
      setWarehouses(w)
      setStock(s.items || [])
      setTransactions(t.items || [])
      setStockTakes(st.items || [])
    }).finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    import('../../api').then(({ catalog }) => catalog.listProducts({ page: 1, page_size: 100 }).then((d) => setProducts(d.items || [])))
  }, [])

  const submitTransaction = async (e) => {
    e.preventDefault()
    try {
      await inventory.createTransaction({
        ...transForm,
        warehouse_id: Number(transForm.warehouse_id),
        product_id: Number(transForm.product_id),
        quantity: Number(transForm.quantity),
      })
      setShowTransModal(false)
      setTransForm({ warehouse_id: '', product_id: '', quantity: '', transaction_type: 'receipt', note: '' })
      load()
    } catch (err) { alert('خطا: ' + err.message) }
  }

  if (loading) return <Loading />

  return (
    <div className="space-y-6">
      <div className="flex justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800">سامانه انبارداری</h1>
          <p className="text-sm text-slate-500">مدیریت کامل انبار، رسید/حواله، انبارگردانی</p>
        </div>
        <button onClick={() => setShowTransModal(true)} className="btn-primary">+ ثبت تراکنش</button>
      </div>

      {/* Warehouses */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {warehouses.map((w) => (
          <div key={w.id} className="card !p-3 text-center">
            <div className="text-2xl mb-1">🏭</div>
            <div className="font-bold text-sm">{w.name}</div>
            <div className="text-xs text-slate-500 persian-num">{w.products_count} محصول</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 bg-slate-100 p-1 rounded-xl">
        <button onClick={() => setTab('stock')} className={`tab flex-1 ${tab === 'stock' ? 'tab-active' : 'tab-inactive'}`}>موجودی</button>
        <button onClick={() => setTab('transactions')} className={`tab flex-1 ${tab === 'transactions' ? 'tab-active' : 'tab-inactive'}`}>تراکنش‌ها</button>
        <button onClick={() => setTab('stock-takes')} className={`tab flex-1 ${tab === 'stock-takes' ? 'tab-active' : 'tab-inactive'}`}>انبارگردانی</button>
      </div>

      {tab === 'stock' && (
        <div className="card !p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr>
                <th>محصول</th><th>انبار</th><th>موجودی</th><th>قیمت واحد</th><th>ارزش</th>
              </tr></thead>
              <tbody>
                {stock.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-8 text-slate-400">موجودی یافت نشد</td></tr>
                ) : stock.map((s, i) => (
                  <tr key={i}>
                    <td className="font-bold">{s.product_name}</td>
                    <td>{s.warehouse_name}</td>
                    <td className="persian-num font-bold">{formatNumber(s.quantity)}</td>
                    <td className="persian-num">{formatNumber(s.unit_price)}</td>
                    <td className="persian-num font-bold text-emerald-600">{formatNumber(s.total_value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'transactions' && (
        <div className="card !p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr>
                <th>شماره</th><th>نوع</th><th>محصول</th><th>انبار</th><th>تعداد</th><th>تاریخ</th>
              </tr></thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-8 text-slate-400">تراکنشی یافت نشد</td></tr>
                ) : transactions.map((t) => (
                  <tr key={t.id}>
                    <td className="persian-num font-bold">{t.transaction_number}</td>
                    <td><span className={`badge ${t.transaction_type === 'receipt' ? 'badge-green' : t.transaction_type === 'issue' ? 'badge-red' : 'badge-blue'}`}>
                      {t.transaction_type === 'receipt' ? 'رسید' : t.transaction_type === 'issue' ? 'حواله' : t.transaction_type === 'transfer_in' ? 'ورود انتقال' : t.transaction_type === 'transfer_out' ? 'خروج انتقال' : 'تعدیل'}
                    </span></td>
                    <td>{t.product_name}</td>
                    <td>{t.warehouse_name}</td>
                    <td className="persian-num font-bold">{formatNumber(t.quantity)}</td>
                    <td className="persian-num text-xs">{t.transaction_date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'stock-takes' && (
        <div className="space-y-2">
          {stockTakes.length === 0 ? <EmptyState message="انبارگردانی ثبت نشده" icon="📋" /> : stockTakes.map((s) => (
            <div key={s.id} className="card !p-4">
              <div className="flex justify-between mb-1">
                <div className="font-bold persian-num">{s.take_number}</div>
                <span className={`badge ${s.status === 'completed' ? 'badge-green' : 'badge-gold'}`}>
                  {s.status === 'in_progress' ? 'در حال انجام' : s.status === 'completed' ? 'تکمیل شده' : 'لغو شده'}
                </span>
              </div>
              <div className="text-sm text-slate-600">{s.warehouse_name}</div>
              <div className="text-xs text-slate-500 persian-num mt-1">{s.items_count} قلم - شروع: {s.start_date}</div>
            </div>
          ))}
        </div>
      )}

      {/* Transaction Modal */}
      <Modal open={showTransModal} onClose={() => setShowTransModal(false)} title="ثبت تراکنش انبار" icon="📦">
        <form onSubmit={submitTransaction} className="space-y-3">
          <div>
            <label className="label">انبار</label>
            <select className="input" value={transForm.warehouse_id} onChange={(e) => setTransForm({ ...transForm, warehouse_id: e.target.value })} required>
              <option value="">انتخاب کنید</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">محصول</label>
            <select className="input" value={transForm.product_id} onChange={(e) => setTransForm({ ...transForm, product_id: e.target.value })} required>
              <option value="">انتخاب کنید</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">نوع تراکنش</label>
            <select className="input" value={transForm.transaction_type} onChange={(e) => setTransForm({ ...transForm, transaction_type: e.target.value })}>
              <option value="receipt">رسید ورود</option>
              <option value="issue">حواله خروج</option>
              <option value="adjustment">تعدیل</option>
            </select>
          </div>
          <div>
            <label className="label">تعداد</label>
            <input type="number" className="input persian-num" value={transForm.quantity} onChange={(e) => setTransForm({ ...transForm, quantity: e.target.value })} required />
          </div>
          <div>
            <label className="label">توضیحات</label>
            <textarea className="input" rows={2} value={transForm.note} onChange={(e) => setTransForm({ ...transForm, note: e.target.value })} />
          </div>
          <button type="submit" className="btn-primary w-full justify-center">ثبت</button>
        </form>
      </Modal>
    </div>
  )
}
