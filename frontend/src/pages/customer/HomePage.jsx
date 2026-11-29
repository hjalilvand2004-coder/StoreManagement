import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { catalog } from '../../api'
import ProductCard from '../../components/ProductCard'
import { Loading } from '../../components/Loading'

export default function HomePage() {
  const [categories, setCategories] = useState([])
  const [featured, setFeatured] = useState([])
  const [bestSellers, setBestSellers] = useState([])
  const [newProducts, setNewProducts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      catalog.listCategories(),
      catalog.featured(),
      catalog.bestSellers(),
      catalog.newProducts(),
    ]).then(([cats, feat, best, news]) => {
      setCategories(cats); setFeatured(feat); setBestSellers(best); setNewProducts(news)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <Loading message="بارگذاری فروشگاه..." />

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 space-y-8">
      {/* Hero carousel */}
      <div className="hero-carousel">
        <div className="hero-bg rounded-3xl p-6 md:p-12 text-white relative overflow-hidden">
          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur px-3 py-1 rounded-full text-xs font-bold mb-3">
              🚚 ارسال رایگان بالای ۵۰۰٬۰۰۰ ریال
            </div>
            <h1 className="text-2xl md:text-5xl font-extrabold mb-3 leading-tight">
              سلامتی، در یک کلیک
            </h1>
            <p className="text-red-50 text-sm md:text-lg mb-6 max-w-xl">
              تنوع بی‌نظیر مکمل‌ها، داروها، تجهیزات پزشکی و محصولات آرایشی بهداشتی با تضمین اصالت و ارسال سریع
            </p>
            <div className="flex gap-3 flex-wrap">
              <Link to="/products" className="btn bg-white text-red-600 hover:bg-red-50">شروع خرید</Link>
              <Link to="/mobile-app" className="btn bg-red-800/30 backdrop-blur text-white border-2 border-white/30 hover:bg-red-800/50">
                📱 دانلود اپلیکیشن
              </Link>
            </div>
          </div>

          {/* Decorative circles */}
          <div className="absolute top-0 left-0 w-72 h-72 bg-white/10 rounded-full -translate-x-32 -translate-y-32"></div>
          <div className="absolute bottom-0 left-1/4 w-56 h-56 bg-white/5 rounded-full translate-y-28"></div>
          <div className="absolute top-1/4 left-1/2 w-32 h-32 bg-white/5 rounded-full"></div>

          {/* Carousel dots */}
          <div className="absolute bottom-4 right-6 flex gap-1.5">
            <div className="w-6 h-1.5 bg-white rounded-full"></div>
            <div className="w-1.5 h-1.5 bg-white/40 rounded-full"></div>
            <div className="w-1.5 h-1.5 bg-white/40 rounded-full"></div>
          </div>
        </div>
      </div>

      {/* Quick features */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { icon: '🚚', title: 'ارسال سریع', desc: '۲۴-۴۸ ساعته' },
          { icon: '🔒', title: 'پرداخت امن', desc: 'درگاه معتبر' },
          { icon: '✓', title: 'اصالت کالا', desc: 'تضمین کیفیت' },
          { icon: '🏥', title: 'تأیید پزشکی', desc: 'محصولات دارای مجوز' },
        ].map((f, i) => (
          <div key={i} className="bg-white rounded-2xl p-3 flex items-center gap-3 border border-slate-100 hover:shadow-md transition-all">
            <div className="text-3xl">{f.icon}</div>
            <div>
              <div className="font-bold text-slate-800 text-xs md:text-sm">{f.title}</div>
              <div className="text-[10px] md:text-xs text-slate-500">{f.desc}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Categories */}
      {categories.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-extrabold text-slate-800">دسته‌بندی محصولات</h2>
            <Link to="/products" className="text-sm text-red-600 hover:underline">مشاهده همه ←</Link>
          </div>
          <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
            {categories.map((cat) => (
              <Link key={cat.id} to={`/products?category=${cat.id}`}
                className="bg-white rounded-2xl p-4 text-center border border-slate-100 hover:shadow-lg hover:-translate-y-1 transition-all">
                <div className="w-14 h-14 md:w-16 md:h-16 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-2"
                     style={{ background: (cat.color || '#14b8a6') + '20' }}>
                  {cat.icon}
                </div>
                <div className="text-[11px] md:text-xs font-bold text-slate-700 line-clamp-2">{cat.name}</div>
                <div className="text-[9px] text-slate-400 mt-0.5 persian-num">{cat.products_count} کالا</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured */}
      {featured.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
              <span className="text-amber-500">⭐</span> محصولات ویژه
            </h2>
            <Link to="/products?featured=1" className="text-sm text-red-600 hover:underline">مشاهده همه ←</Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {featured.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* Banner - Mobile app */}
      <section className="bg-gradient-to-l from-indigo-600 via-purple-600 to-pink-600 rounded-3xl p-6 md:p-10 text-white relative overflow-hidden">
        <div className="relative z-10 flex items-center justify-between gap-6 flex-wrap">
          <div className="max-w-xl">
            <h2 className="text-2xl md:text-3xl font-extrabold mb-2">📱 اپلیکیشن موبایل سلامت‌مارکت</h2>
            <p className="text-indigo-100 text-sm md:text-base mb-4">
              با نصب اپلیکیشن، خرید راحت‌تر، تخفیف‌های اختصاصی و اعلان فوری وضعیت سفارش‌ها را تجربه کنید
            </p>
            <div className="flex gap-3 flex-wrap">
              <Link to="/mobile-app" className="btn bg-white text-indigo-600 hover:bg-indigo-50">
                🤖 دانلود اندروید APK
              </Link>
              <Link to="/mobile-app" className="btn bg-indigo-800/30 backdrop-blur text-white border-2 border-white/30 hover:bg-indigo-800/50">
                🍎 دانلود iOS
              </Link>
            </div>
          </div>
          <div className="text-9xl opacity-30">📱</div>
        </div>
        <div className="absolute top-0 left-0 w-72 h-72 bg-white/10 rounded-full -translate-x-32 -translate-y-32"></div>
      </section>

      {/* Best sellers */}
      {bestSellers.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
              <span>🔥</span> پرفروش‌ترین‌ها
            </h2>
            <Link to="/products?sort=bestseller" className="text-sm text-red-600 hover:underline">مشاهده همه ←</Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {bestSellers.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* New products */}
      {newProducts.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
              <span>🆕</span> جدیدترین محصولات
            </h2>
            <Link to="/products?sort=newest" className="text-sm text-red-600 hover:underline">مشاهده همه ←</Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {newProducts.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* Accounting dashboard link */}
      <section className="bg-gradient-to-l from-slate-800 to-slate-900 rounded-3xl p-6 md:p-10 text-white">
        <div className="flex items-center justify-between gap-6 flex-wrap">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 bg-emerald-500/20 backdrop-blur px-3 py-1 rounded-full text-xs font-bold mb-3 text-emerald-300">
              💼 سامانه حسابداری و فروشگاهی
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold mb-2">سامانه یکپارچه حسابداری</h2>
            <p className="text-slate-300 text-sm md:text-base mb-4">
              مدیریت کامل سفارش‌ها، مشتریان، موجودی کالا، گزارش‌های فروش و سود و زیان - همه در یک پنل
            </p>
            <Link to="/admin" className="btn bg-emerald-500 text-white hover:bg-emerald-600">
              ورود به پنل مدیریت و حسابداری ←
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="bg-white/5 rounded-xl p-3">
              <div className="text-3xl">📊</div>
              <div className="text-xs mt-1">داشبورد آماری</div>
            </div>
            <div className="bg-white/5 rounded-xl p-3">
              <div className="text-3xl">📦</div>
              <div className="text-xs mt-1">مدیریت سفارش</div>
            </div>
            <div className="bg-white/5 rounded-xl p-3">
              <div className="text-3xl">👥</div>
              <div className="text-xs mt-1">مشتریان</div>
            </div>
            <div className="bg-white/5 rounded-xl p-3">
              <div className="text-3xl">💰</div>
              <div className="text-xs mt-1">گزارش مالی</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
