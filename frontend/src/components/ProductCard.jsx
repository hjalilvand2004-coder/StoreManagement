import { Link } from 'react-router-dom'
import { formatNumber } from '../utils'
import { orders } from '../api'
import { useApp } from '../store/AppContext'
import { useState } from 'react'

export default function ProductCard({ product }) {
  const { refreshCartCount, token } = useApp()
  const [adding, setAdding] = useState(false)
  const discountPercent = product.discount_price && product.price > 0
    ? Math.round((1 - product.discount_price / product.price) * 100)
    : 0

  const handleAddToCart = async (e) => {
    e.preventDefault(); e.stopPropagation()
    if (!token) {
      window.location.href = '/login?redirect=' + encodeURIComponent(window.location.pathname)
      return
    }
    setAdding(true)
    try {
      await orders.addToCart(product.id, 1)
      await refreshCartCount()
    } catch (err) {
      alert('خطا: ' + err.message)
    } finally {
      setAdding(false)
    }
  }

  return (
    <Link to={`/products/${product.slug || product.id}`} className="block group">
      <div className="bg-white rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1 border border-slate-100">
        {/* Image */}
        <div className="product-img relative !rounded-none aspect-square">
          <div className="text-7xl relative z-10">{product.image}</div>
          {discountPercent > 0 && (
            <span className="discount-badge">٪{discountPercent}-</span>
          )}
          {product.is_new && (
            <span className="free-badge">جدید</span>
          )}
          {product.is_featured && (
            <span className="featured-badge">⭐ ویژه</span>
          )}
          {product.needs_prescription && (
            <span className="absolute bottom-2 right-2 bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-md">نسخه‌ای</span>
          )}
        </div>

        {/* Body */}
        <div className="p-3">
          {product.brand && (
            <div className="text-[10px] text-red-600 font-bold mb-1">{product.brand}</div>
          )}
          <h3 className="text-xs font-bold text-slate-800 leading-snug mb-2 line-clamp-2 min-h-[2.5rem] group-hover:text-red-600 transition-colors">
            {product.name}
          </h3>

          <div className="flex items-center justify-between mb-2 text-[11px]">
            <div className="stars">
              <span>★</span>
              <span className="persian-num text-slate-600">{product.rating_avg?.toFixed(1) || '۰'}</span>
            </div>
            <span className="text-slate-400 persian-num">({product.rating_count || 0})</span>
          </div>

          {/* Price */}
          <div className="flex items-end justify-between mb-2">
            <div>
              {product.discount_price ? (
                <div>
                  <div className="price-strike">{formatNumber(product.price)}</div>
                  <div className="font-extrabold text-red-600 persian-num text-base">{formatNumber(product.discount_price)}</div>
                </div>
              ) : (
                <div className="font-extrabold text-slate-800 persian-num text-base">{formatNumber(product.price)}</div>
              )}
              <div className="text-[10px] text-slate-400">ریال</div>
            </div>
            {discountPercent > 0 && (
              <div className="bg-red-100 text-red-600 text-xs font-bold px-1.5 py-0.5 rounded-md persian-num">
                ٪{discountPercent}
              </div>
            )}
          </div>

          {/* Add to cart */}
          <button
            onClick={handleAddToCart}
            disabled={adding || !product.in_stock}
            className="w-full py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed
                     bg-red-50 text-red-600 hover:bg-red-500 hover:text-white border-2 border-red-100 hover:border-red-500
                     flex items-center justify-center gap-1"
          >
            {adding ? (
              <><span className="spinner !border-red-200 !border-t-red-600"></span>افزودن...</>
            ) : !product.in_stock ? (
              'ناموجود'
            ) : (
              <>🛒 افزودن به سبد</>
            )}
          </button>
        </div>
      </div>
    </Link>
  )
}
