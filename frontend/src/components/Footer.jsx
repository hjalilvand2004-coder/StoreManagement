import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-white mt-12">
      {/* App download CTA */}
      <div className="bg-gradient-to-l from-red-700 via-red-600 to-red-500 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-right">
            <h3 className="text-2xl md:text-3xl font-extrabold mb-2">📱 اپلیکیشن سلامت‌مارکت را دانلود کنید</h3>
            <p className="text-red-100 text-sm">خرید آسان‌تر، تخفیف‌های اختصاصی و اعلان فوری سفارش‌ها</p>
          </div>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link to="/mobile-app" className="app-badge app-badge-android">
              <span className="text-2xl">🤖</span>
              <div className="text-right">
                <div className="text-[10px] opacity-90">دانلود برای</div>
                <div className="font-bold">اندروید APK</div>
              </div>
            </Link>
            <Link to="/mobile-app" className="app-badge app-badge-ios">
              <span className="text-2xl">🍎</span>
              <div className="text-right">
                <div className="text-[10px] opacity-90">دانلود برای</div>
                <div className="font-bold">iOS</div>
              </div>
            </Link>
            <Link to="/mobile-app" className="app-badge app-badge-pwa">
              <span className="text-2xl">⚡</span>
              <div className="text-right">
                <div className="text-[10px] opacity-90">نصب سریع</div>
                <div className="font-bold">PWA</div>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Main footer */}
      <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-2 md:grid-cols-4 gap-8">
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-2xl flex items-center justify-center hero-bg">
              <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 2v20M2 12h20" /><circle cx="12" cy="12" r="10" />
              </svg>
            </div>
            <div>
              <div className="font-bold">سلامت‌مارکت</div>
              <div className="text-xs text-slate-400">StoreManagement v2.0</div>
            </div>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            فروشگاه آنلاین محصولات سلامت با تنوع بی‌نظیر مکمل‌ها، داروها، تجهیزات پزشکی و محصولات آرایشی بهداشتی
          </p>
          <div className="flex gap-2 mt-4">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 cursor-pointer">📷</div>
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 cursor-pointer">📞</div>
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 cursor-pointer">✉️</div>
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 cursor-pointer">📺</div>
          </div>
        </div>

        <div>
          <h4 className="font-bold mb-3 text-slate-200">خدمات مشتریان</h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link to="/account/orders" className="hover:text-red-400">پیگیری سفارش</Link></li>
            <li><Link to="/account" className="hover:text-red-400">حساب کاربری</Link></li>
            <li><Link to="/login" className="hover:text-red-400">ورود / ثبت‌نام</Link></li>
            <li><a href="#" className="hover:text-red-400">سوالات متداول</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold mb-3 text-slate-200">دسترسی سریع</h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link to="/products" className="hover:text-red-400">محصولات</Link></li>
            <li><Link to="/products?featured=1" className="hover:text-red-400">محصولات ویژه</Link></li>
            <li><Link to="/products?sort=bestseller" className="hover:text-red-400">پرفروش‌ها</Link></li>
            <li><Link to="/admin" className="hover:text-red-400">پنل مدیریت و حسابداری</Link></li>
            <li><Link to="/mobile-app" className="hover:text-red-400">دانلود اپلیکیشن</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold mb-3 text-slate-200">نمادها و مجوزها</h4>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-white/10 rounded-xl px-2 py-3 text-center text-xs">🔐 پرداخت امن</div>
            <div className="bg-white/10 rounded-xl px-2 py-3 text-center text-xs">⚡ ارسال سریع</div>
            <div className="bg-white/10 rounded-xl px-2 py-3 text-center text-xs">✓ اصالت کالا</div>
            <div className="bg-white/10 rounded-xl px-2 py-3 text-center text-xs">🏥 تأیید پزشکی</div>
            <div className="bg-white/10 rounded-xl px-2 py-3 text-center text-xs">📞 پشتیبانی ۲۴/۷</div>
            <div className="bg-white/10 rounded-xl px-2 py-3 text-center text-xs">↩️ بازگشت ۷ روزه</div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/5 py-4">
        <div className="max-w-7xl mx-auto px-6 text-center text-xs text-slate-500">
          © ۱۴۰۴ سلامت‌مارکت (StoreManagement v2.0) - تمامی حقوق محفوظ است
        </div>
      </div>
    </footer>
  )
}
