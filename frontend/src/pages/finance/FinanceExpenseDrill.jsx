import { useState, useEffect } from 'react'
import { finance } from '../../api'
import { rial, formatJalali, toFa, formatJalaliLong } from './financeUtils'

export default function FinanceExpenseDrill() {
  const [level, setLevel] = useState(1)          // 1=category, 2=project, 3=vouchers
  const [cat, setCat] = useState('')             // کد دسته انتخاب‌شده
  const [project, setProject] = useState(null)   // آیدی پروژه انتخاب‌شده
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [month, setMonth] = useState('')          // فیلتر ماه شمسی اختیاری

  const load = () => {
    setLoading(true); setErr('')
    const params = { level, cat, project: project ?? -1, month }
    finance.expenseDrill(params).then(setData).catch((e) => setErr(e.message)).finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [level, cat, project, month])

  // کلیک روی یک دسته → سطح ۲ (پروژه‌های آن دسته)
  const drillCat = (c) => { setCat(c); setProject(null); setLevel(2) }
  // کلیک روی یک پروژه → سطح ۳ (اسناد)
  const drillProject = (pid) => { setProject(pid); setLevel(3) }
  // بازگشت یک سطح
  const back = () => {
    if (level === 3) { setProject(null); setLevel(2) }
    else if (level === 2) { setCat(''); setLevel(1) }
  }

  const breadcrumbs = [
    { label: 'همه هزینه‌ها', onClick: () => { setCat(''); setProject(null); setLevel(1) } },
    ...(level >= 2 && cat ? [{ label: data?.cat ? `دسته ${data.cat}` : 'دسته', onClick: back }] : []),
    ...(level === 3 ? [{ label: project === 0 ? 'بدون پروژه' : `پروژه #${project}` }] : []),
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-xl font-bold text-slate-800">🔍 دریل‌داون هزینه‌ها</h1>
        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-500">فیلتر ماه:</label>
          <select className="input !text-sm !w-40" value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="">همه ماه‌ها</option>
            <option value="1405-01">فروردین ۱۴۰۵</option>
            <option value="1405-02">اردیبهشت ۱۴۰۵</option>
            <option value="1405-03">خرداد ۱۴۰۵</option>
            <option value="1405-04">تیر ۱۴۰۵</option>
            <option value="1405-05">مرداد ۱۴۰۵</option>
            <option value="1405-06">شهریور ۱۴۰۵</option>
            <option value="1405-07">مهر ۱۴۰۵</option>
            <option value="1405-08">آبان ۱۴۰۵</option>
            <option value="1405-09">آذر ۱۴۰۵</option>
            <option value="1405-10">دی ۱۴۰۵</option>
            <option value="1405-11">بهمن ۱۴۰۵</option>
            <option value="1405-12">اسفند ۱۴۰۵</option>
          </select>
        </div>
      </div>

      {/* breadcrumb / مسیر دریل‌داون */}
      <div className="card !p-3 flex items-center gap-1.5 flex-wrap text-sm">
        {breadcrumbs.map((b, i) => (
          <span key={i} className="flex items-center gap-1.5">
            {i > 0 && <span className="text-slate-300">←</span>}
            {b.onClick ? (
              <button onClick={b.onClick} className="text-indigo-600 hover:underline font-medium">{b.label}</button>
            ) : (
              <span className="text-slate-700 font-bold">{b.label}</span>
            )}
          </span>
        ))}
      </div>

      {err && <div className="bg-rose-50 text-rose-600 p-4 rounded-xl text-sm">{err}</div>}

      {loading ? <div className="p-8 text-center text-slate-400">در حال بارگذاری…</div> : !data ? null : (
        <>
          {/* کارت جمع کل */}
          <div className="card !bg-gradient-to-l !from-slate-700 !to-slate-900 !text-white !p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-300">
                  {level === 1 ? 'جمع کل هزینه‌ها' : level === 2 ? `جمع دسته انتخاب‌شده` : 'جمع پروژه انتخاب‌شده'}
                </div>
                <div className="text-2xl font-bold persian-num mt-1">{rial(data.total)} ریال</div>
              </div>
              <div className="text-3xl">{level === 1 ? '📊' : level === 2 ? '📁' : '🧾'}</div>
            </div>
          </div>

          {data.rows.length === 0 ? (
            <div className="card text-center py-10 text-slate-400">موردی در این سطح یافت نشد</div>
          ) : level === 1 ? (
            /* سطح ۱: دسته‌ها */
            <div className="space-y-2">
              {data.rows.map((r) => {
                const pct = data.total ? (r.amount / data.total * 100) : 0
                return (
                  <button key={r.key} onClick={() => drillCat(r.key)}
                    className="card !p-4 w-full text-right hover:!border-indigo-300 hover:!shadow-md transition-all group">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">📁</span>
                        <span className="font-bold text-slate-800">{r.label}</span>
                        <span className="text-[10px] text-slate-400 persian-num">{r.key}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 persian-num">{rial(r.amount)}</span>
                        <span className="text-indigo-400 group-hover:translate-x-[-3px] transition-transform">←</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-[11px] text-slate-500 persian-num w-10 text-left">{pct.toFixed(1)}٪</span>
                    </div>
                  </button>
                )
              })}
            </div>
          ) : level === 2 ? (
            /* سطح ۲: پروژه‌ها */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.rows.map((r) => {
                const pct = data.total ? (r.amount / data.total * 100) : 0
                return (
                  <button key={r.key} onClick={() => drillProject(r.key)}
                    className="card !p-4 text-right hover:!border-indigo-300 hover:!shadow-md transition-all group">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">🏗️</span>
                        <span className="font-bold text-slate-800 text-sm">{r.label}</span>
                      </div>
                      <span className="text-indigo-400 group-hover:translate-x-[-3px] transition-transform">←</span>
                    </div>
                    <div className="font-bold text-slate-800 persian-num">{rial(r.amount)} ریال</div>
                    <div className="flex items-center gap-2 mt-2">
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-teal-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-[10px] text-slate-500 persian-num">{pct.toFixed(1)}٪</span>
                    </div>
                  </button>
                )
              })}
            </div>
          ) : (
            /* سطح ۳: اسناد */
            <div className="card !p-0 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50"><tr>
                    <th className="px-3 py-2.5 text-right">شماره سند</th>
                    <th className="px-3 py-2.5 text-right">تاریخ</th>
                    <th className="px-3 py-2.5 text-right">حساب</th>
                    <th className="px-3 py-2.5 text-right">شرح</th>
                    <th className="px-3 py-2.5 text-right">مبلغ</th>
                  </tr></thead>
                  <tbody>
                    {data.rows.map((r, i) => (
                      <tr key={i} className="border-t border-slate-100 hover:bg-slate-50">
                        <td className="px-3 py-2.5 font-bold text-indigo-600 text-xs persian-num">{r.voucher_no}</td>
                        <td className="px-3 py-2.5 text-xs persian-num whitespace-nowrap">{formatJalali(r.date)}</td>
                        <td className="px-3 py-2.5 text-xs text-slate-600">{r.account}</td>
                        <td className="px-3 py-2.5 text-xs text-slate-600 max-w-xs truncate">{r.desc}</td>
                        <td className="px-3 py-2.5 font-bold persian-num text-xs">{rial(r.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-indigo-50 font-bold"><tr>
                    <td className="px-3 py-2.5" colSpan="4">جمع این پروژه</td>
                    <td className="px-3 py-2.5 persian-num">{rial(data.total)}</td>
                  </tr></tfoot>
                </table>
              </div>
            </div>
          )}

          {/* راهنما */}
          <div className="card !bg-blue-50 !border-blue-200 !p-3 text-xs text-blue-700 leading-6">
            💡 <span className="font-bold">راهنمای دریل‌داون سه‌سطحی:</span> روی هر دسته هزینه کلیک کنید تا پروژه‌های مرتبط را ببینید؛ سپس روی هر پروژه کلیک کنید تا اسناد حسابداری تشکیل‌دهنده آن نمایش داده شوند. این ساختار ردیابی دقیق هزینه‌ها از سطح کلان تا سند را ممکن می‌کند.
          </div>
        </>
      )}
    </div>
  )
}
