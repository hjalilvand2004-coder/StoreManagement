import { useState, useEffect } from 'react'
import { settings as settingsApi } from '../../api'
import { useApp } from '../../store/AppContext'
import { Loading, EmptyState } from '../../components/Loading'
import { THEMES } from '../../themes'
import { formatNumber } from '../../utils'

export default function SiteSettingsPage() {
  const [tab, setTab] = useState('general') // general | access | theme
  const [siteSettings, setSiteSettings] = useState(null)
  const [pages, setPages] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const { theme, changeTheme, user } = useApp()

  useEffect(() => {
    Promise.all([settingsApi.get(), settingsApi.listPages()]).then(([s, p]) => {
      setSiteSettings(s)
      setPages(p)
    }).finally(() => setLoading(false))
  }, [])

  const saveSettings = async () => {
    setSaving(true)
    try {
      await settingsApi.update(siteSettings)
      setMessage('✓ تنظیمات ذخیره شد')
      setTimeout(() => setMessage(''), 3000)
    } catch (e) {
      alert('خطا: ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  const togglePageAccess = async (page, field) => {
    const updated = { ...page, [field]: !page[field] }
    try {
      await settingsApi.updatePage(page.id, updated)
      setPages(pages.map((p) => p.id === page.id ? updated : p))
    } catch (e) {
      alert('خطا: ' + e.message)
    }
  }

  if (loading) return <Loading />

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-800 mb-1">تنظیمات سایت</h1>
        <p className="text-sm text-slate-500">مدیریت تنظیمات کلی، کنترل دسترسی صفحات و تم رنگی</p>
      </div>

      {message && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-xl animate-fade-in">
          {message}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 bg-slate-100 p-1 rounded-xl">
        <button onClick={() => setTab('general')} className={`tab flex-1 ${tab === 'general' ? 'tab-active' : 'tab-inactive'}`}>⚙️ تنظیمات عمومی</button>
        <button onClick={() => setTab('access')} className={`tab flex-1 ${tab === 'access' ? 'tab-active' : 'tab-inactive'}`}>🔐 کنترل دسترسی</button>
        <button onClick={() => setTab('theme')} className={`tab flex-1 ${tab === 'theme' ? 'tab-active' : 'tab-inactive'}`}>🎨 تم رنگی</button>
      </div>

      {/* General settings */}
      {tab === 'general' && siteSettings && (
        <div className="card space-y-4">
          <h3 className="font-bold text-slate-800">اطلاعات سایت</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="label">نام سایت (فارسی)</label><input className="input" value={siteSettings.site_name || ''} onChange={(e) => setSiteSettings({ ...siteSettings, site_name: e.target.value })} /></div>
            <div><label className="label">نام سایت (انگلیسی)</label><input className="input" value={siteSettings.site_name_en || ''} onChange={(e) => setSiteSettings({ ...siteSettings, site_name_en: e.target.value })} /></div>
            <div><label className="label">تلفن</label><input className="input persian-num" value={siteSettings.phone || ''} onChange={(e) => setSiteSettings({ ...siteSettings, phone: e.target.value })} /></div>
            <div><label className="label">ایمیل</label><input className="input" value={siteSettings.email || ''} onChange={(e) => setSiteSettings({ ...siteSettings, email: e.target.value })} /></div>
            <div className="md:col-span-2"><label className="label">آدرس</label><textarea className="input" rows={2} value={siteSettings.address || ''} onChange={(e) => setSiteSettings({ ...siteSettings, address: e.target.value })} /></div>
            <div><label className="label">ساعات کاری</label><input className="input" value={siteSettings.working_hours || ''} onChange={(e) => setSiteSettings({ ...siteSettings, working_hours: e.target.value })} placeholder="شنبه تا چهارشنبه ۹ تا ۱۸" /></div>
            <div><label className="label">تم پیش‌فرض</label>
              <select className="input" value={siteSettings.default_theme || 'red'} onChange={(e) => setSiteSettings({ ...siteSettings, default_theme: e.target.value })}>
                {Object.entries(THEMES).map(([k, t]) => <option key={k} value={k}>{t.name}</option>)}
              </select>
            </div>
          </div>

          <h3 className="font-bold text-slate-800 mt-4">تنظیمات فروش</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div><label className="label">آستانه ارسال رایگان (ریال)</label><input type="number" className="input persian-num" value={siteSettings.free_shipping_threshold || 0} onChange={(e) => setSiteSettings({ ...siteSettings, free_shipping_threshold: Number(e.target.value) })} /></div>
            <div><label className="label">هزینه ارسال پیش‌فرض (ریال)</label><input type="number" className="input persian-num" value={siteSettings.default_shipping_cost || 0} onChange={(e) => setSiteSettings({ ...siteSettings, default_shipping_cost: Number(e.target.value) })} /></div>
            <div><label className="label">نرخ مالیات (٪)</label><input type="number" className="input persian-num" value={siteSettings.tax_rate || 0} onChange={(e) => setSiteSettings({ ...siteSettings, tax_rate: Number(e.target.value) })} /></div>
          </div>

          <div className="flex items-center gap-3 bg-amber-50 p-3 rounded-xl">
            <div className={`toggle ${siteSettings.is_maintenance_mode}`} onClick={() => setSiteSettings({ ...siteSettings, is_maintenance_mode: !siteSettings.is_maintenance_mode })}></div>
            <div><div className="font-bold text-sm">حالت تعمیرات</div><div className="text-xs text-slate-500">سایت برای کاربران غیرفعال می‌شود</div></div>
          </div>

          <button onClick={saveSettings} disabled={saving} className="btn-primary w-full justify-center">
            {saving ? 'در حال ذخیره...' : '💾 ذخیره تنظیمات'}
          </button>
        </div>
      )}

      {/* Access control */}
      {tab === 'access' && (
        <div className="card !p-0 overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <h3 className="font-bold text-slate-800">کنترل دسترسی به صفحات</h3>
            <p className="text-xs text-slate-500 mt-1">مشخص کنید کدام نقش‌ها به کدام صفحات دسترسی دارند</p>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>صفحه</th>
                  <th>دسته</th>
                  <th>👤 مشتری</th>
                  <th>💼 کارشناس</th>
                  <th>🚚 پیک</th>
                  <th>🌐 مهمان</th>
                  <th>👁️ مشاهده</th>
                  <th>➕ افزودن</th>
                  <th>✏️ ویرایش</th>
                  <th>🗑️ حذف</th>
                </tr>
              </thead>
              <tbody>
                {pages.map((p) => (
                  <tr key={p.id}>
                    <td className="font-bold">{p.page_label}</td>
                    <td><span className="badge badge-gray">{p.page_category}</span></td>
                    <td><div className={`toggle ${p.can_customer}`} onClick={() => togglePageAccess(p, 'can_customer')}></div></td>
                    <td><div className={`toggle ${p.can_sales_agent}`} onClick={() => togglePageAccess(p, 'can_sales_agent')}></div></td>
                    <td><div className={`toggle ${p.can_delivery}`} onClick={() => togglePageAccess(p, 'can_delivery')}></div></td>
                    <td><div className={`toggle ${p.can_guest}`} onClick={() => togglePageAccess(p, 'can_guest')}></div></td>
                    <td><div className={`toggle ${p.can_view}`} onClick={() => togglePageAccess(p, 'can_view')}></div></td>
                    <td><div className={`toggle ${p.can_create}`} onClick={() => togglePageAccess(p, 'can_create')}></div></td>
                    <td><div className={`toggle ${p.can_edit}`} onClick={() => togglePageAccess(p, 'can_edit')}></div></td>
                    <td><div className={`toggle ${p.can_delete}`} onClick={() => togglePageAccess(p, 'can_delete')}></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4 bg-slate-50 text-xs text-slate-500">
            💡 مدیر سیستم همیشه به تمام صفحات دسترسی کامل دارد. نقش‌های دیگر بر اساس تنظیمات بالا محدود می‌شوند.
          </div>
        </div>
      )}

      {/* Theme picker */}
      {tab === 'theme' && (
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-2">انتخاب تم رنگی سایت</h3>
          <p className="text-sm text-slate-500 mb-4">
            تم انتخابی شما در این مرورگر ذخیره می‌شود. {user && 'همچنین در حساب کاربری شما ثبت می‌شود.'}
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {Object.entries(THEMES).map(([id, t]) => (
              <div key={id} onClick={() => changeTheme(id)}
                className={`theme-option ${theme === id ? 'theme-option-active' : 'theme-option-inactive'}`}>
                <div className="w-full h-20 rounded-xl mb-3" style={{ background: t.gradient }}></div>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sm">{t.name}</div>
                    <div className="flex gap-1 mt-1">
                      <div className="w-5 h-5 rounded" style={{ background: t.primary }}></div>
                      <div className="w-5 h-5 rounded" style={{ background: t.primaryDark }}></div>
                      <div className="w-5 h-5 rounded" style={{ background: t.primaryLight }}></div>
                    </div>
                  </div>
                  {theme === id && <div className="text-2xl">✓</div>}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 p-3 bg-blue-50 rounded-xl text-sm text-blue-700">
            💡 پس از انتخاب تم، تمام بخش‌های سایت (فروشگاه، پنل مدیریت، پنل کارشناس) با رنگ جدید نمایش داده می‌شوند.
          </div>
        </div>
      )}
    </div>
  )
}
