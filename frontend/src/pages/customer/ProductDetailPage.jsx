import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { catalog, orders } from '../../api'
import { formatNumber } from '../../utils'
import { Loading, EmptyState } from '../../components/Loading'
import { useApp } from '../../store/AppContext'

export default function ProductDetailPage() {
  const { slugOrId } = useParams()
  const navigate = useNavigate()
  const { token, refreshCartCount } = useApp()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [qty, setQty] = useState(1)
  const [adding, setAdding] = useState(false)
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' })

  useEffect(() => {
    setLoading(true)
    catalog.getProduct(slugOrId).then(setProduct).finally(() => setLoading(false))
  }, [slugOrId])

  const handleAdd = async () => {
    if (!token) { navigate('/login?redirect=' + encodeURIComponent(`/products/${slugOrId}`)); return }
    setAdding(true)
    try { await orders.addToCart(product.id, qty); await refreshCartCount(); alert('✓ به سبد اضافه شد') }
    catch (e) { alert('خطا: ' + e.message) } finally { setAdding(false) }
  }

  const handleBuy = async () => {
    if (!token) { navigate('/login?redirect=' + encodeURIComponent(`/products/${slugOrId}`)); return }
    setAdding(true)
    try { await orders.addToCart(product.id, qty); await refreshCartCount(); navigate('/cart') }
    catch (e) { alert('خطا: ' + e.message) } finally { setAdding(false) }
  }

  const submitReview = async (e) => {
    e.preventDefault()
    if (!token) { navigate('/login'); return }
    try {
      await catalog.addReview({ product_id: product.id, rating: reviewForm.rating, comment: reviewForm.comment })
      const updated = await catalog.getProduct(slugOrId); setProduct(updated)
      setReviewForm({ rating: 5, comment: '' }); alert('✓ نظر ثبت شد')
    } catch (e) { alert('خطا: ' + e.message) }
  }

  if (loading) return <Loading message="بارگذاری محصول..." />
  if (!product) return <EmptyState message="محصول یافت نشد" icon="❌" />

  const discountPercent = product.discount_price ? Math.round((1 - product.discount_price / product.price) * 100) : 0

  return (
    <div>
      <div className="text-sm text-slate-500 mb-4">
        <Link to="/" className="hover:text-teal-600">خانه</Link>
        <span className="mx-2">›</span>
        <Link to="/products" className="hover:text-teal-600">محصولات</Link>
        {product.category_name && (<><span className="mx-2">›</span><Link to={`/products?category=${product.category_id}`} className="hover:text-teal-600">{product.category_name}</Link></>)}
        <span className="mx-2">›</span><span className="text-slate-700">{product.name}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="card !p-4">
          <div className="product-image !aspect-square !text-9xl relative">
            {product.image}
            {discountPercent > 0 && (
              <span className="absolute top-4 left-4 badge badge-red persian-num text-base">٪{discountPercent} تخفیف</span>
            )}
            {product.needs_prescription && (
              <span className="absolute top-4 right-4 badge badge-red text-base">📋 نیاز به نسخه</span>
            )}
          </div>
        </div>

        <div>
          {product.brand && <div className="text-sm text-teal-600 font-bold mb-1">{product.brand}</div>}
          <h1 className="text-2xl md:text-3xl font-bold text-slate-800 mb-2">{product.name}</h1>

          <div className="flex items-center gap-3 mb-4 text-sm">
            <span className="badge badge-gray">{product.code}</span>
            <span className="text-amber-500">★ {product.rating_avg?.toFixed(1) || '0'}</span>
            <span className="text-slate-500 persian-num">({product.rating_count || 0} نظر)</span>
            <span className="text-slate-500 persian-num">| فروش: {product.sold_count || 0}</span>
          </div>

          <div className="bg-gradient-to-l from-teal-50 to-white p-4 rounded-2xl mb-4">
            <div className="text-xs text-slate-500 mb-1">قیمت:</div>
            {product.discount_price ? (
              <div>
                <span className="text-lg text-slate-400 line-through persian-num">{formatNumber(product.price)}</span>
                <span className="text-3xl font-bold text-teal-600 persian-num mr-2">{formatNumber(product.discount_price)}</span>
                <span className="text-sm text-slate-600"> ریال</span>
              </div>
            ) : (
              <div className="text-3xl font-bold text-teal-600 persian-num">
                {formatNumber(product.price)} <span className="text-sm text-slate-600">ریال</span>
              </div>
            )}
            <div className="text-xs text-slate-500 mt-2">واحد: {product.unit}</div>
          </div>

          <div className="mb-4">
            {product.stock > 0 ? (
              <span className="badge badge-green">✓ موجود (انبار: {formatNumber(product.stock)} {product.unit})</span>
            ) : <span className="badge badge-red">✗ ناموجود</span>}
          </div>

          {product.short_desc && (
            <div className="bg-slate-50 p-3 rounded-xl mb-4 text-sm text-slate-700">
              💡 {product.short_desc}
            </div>
          )}

          <div className="flex items-center gap-3 mb-4">
            <div className="flex items-center gap-2 bg-slate-50 rounded-xl p-1">
              <button onClick={() => setQty(Math.max(1, qty - 1))} className="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 font-bold">−</button>
              <span className="w-12 text-center font-bold persian-num">{qty}</span>
              <button onClick={() => setQty(qty + 1)} className="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 font-bold">+</button>
            </div>
            <button onClick={handleAdd} disabled={adding || product.stock <= 0} className="btn-secondary flex-1 justify-center">
              {adding ? <><span className="spinner !border-teal-200 !border-t-teal-600"></span>افزودن...</> : '🛒 افزودن به سبد'}
            </button>
          </div>

          <button onClick={handleBuy} disabled={adding || product.stock <= 0} className="btn-primary w-full justify-center">
            ⚡ خرید سریع
          </button>

          {product.description && (
            <div className="mt-6">
              <h3 className="font-bold text-slate-800 mb-2">توضیحات محصول</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{product.description}</p>
            </div>
          )}

          {(product.manufacturer || product.country) && (
            <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
              {product.manufacturer && <div className="bg-slate-50 p-2 rounded-lg"><span className="text-slate-500">تولیدکننده:</span> {product.manufacturer}</div>}
              {product.country && <div className="bg-slate-50 p-2 rounded-lg"><span className="text-slate-500">کشور:</span> {product.country}</div>}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 mt-6 text-center">
            <div className="bg-slate-50 p-3 rounded-xl"><div className="text-2xl">🚚</div><div className="text-xs text-slate-600 mt-1">ارسال سریع</div></div>
            <div className="bg-slate-50 p-3 rounded-xl"><div className="text-2xl">🔒</div><div className="text-xs text-slate-600 mt-1">پرداخت امن</div></div>
            <div className="bg-slate-50 p-3 rounded-xl"><div className="text-2xl">↩️</div><div className="text-xs text-slate-600 mt-1">۷ روز بازگشت</div></div>
          </div>
        </div>
      </div>

      <section className="mb-8">
        <div className="section-title"><span>نظرات کاربران</span></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card">
            <h3 className="font-bold mb-3">ثبت نظر شما</h3>
            <form onSubmit={submitReview} className="space-y-3">
              <div>
                <label className="label">امتیاز شما</label>
                <div className="flex gap-1">
                  {[1,2,3,4,5].map((n) => (
                    <button key={n} type="button" onClick={() => setReviewForm({ ...reviewForm, rating: n })}
                      className={`text-3xl transition-transform hover:scale-110 ${n <= reviewForm.rating ? 'text-amber-500' : 'text-slate-300'}`}>★</button>
                  ))}
                </div>
              </div>
              <textarea className="input" rows={3} value={reviewForm.comment}
                onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} placeholder="نظر خود را بنویسید..." />
              <button type="submit" className="btn-primary">ثبت نظر</button>
            </form>
          </div>
          <div className="card">
            <h3 className="font-bold mb-3">نظرات ثبت شده ({product.reviews?.length || 0})</h3>
            {product.reviews && product.reviews.length > 0 ? (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {product.reviews.map((r) => (
                  <div key={r.id} className="bg-slate-50 p-3 rounded-xl">
                    <div className="flex items-center justify-between mb-1">
                      <div className="font-bold text-sm text-slate-700">{r.user_name || 'کاربر'}</div>
                      <div className="text-xs text-amber-500">{'★'.repeat(r.rating)}<span className="text-slate-300">{'★'.repeat(5 - r.rating)}</span></div>
                    </div>
                    {r.comment && <p className="text-sm text-slate-600">{r.comment}</p>}
                  </div>
                ))}
              </div>
            ) : <EmptyState message="هنوز نظری ثبت نشده" icon="💭" />}
          </div>
        </div>
      </section>

      {product.related && product.related.length > 0 && (
        <section>
          <div className="section-title"><span>محصولات مرتبط</span></div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {product.related.map((p) => (
              <Link key={p.id} to={`/products/${p.slug || p.id}`} className="card card-hover !p-3">
                <div className="product-image !aspect-square mb-2">{p.image}</div>
                <div className="font-bold text-sm text-slate-700 line-clamp-2">{p.name}</div>
                <div className="font-bold text-teal-600 text-sm persian-num mt-1">{formatNumber(p.price)} ریال</div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
