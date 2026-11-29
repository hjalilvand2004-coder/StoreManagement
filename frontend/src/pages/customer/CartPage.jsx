import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { orders, auth } from '../../api'
import { formatNumber } from '../../utils'
import { Loading, EmptyState } from '../../components/Loading'
import { useApp } from '../../store/AppContext'

export default function CartPage() {
  const navigate = useNavigate()
  const { token, refreshCartCount } = useApp()
  const [cart, setCart] = useState(null)
  const [loading, setLoading] = useState(true)
  const [addresses, setAddresses] = useState([])
  const [selectedAddress, setSelectedAddress] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('online')
  const [shippingMethod, setShippingMethod] = useState('standard')
  const [discountCode, setDiscountCode] = useState('')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadCart = async () => {
    setLoading(true)
    try { setCart(await orders.getCart()) } finally { setLoading(false) }
  }

  useEffect(() => {
    if (!token) { navigate('/login?redirect=/cart'); return }
    loadCart()
    auth.listAddresses().then(setAddresses).catch(() => {})
  }, [token])

  useEffect(() => {
    if (addresses.length > 0 && !selectedAddress) {
      const def = addresses.find(a => a.is_default) || addresses[0]
      setSelectedAddress(def.id)
    }
  }, [addresses])

  const updateQty = async (pid, qty) => {
    if (qty <= 0) await orders.deleteCartItem(pid)
    else await orders.updateCartItem(pid, qty)
    await loadCart(); await refreshCartCount()
  }

  const handleRemove = async (pid) => {
    if (!confirm('حذف این کالا؟')) return
    await orders.deleteCartItem(pid); await loadCart(); await refreshCartCount()
  }

  const handleCheckout = async () => {
    if (!selectedAddress) { alert('یک آدرس انتخاب کنید'); return }
    setSubmitting(true)
    try {
      const order = await orders.checkout({
        address_id: parseInt(selectedAddress), payment_method: paymentMethod,
        shipping_method: shippingMethod, note, discount_code: discountCode || null,
      })
      if (paymentMethod === 'online') {
        const pay = await orders.paymentRequest(order.id)
        const verify = await orders.paymentVerify(pay.authority)
        alert(`✓ پرداخت موفق! کد پیگیری: ${verify.ref_id}\nسفارش: ${order.order_number}`)
      } else if (paymentMethod === 'wallet') {
        alert(`✓ پرداخت با کیف پول\nسفارش: ${order.order_number}`)
      } else {
        alert(`✓ سفارش ثبت شد (پرداخت در محل)\nسفارش: ${order.order_number}`)
      }
      await refreshCartCount()
      navigate('/account/orders')
    } catch (e) { alert('خطا: ' + e.message) } finally { setSubmitting(false) }
  }

  if (loading) return <Loading message="بارگذاری سبد خرید..." />

  if (!cart || !cart.items || cart.items.length === 0) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-slate-800 mb-4">سبد خرید</h1>
        <EmptyState message="سبد خرید شما خالی است" icon="🛒" />
        <div className="text-center mt-4"><Link to="/products" className="btn-primary">مشاهده محصولات</Link></div>
      </div>
    )
  }

  const shippingCost = cart.total >= 500000 ? 0 : (shippingMethod === 'express' ? 120000 : 50000)
  const grandTotal = cart.total + shippingCost

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800 mb-6">سبد خرید ({cart.total_items} کالا)</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          {cart.items.map((item) => (
            <div key={item.id} className="card !p-3 flex gap-3 items-center">
              <div className="product-image !w-20 !h-20 flex-shrink-0">{item.product?.image || '📦'}</div>
              <div className="flex-1 min-w-0">
                <Link to={`/products/${item.product?.slug || item.product?.id}`} className="font-bold text-slate-800 hover:text-teal-600">
                  {item.product?.name}
                </Link>
                <div className="text-xs text-slate-500">کد: {item.product?.code}</div>
                <div className="font-bold text-teal-600 text-sm persian-num mt-1">
                  {formatNumber(item.product?.discount_price || item.product?.price)} ریال
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <div className="flex items-center gap-2 bg-slate-50 rounded-xl p-1">
                  <button onClick={() => updateQty(item.product_id, item.quantity - 1)} className="w-7 h-7 rounded-lg bg-white hover:bg-slate-100 font-bold">−</button>
                  <span className="w-10 text-center font-bold persian-num text-sm">{item.quantity}</span>
                  <button onClick={() => updateQty(item.product_id, item.quantity + 1)} className="w-7 h-7 rounded-lg bg-white hover:bg-slate-100 font-bold">+</button>
                </div>
                <button onClick={() => handleRemove(item.product_id)} className="text-xs text-red-500 hover:text-red-700">حذف</button>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-1">
          <div className="card sticky top-24">
            <h3 className="font-bold text-slate-800 mb-3">خلاصه سفارش</h3>

            <div className="mb-3">
              <label className="label">📍 آدرس تحویل</label>
              {addresses.length === 0 ? (
                <Link to="/account/addresses" className="text-xs text-teal-600">+ افزودن آدرس</Link>
              ) : (
                <select className="input !text-sm" value={selectedAddress} onChange={(e) => setSelectedAddress(e.target.value)}>
                  {addresses.map(a => <option key={a.id} value={a.id}>{a.title} - {a.city}</option>)}
                </select>
              )}
            </div>

            <div className="mb-3">
              <label className="label">🚚 روش ارسال</label>
              <div className="space-y-1">
                <label className={`flex items-center gap-2 p-2 rounded-xl cursor-pointer ${shippingMethod === 'standard' ? 'bg-teal-50 border-2 border-teal-300' : 'border-2 border-slate-100'}`}>
                  <input type="radio" name="ship" checked={shippingMethod === 'standard'} onChange={() => setShippingMethod('standard')} className="accent-teal-600" />
                  <span className="text-sm">عادی (۲-۳ روز)</span>
                  <span className="text-xs text-slate-500 mr-auto persian-num">۵۰٬۰۰۰ ریال</span>
                </label>
                <label className={`flex items-center gap-2 p-2 rounded-xl cursor-pointer ${shippingMethod === 'express' ? 'bg-teal-50 border-2 border-teal-300' : 'border-2 border-slate-100'}`}>
                  <input type="radio" name="ship" checked={shippingMethod === 'express'} onChange={() => setShippingMethod('express')} className="accent-teal-600" />
                  <span className="text-sm">سریع (۲۴ ساعته)</span>
                  <span className="text-xs text-slate-500 mr-auto persian-num">۱۲۰٬۰۰۰ ریال</span>
                </label>
              </div>
            </div>

            <div className="mb-3">
              <label className="label">💳 روش پرداخت</label>
              <div className="space-y-1">
                <label className={`flex items-center gap-2 p-2 rounded-xl cursor-pointer ${paymentMethod === 'online' ? 'bg-teal-50 border-2 border-teal-300' : 'border-2 border-slate-100'}`}>
                  <input type="radio" name="pay" checked={paymentMethod === 'online'} onChange={() => setPaymentMethod('online')} className="accent-teal-600" />
                  <span className="text-sm">🌐 پرداخت اینترنتی</span>
                </label>
                <label className={`flex items-center gap-2 p-2 rounded-xl cursor-pointer ${paymentMethod === 'wallet' ? 'bg-teal-50 border-2 border-teal-300' : 'border-2 border-slate-100'}`}>
                  <input type="radio" name="pay" checked={paymentMethod === 'wallet'} onChange={() => setPaymentMethod('wallet')} className="accent-teal-600" />
                  <span className="text-sm">💰 کیف پول</span>
                </label>
                <label className={`flex items-center gap-2 p-2 rounded-xl cursor-pointer ${paymentMethod === 'cod' ? 'bg-teal-50 border-2 border-teal-300' : 'border-2 border-slate-100'}`}>
                  <input type="radio" name="pay" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} className="accent-teal-600" />
                  <span className="text-sm">💵 پرداخت در محل</span>
                </label>
              </div>
            </div>

            <div className="mb-3">
              <label className="label">🎁 کد تخفیف</label>
              <input type="text" className="input !text-sm" placeholder="HEALTH10" value={discountCode} onChange={(e) => setDiscountCode(e.target.value)} />
            </div>

            <textarea className="input !text-sm mb-3" rows={2} placeholder="یادداشت سفارش..." value={note} onChange={(e) => setNote(e.target.value)} />

            <div className="border-t border-slate-200 pt-3 space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-slate-600">جمع کالاها:</span><span className="font-bold persian-num">{formatNumber(cart.total)}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">هزینه ارسال:</span><span className="font-bold persian-num">{shippingCost === 0 ? 'رایگان' : formatNumber(shippingCost)}</span></div>
              {cart.total >= 500000 && <div className="text-xs text-emerald-600">✓ ارسال رایگان</div>}
              <div className="flex justify-between pt-2 border-t border-slate-100">
                <span className="font-bold text-slate-800">مبلغ قابل پرداخت:</span>
                <span className="font-bold text-teal-600 text-lg persian-num">{formatNumber(grandTotal)}</span>
              </div>
            </div>

            <button onClick={handleCheckout} disabled={submitting} className="btn-primary w-full justify-center mt-4">
              {submitting ? <><span className="spinner"></span>در حال ثبت...</> : <>✓ ثبت سفارش</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
