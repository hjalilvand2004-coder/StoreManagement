import { useState, useEffect } from 'react'
import { Routes, Route, useNavigate } from 'react-router-dom'
import { orders } from '../../api'
import { formatNumber, formatDate, ORDER_STATUS } from '../../utils'
import { useApp } from '../../store/AppContext'
import { Loading, EmptyState } from '../../components/Loading'

export default function DeliveryLayout() {
  const { user, loading } = useApp()
  const navigate = useNavigate()
  useEffect(() => { if (!loading && (!user || user.role !== 'delivery')) navigate('/login?redirect=/delivery') }, [user, loading])
  if (loading) return <Loading />
  if (!user || user.role !== 'delivery') return null
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="text-white px-4 py-4 shadow-lg" style={{ background: 'linear-gradient(135deg, #14b8a6, #0d9488)' }}>
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="text-2xl">🚚</div>
            <div><div className="font-bold">پنل پیک</div><div className="text-xs text-teal-100 persian-num">{user.name} {user.family}</div></div>
          </div>
          <div className="text-xs text-teal-100 persian-num">{formatDate(new Date().toISOString())}</div>
        </div>
      </header>
      <main className="max-w-3xl mx-auto p-4"><Routes><Route index element={<DeliveryOrders />} /></Routes></main>
    </div>
  )
}

function DeliveryOrders() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [stats, setStats] = useState({ active: 0, delivered: 0 })
  const load = () => { setLoading(true); orders.deliveryAssigned().then((d) => { setList(d); setStats({ active: d.filter(o => o.status !== 'delivered').length, delivered: d.filter(o => o.status === 'delivered').length }) }).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [])
  const markDelivered = async (id) => { if (!confirm('تأیید تحویل؟')) return; try { await orders.markDelivered(id); load(); setSelected(null); alert('✓ تحویل داده شد') } catch (err) { alert('خطا: ' + err.message) } }

  if (selected) {
    return (
      <div>
        <button onClick={() => setSelected(null)} className="btn-secondary mb-4">→ بازگشت</button>
        <h1 className="text-xl font-bold text-slate-800 mb-4">سفارش {selected.order_number}</h1>
        <div className="card mb-4">
          <h3 className="font-bold mb-2">📍 آدرس تحویل</h3>
          {selected.address ? (
            <div className="text-sm text-slate-700 space-y-1">
              <div className="font-bold">{selected.address.title}</div>
              <div className="persian-num">{selected.address.province} - {selected.address.city}</div>
              <div>{selected.address.address}</div>
              <div className="persian-num mt-2">📞 {selected.address.phone}</div>
            </div>
          ) : <div className="text-slate-500">آدرس موجود نیست</div>}
        </div>
        <div className="card mb-4">
          <h3 className="font-bold mb-2">📦 اقلام</h3>
          <div className="space-y-2">
            {(selected.items || []).map((item) => (
              <div key={item.id} className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl">
                <div className="product-image !w-12 !h-12 flex-shrink-0">{item.product_image}</div>
                <div className="flex-1"><div className="font-bold text-sm">{item.product_name}</div><div className="text-xs text-slate-500 persian-num">{item.quantity} × {formatNumber(item.unit_price)}</div></div>
                <div className="font-bold text-teal-600 text-sm persian-num">{formatNumber(item.total_price)}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between font-bold"><span>مبلغ کل:</span><span className="text-teal-600 persian-num">{formatNumber(selected.total)} ریال</span></div>
        </div>
        <div className="card mb-4">
          <h3 className="font-bold mb-2">💳 وضعیت پرداخت</h3>
          <div className="text-sm space-y-1">
            <div>روش: {selected.payment_method === 'cod' ? 'پرداخت در محل' : selected.payment_method === 'wallet' ? 'کیف پول' : 'آنلاین'}</div>
            <div>وضعیت: {selected.payment_status === 'paid' ? '✓ پرداخت شده' : selected.payment_status === 'cod' ? '⏳ در محل' : '✗ پرداخت نشده'}</div>
          </div>
        </div>
        <button onClick={() => markDelivered(selected.id)} disabled={selected.status === 'delivered'} className="btn-success w-full justify-center">
          {selected.status === 'delivered' ? '✓ تحویل شده' : '✓ تأیید تحویل'}
        </button>
      </div>
    )
  }
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="stat-card stat-card-blue !p-3"><div className="stat-icon stat-icon-blue !w-10 !h-10 !text-xl">📦</div><div className="stat-label">فعال</div><div className="stat-value text-xl persian-num">{formatNumber(stats.active)}</div></div>
        <div className="stat-card stat-card-green !p-3"><div className="stat-icon stat-icon-green !w-10 !h-10 !text-xl">✅</div><div className="stat-label">تحویل شده</div><div className="stat-value text-xl persian-num">{formatNumber(stats.delivered)}</div></div>
      </div>
      <h2 className="text-lg font-bold text-slate-800 mb-3">سفارش‌های شما</h2>
      {loading ? <Loading /> : list.length === 0 ? <EmptyState message="سفارشی به شما اختصاص ندارد" icon="📭" /> : (
        <div className="space-y-2">
          {list.map((o) => (
            <div key={o.id} className="card !p-3 cursor-pointer hover:bg-slate-50" onClick={() => setSelected(o)}>
              <div className="flex items-center justify-between mb-1"><div className="font-bold text-sm persian-num">{o.order_number}</div><span className={`badge status-${o.status}`}>{o.status_label}</span></div>
              <div className="text-xs text-slate-500 persian-num">{formatDate(o.created_at)}</div>
              <div className="text-sm text-slate-700 mt-1">{o.address ? `📍 ${o.address.city} - ${o.address.address?.slice(0, 30)}...` : 'آدرس موجود نیست'}</div>
              <div className="text-xs text-slate-500 mt-1 persian-num">{o.items_count} کالا | {formatNumber(o.total)} ریال</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
