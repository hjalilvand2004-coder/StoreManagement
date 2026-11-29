import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../store/AppContext'
import { formatNumber } from '../utils'
import { useState, useRef, useEffect } from 'react'
import { search as searchApi } from '../api'
import { THEMES } from '../themes'

// Quick theme picker - shows color swatches in a dropdown
function ThemePicker() {
  const { theme, changeTheme } = useApp()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} className="p-2.5 rounded-xl hover:bg-slate-100" title="تغییر تم">
        <svg className="w-5 h-5 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
        </svg>
        <div className="w-2 h-2 rounded-full absolute bottom-1 right-1" style={{ background: THEMES[theme]?.primary }}></div>
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 p-2 animate-scale-in z-50">
          <div className="text-xs font-bold text-slate-400 mb-2 px-2">انتخاب تم رنگی</div>
          {Object.entries(THEMES).map(([id, t]) => (
            <button key={id} onClick={() => { changeTheme(id); setOpen(false) }}
              className={`w-full flex items-center gap-2 px-2 py-2 rounded-xl hover:bg-slate-50 ${theme === id ? 'bg-slate-50' : ''}`}>
              <div className="w-6 h-6 rounded-lg" style={{ background: t.gradient }}></div>
              <span className="text-sm text-slate-700">{t.name}</span>
              {theme === id && <span className="mr-auto text-emerald-500">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Header() {
  const { user, cartCount, logout, isAdmin } = useApp()
  const navigate = useNavigate()
  const [mobileMenu, setMobileMenu] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState(null)
  const [showDropdown, setShowDropdown] = useState(false)
  const [trending, setTrending] = useState([])
  const searchRef = useRef(null)
  const debounceRef = useRef(null)

  // Load trending on mount
  useEffect(() => {
    searchApi.trending().then(setTrending).catch(() => {})
  }, [])

  // Click outside to close dropdown
  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Debounced autocomplete
  const handleSearch = (value) => {
    setSearchQuery(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (value.length < 2) {
      setSearchResults(null)
      return
    }
    debounceRef.current = setTimeout(() => {
      searchApi.autocomplete(value).then(setSearchResults).catch(() => {})
    }, 300)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery)}`)
      setShowDropdown(false)
    }
  }

  const formatPrice = (p) => Number(p || 0).toLocaleString('fa-IR')

  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm">
      {/* Top bar */}
      <div className="topbar hidden md:block">
        <div className="max-w-7xl mx-auto px-6 py-1.5 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-4">
            <span>📞 ۰۲۱-۹۱۰۰۰۰۰۰</span>
            <span className="opacity-50">|</span>
            <span>🕒 شنبه تا چهارشنبه ۹ تا ۱۸</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/mobile-app" className="hover:underline">📱 دانلود اپلیکیشن</Link>
            <span className="opacity-50">|</span>
            <Link to="/account/orders" className="hover:underline">📦 پیگیری سفارش</Link>
            <span className="opacity-50">|</span>
            <Link to="/agent" className="hover:underline">💼 پنل کارشناس فروش</Link>
            <span className="opacity-50">|</span>
            <Link to="/admin" className="hover:underline">⚙️ پنل مدیریت و حسابداری</Link>
          </div>
        </div>
      </div>

      {/* Main header */}
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-3 flex items-center gap-4">
        <button onClick={() => setMobileMenu(!mobileMenu)} className="md:hidden p-2">
          <svg className="w-6 h-6 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
        </button>

        <Link to="/" className="flex items-center gap-2 flex-shrink-0">
          <div className="w-10 h-10 md:w-12 md:h-12 rounded-2xl flex items-center justify-center shadow-md hero-bg">
            <svg className="w-6 h-6 md:w-7 md:h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 2v20M2 12h20" /><circle cx="12" cy="12" r="10" />
            </svg>
          </div>
          <div className="hidden md:block">
            <div className="text-base font-extrabold text-slate-800">سلامت‌مارکت</div>
            <div className="text-[10px] text-slate-500">StoreManagement v2.0</div>
          </div>
        </Link>

        {/* Search with autocomplete */}
        <div className="flex-1 max-w-2xl relative hidden md:block" ref={searchRef}>
          <form onSubmit={handleSubmit}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              onFocus={() => setShowDropdown(true)}
              className="w-full px-4 py-2.5 pr-10 rounded-xl text-sm bg-slate-50 border-2 border-slate-100 focus:border-red-400 focus:bg-white transition-all"
              placeholder="جستجوی محصول، برند یا دسته‌بندی..."
            />
            <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2">
              <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </form>

          {/* Autocomplete dropdown */}
          {showDropdown && (
            <div className="search-dropdown animate-scale-in">
              {/* Search results */}
              {searchResults && searchQuery.length >= 2 ? (
                <>
                  {searchResults.products.length > 0 && (
                    <>
                      <div className="search-section-title">محصولات</div>
                      {searchResults.products.map((p) => (
                        <Link key={p.id} to={`/products/${p.slug || p.id}`} onClick={() => { setShowDropdown(false); setSearchQuery('') }}
                          className="search-item">
                          <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center text-xl">{p.image || '📦'}</div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold text-slate-800 truncate">{p.name}</div>
                            <div className="text-xs text-slate-500">{p.category_name}</div>
                          </div>
                          <div className="text-sm font-bold text-red-600 persian-num">{formatPrice(p.discount_price || p.price)}</div>
                        </Link>
                      ))}
                    </>
                  )}
                  {searchResults.categories.length > 0 && (
                    <>
                      <div className="search-section-title">دسته‌بندی‌ها</div>
                      {searchResults.categories.map((c) => (
                        <Link key={c.id} to={`/products?category=${c.id}`} onClick={() => { setShowDropdown(false); setSearchQuery('') }}
                          className="search-item">
                          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-lg">{c.icon}</div>
                          <div className="text-sm text-slate-700">{c.name}</div>
                        </Link>
                      ))}
                    </>
                  )}
                  {searchResults.brands.length > 0 && (
                    <>
                      <div className="search-section-title">برندها</div>
                      {searchResults.brands.map((b, i) => (
                        <Link key={i} to={`/products?search=${encodeURIComponent(b.name)}`} onClick={() => { setShowDropdown(false); setSearchQuery(b.name) }}
                          className="search-item">
                          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-lg">🏷️</div>
                          <div className="text-sm text-slate-700">{b.name}</div>
                        </Link>
                      ))}
                    </>
                  )}
                  {searchResults.products.length === 0 && searchResults.categories.length === 0 && searchResults.brands.length === 0 && (
                    <div className="px-4 py-8 text-center text-slate-400 text-sm">نتیجه‌ای یافت نشد</div>
                  )}
                </>
              ) : (
                /* Trending when no query */
                trending.length > 0 && (
                  <>
                    <div className="search-section-title">🔥 جستجوهای پرطرفدار</div>
                    {trending.map((t) => (
                      <Link key={t.id} to={`/products/${t.slug || t.id}`} onClick={() => { setShowDropdown(false); setSearchQuery('') }}
                        className="search-item">
                        <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center text-xl">{t.image}</div>
                        <div className="flex-1">
                          <div className="text-sm font-bold text-slate-800">{t.name}</div>
                          <div className="text-xs text-slate-500 persian-num">{formatNumber(t.sold_count)} فروش</div>
                        </div>
                        <svg className="w-4 h-4 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                      </Link>
                    ))}
                  </>
                )
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 md:gap-2 mr-auto">
          {user ? (
            <div className="relative group">
              <button className="flex items-center gap-2 px-2 md:px-3 py-2 rounded-xl hover:bg-slate-100">
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm hero-bg">
                  {(user.name || user.phone)[0]}
                </div>
                <div className="hidden md:block text-right">
                  <div className="text-[10px] text-slate-500">حساب کاربری</div>
                  <div className="text-xs font-bold text-slate-700">{user.name || user.phone}</div>
                </div>
              </button>
              <div className="absolute left-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-100 py-2 hidden group-hover:block animate-scale-in z-50">
                <div className="px-4 py-2 border-b border-slate-100">
                  <div className="font-bold text-slate-800">{user.name} {user.family}</div>
                  <div className="text-xs text-slate-500 persian-num">{user.phone}</div>
                </div>
                <Link to="/account" className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">👤 پروفایل</Link>
                <Link to="/account/orders" className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">📦 سفارش‌های من</Link>
                <Link to="/account/addresses" className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">📍 آدرس‌ها</Link>
                <Link to="/account/wallet" className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">💰 کیف پول</Link>
                {user.role === 'sales_agent' && (
                  <Link to="/agent" className="block px-4 py-2 text-sm text-emerald-600 font-bold hover:bg-emerald-50 border-t border-slate-100 mt-1 pt-3">
                    💼 پنل کارشناس فروش
                  </Link>
                )}
                {isAdmin && (
                  <Link to="/admin" className="block px-4 py-2 text-sm text-red-600 font-bold hover:bg-red-50 border-t border-slate-100 mt-1 pt-3">
                    ⚙️ پنل مدیریت و حسابداری
                  </Link>
                )}
                <button onClick={() => { logout(); navigate('/') }} className="w-full text-right px-4 py-2 text-sm text-red-600 hover:bg-red-50 border-t border-slate-100 mt-1 pt-3">
                  خروج از حساب
                </button>
              </div>
            </div>
          ) : (
            <Link to="/login" className="flex items-center gap-1 px-2 md:px-3 py-2 rounded-xl hover:bg-slate-100">
              <svg className="w-6 h-6 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <div className="hidden md:block text-right">
                <div className="text-[10px] text-slate-500">ورود | ثبت‌نام</div>
              </div>
            </Link>
          )}

          {/* Theme picker */}
          <ThemePicker />

          <Link to="/cart" className="relative flex items-center gap-1 px-2 md:px-3 py-2 rounded-xl hover:bg-slate-100">
            <svg className="w-6 h-6 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            {cartCount > 0 && (
              <span className="absolute -top-1 -left-1 bg-red-500 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center persian-num">
                {formatNumber(cartCount)}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Mobile search */}
      <form className="md:hidden px-4 pb-3" onSubmit={handleSubmit}>
        <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full px-4 py-2.5 pr-10 rounded-xl text-sm bg-slate-50 border-2 border-slate-100 focus:border-red-400 focus:bg-white" placeholder="جستجو..." />
      </form>

      {/* Categories bar */}
      <nav className="hidden md:block border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-6">
          <ul className="flex items-center gap-1 text-sm">
            <li><Link to="/" className="block px-3 py-2.5 text-slate-700 hover:text-red-600 font-medium">🏠 خانه</Link></li>
            <li><Link to="/products" className="block px-3 py-2.5 text-slate-700 hover:text-red-600 font-medium">🛍️ همه محصولات</Link></li>
            <li><Link to="/products?sort=bestseller" className="block px-3 py-2.5 text-slate-700 hover:text-red-600 font-medium">🔥 پرفروش‌ها</Link></li>
            <li><Link to="/products?featured=1" className="block px-3 py-2.5 text-slate-700 hover:text-red-600 font-medium">⭐ ویژه‌ها</Link></li>
            <li><Link to="/products?sort=newest" className="block px-3 py-2.5 text-slate-700 hover:text-red-600 font-medium">🆕 جدیدترین</Link></li>
            <li><Link to="/mobile-app" className="block px-3 py-2.5 text-red-600 hover:bg-red-50 font-bold mr-auto">📱 دانلود اپلیکیشن</Link></li>
          </ul>
        </div>
      </nav>

      {/* Mobile menu */}
      {mobileMenu && (
        <div className="md:hidden border-t border-slate-100 bg-white animate-fade-in">
          <ul className="px-4 py-2 text-sm">
            <li><Link to="/" onClick={() => setMobileMenu(false)} className="block px-3 py-2.5 text-slate-700 hover:bg-slate-50">🏠 خانه</Link></li>
            <li><Link to="/products" onClick={() => setMobileMenu(false)} className="block px-3 py-2.5 text-slate-700 hover:bg-slate-50">🛍️ همه محصولات</Link></li>
            <li><Link to="/products?sort=bestseller" onClick={() => setMobileMenu(false)} className="block px-3 py-2.5 text-slate-700 hover:bg-slate-50">🔥 پرفروش‌ها</Link></li>
            <li><Link to="/products?featured=1" onClick={() => setMobileMenu(false)} className="block px-3 py-2.5 text-slate-700 hover:bg-slate-50">⭐ ویژه‌ها</Link></li>
            <li><Link to="/mobile-app" onClick={() => setMobileMenu(false)} className="block px-3 py-2.5 text-red-600 font-bold">📱 دانلود اپلیکیشن</Link></li>
            <li><Link to="/agent" onClick={() => setMobileMenu(false)} className="block px-3 py-2.5 text-emerald-600 font-bold">💼 پنل کارشناس فروش</Link></li>
            <li><Link to="/admin" onClick={() => setMobileMenu(false)} className="block px-3 py-2.5 text-slate-700 hover:bg-slate-50">⚙️ پنل مدیریت و حسابداری</Link></li>
          </ul>
        </div>
      )}
    </header>
  )
}
