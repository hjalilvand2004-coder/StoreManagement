import { Link } from 'react-router-dom'

export default function MobileAppPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 py-8">
      {/* Hero */}
      <div className="bg-gradient-to-l from-indigo-600 via-purple-600 to-pink-600 rounded-3xl p-6 md:p-12 text-white relative overflow-hidden mb-8">
        <div className="relative z-10 flex items-center justify-between gap-6 flex-wrap">
          <div className="max-w-xl">
            <h1 className="text-3xl md:text-4xl font-extrabold mb-3">📱 اپلیکیشن موبایل سلامت‌مارکت</h1>
            <p className="text-indigo-100 text-sm md:text-lg mb-6">
              با نصب اپلیکیشن، خرید راحت‌تر، تخفیف‌های اختصاصی و اعلان فوری وضعیت سفارش‌ها را تجربه کنید
            </p>
            <div className="flex gap-3 flex-wrap">
              <a href="/StoreManagement.apk" download className="btn bg-white text-indigo-600 hover:bg-indigo-50">
                <span className="text-xl">🤖</span>
                دانلود نسخه اندروید
              </a>
              <a href="#pwa" className="btn bg-indigo-800/30 backdrop-blur text-white border-2 border-white/30 hover:bg-indigo-800/50">
                <span className="text-xl">⚡</span>
                نصب سریع PWA
              </a>
            </div>
          </div>
          <div className="text-9xl opacity-30">📱</div>
        </div>
        <div className="absolute top-0 left-0 w-72 h-72 bg-white/10 rounded-full -translate-x-32 -translate-y-32"></div>
      </div>

      {/* Download options */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {/* Android */}
        <div className="bg-white rounded-2xl p-6 border border-slate-100 hover:shadow-lg transition-all">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center text-4xl mb-4">🤖</div>
          <h3 className="text-lg font-extrabold text-slate-800 mb-1">اندروید (APK)</h3>
          <p className="text-xs text-slate-500 mb-4">دانلود مستقیم فایل APK برای نصب روی گوشی اندروید</p>
          <div className="space-y-2 mb-4 text-xs text-slate-600">
            <div className="flex items-center gap-2"><span className="text-green-500">✓</span> نسخه ۲.۰.۰</div>
            <div className="flex items-center gap-2"><span className="text-green-500">✓</span> اندروید ۵.۰ به بالا</div>
            <div className="flex items-center gap-2"><span className="text-green-500">✓</span> حجم: ~۵ مگابایت</div>
          </div>
          <a href="/StoreManagement.apk" download
            className="btn bg-green-500 text-white hover:bg-green-600 w-full justify-center">
            📥 دانلود APK
          </a>
        </div>

        {/* iOS */}
        <div className="bg-white rounded-2xl p-6 border border-slate-100 hover:shadow-lg transition-all">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-4xl mb-4">🍎</div>
          <h3 className="text-lg font-extrabold text-slate-800 mb-1">iOS (آیفون)</h3>
          <p className="text-xs text-slate-500 mb-4">نصب از طریق App Store یا نصب PWA روی آیفون</p>
          <div className="space-y-2 mb-4 text-xs text-slate-600">
            <div className="flex items-center gap-2"><span className="text-blue-500">✓</span> iOS ۱۲ به بالا</div>
            <div className="flex items-center gap-2"><span className="text-blue-500">✓</span> آیفون و آیپد</div>
            <div className="flex items-center gap-2"><span className="text-blue-500">✓</span> نصب از طریق Safari</div>
          </div>
          <a href="#pwa" className="btn bg-blue-500 text-white hover:bg-blue-600 w-full justify-center">
            📥 نصب روی آیفون
          </a>
        </div>

        {/* PWA */}
        <div id="pwa" className="bg-white rounded-2xl p-6 border-2 border-indigo-300 hover:shadow-lg transition-all">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-400 to-indigo-600 flex items-center justify-center text-4xl mb-4">⚡</div>
          <h3 className="text-lg font-extrabold text-slate-800 mb-1">PWA (پیشنهادی)</h3>
          <p className="text-xs text-slate-500 mb-4">بدون نیاز به دانلود، مستقیم روی مرورگر نصب کنید</p>
          <div className="space-y-2 mb-4 text-xs text-slate-600">
            <div className="flex items-center gap-2"><span className="text-indigo-500">✓</span> سریع و آسان</div>
            <div className="flex items-center gap-2"><span className="text-indigo-500">✓</span> کار آفلاین</div>
            <div className="flex items-center gap-2"><span className="text-indigo-500">✓</span> بدون نیاز به نصب</div>
          </div>
          <button onClick={() => alert('برای نصب PWA:\n1. روی آندروید با Chrome به سایت بروید\n2. منوی ⋮ را باز کنید\n3. گزینه "Add to Home Screen" را انتخاب کنید')}
            className="btn bg-indigo-500 text-white hover:bg-indigo-600 w-full justify-center">
            ⚡ راهنمای نصب
          </button>
        </div>
      </div>

      {/* Features */}
      <section className="bg-white rounded-2xl p-6 md:p-8 mb-8 border border-slate-100">
        <h2 className="text-xl font-extrabold text-slate-800 mb-6 text-center">✨ امکانات اپلیکیشن موبایل</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: '🛒', title: 'خرید سریع', desc: 'افزودن به سبد با یک کلیک' },
            { icon: '📦', title: 'پیگیری سفارش', desc: 'اعلان فوری وضعیت سفارش' },
            { icon: '🎁', title: 'تخفیف‌های اختصاصی', desc: 'کدهای ویژه فقط برای اپلیکیشن' },
            { icon: '🔔', title: 'اعلان هوشمند', desc: 'اطلاع از محصولات جدید' },
            { icon: '💳', title: 'پرداخت آسان', desc: 'کیف پول داخلی اپلیکیشن' },
            { icon: '📍', title: 'آدرس‌های ذخیره شده', desc: 'بدون نیاز به وارد کردن مجدد' },
            { icon: '⭐', title: 'نظر و امتیاز', desc: 'ثبت نظر در لحظه' },
            { icon: '📞', title: 'پشتیبانی آنلاین', desc: 'گفتگوی مستقیم با کارشناسان' },
          ].map((f, i) => (
            <div key={i} className="text-center p-3 rounded-xl hover:bg-slate-50 transition-all">
              <div className="text-4xl mb-2">{f.icon}</div>
              <div className="font-bold text-sm text-slate-800">{f.title}</div>
              <div className="text-[10px] text-slate-500 mt-1">{f.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* How to install */}
      <section className="bg-white rounded-2xl p-6 md:p-8 mb-8 border border-slate-100">
        <h2 className="text-xl font-extrabold text-slate-800 mb-6">📋 راهنمای نصب</h2>

        <div className="mb-6">
          <h3 className="font-bold text-slate-700 mb-3 flex items-center gap-2">🤖 نصب روی اندروید</h3>
          <ol className="list-decimal list-inside space-y-2 text-sm text-slate-600 mr-2">
            <li>روی دکمه «دانلود APK» بالا بزنید</li>
            <li>فایل دانلود شده را باز کنید</li>
            <li>اگر پیام «نصب از منابع نامشخص» نمایش داده شد، به تنظیمات بروید و اجازه دهید</li>
            <li>برنامه را نصب کنید</li>
            <li>آیکون سلامت‌مارکت روی صفحه اصلی شما ظاهر می‌شود</li>
          </ol>
        </div>

        <div className="mb-6">
          <h3 className="font-bold text-slate-700 mb-3 flex items-center gap-2">🍎 نصب روی iOS (آیفون)</h3>
          <ol className="list-decimal list-inside space-y-2 text-sm text-slate-600 mr-2">
            <li>با مرورگر Safari به آدرس سایت بروید</li>
            <li>روی دکمه اشتراک‌گذاری (⬆️) در پایین صفحه بزنید</li>
            <li>گزینه «Add to Home Screen» را انتخاب کنید</li>
            <li>روی «Add» بزنید</li>
            <li>آیکون سلامت‌مارکت روی صفحه اصلی آیفون شما اضافه می‌شود</li>
          </ol>
        </div>

        <div>
          <h3 className="font-bold text-slate-700 mb-3 flex items-center gap-2">⚡ نصب سریع PWA (پیشنهادی)</h3>
          <ol className="list-decimal list-inside space-y-2 text-sm text-slate-600 mr-2">
            <li>با Chrome روی اندروید یا Safari روی iOS به سایت بروید</li>
            <li>منوی مرورگر (⋮ روی Chrome یا ⬆️ روی Safari) را باز کنید</li>
            <li>گزینه «Add to Home Screen» یا «افزودن به صفحه اصلی» را انتخاب کنید</li>
            <li>آیکون اپلیکیشن روی صفحه اصلی ظاهر می‌شود</li>
            <li>اپلیکیشن به‌صورت تمام صفحه و آفلاین کار می‌کند - دقیقاً مثل اپ نیتیو!</li>
          </ol>
        </div>
      </section>

      {/* QR Code */}
      <section className="bg-gradient-to-l from-slate-800 to-slate-900 rounded-2xl p-6 md:p-8 text-white text-center">
        <h2 className="text-xl font-extrabold mb-2">📷 اسکن QR کد</h2>
        <p className="text-slate-300 text-sm mb-6">برای دسترسی سریع، QR کد زیر را با دوربین موبایل خود اسکن کنید</p>
        <div className="bg-white p-4 rounded-2xl inline-block">
          {/* Simple QR code placeholder */}
          <div className="w-48 h-48 bg-slate-900 rounded-lg flex items-center justify-center text-white text-6xl">
            ▦
          </div>
        </div>
        <p className="text-slate-400 text-xs mt-4">آدرس سایت: http://localhost:8000</p>
        <Link to="/" className="btn bg-white text-slate-800 hover:bg-slate-100 mt-6">بازگشت به فروشگاه</Link>
      </section>
    </div>
  )
}
