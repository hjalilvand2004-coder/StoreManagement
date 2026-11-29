import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { finance } from '../../api'
import { rial, formatJalali, toFa } from './financeUtils'

export function FinanceJournal() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({ date_from: '', date_to: '', voucher_no: '', account_code: '' })

  const load = () => { setLoading(true); finance.journal(filter).then(setRows).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [filter])

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-800">📔 دفتر روزنامه</h1>
      <div className="card !p-3 grid grid-cols-2 md:grid-cols-4 gap-2">
        <input className="input !text-sm" placeholder="شماره سند" value={filter.voucher_no} onChange={(e) => setFilter({ ...filter, voucher_no: e.target.value })} />
        <input className="input !text-sm" placeholder="کد حساب" value={filter.account_code} onChange={(e) => setFilter({ ...filter, account_code: e.target.value })} />
        <input type="date" className="input !text-sm" value={filter.date_from} onChange={(e) => setFilter({ ...filter, date_from: e.target.value })} />
        <input type="date" className="input !text-sm" value={filter.date_to} onChange={(e) => setFilter({ ...filter, date_to: e.target.value })} />
      </div>
      {loading ? <div className="p-8 text-center text-slate-400">در حال بارگذاری…</div> : (
        <div className="card !p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50"><tr>
                <th className="px-2 py-2 text-right">تاریخ</th><th className="px-2 py-2 text-right">شماره سند</th>
                <th className="px-2 py-2 text-right">حساب</th><th className="px-2 py-2 text-right">تفصیلی</th>
                <th className="px-2 py-2 text-right">شرح</th><th className="px-2 py-2 text-right">بدهکار</th>
                <th className="px-2 py-2 text-right">بستانکار</th>
              </tr></thead>
              <tbody>
                {rows.length === 0 ? <tr><td colSpan="7" className="text-center py-8 text-slate-400">ردیفی یافت نشد</td></tr> :
                  rows.map((r, i) => (
                    <tr key={i} className="border-t border-slate-100">
                      <td className="px-2 py-1.5 persian-num whitespace-nowrap">{formatJalali(r.date)}</td>
                      <td className="px-2 py-1.5 font-bold text-indigo-600 persian-num">{r.voucher_no}</td>
                      <td className="px-2 py-1.5"><div>{r.account_name}</div><div className="text-[10px] text-slate-400 persian-num">{r.account_code}</div></td>
                      <td className="px-2 py-1.5 text-slate-600">{r.tafsil || '—'}</td>
                      <td className="px-2 py-1.5 text-slate-600 max-w-xs truncate">{r.line_desc || r.voucher_desc}</td>
                      <td className="px-2 py-1.5 persian-num">{r.debit ? rial(r.debit) : ''}</td>
                      <td className="px-2 py-1.5 persian-num">{r.credit ? rial(r.credit) : ''}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export function FinanceTrial() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({ date_from: '', date_to: '' })
  const load = () => { setLoading(true); finance.trialBalance(filter).then(setRows).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [filter])

  const totOD = rows.reduce((s, r) => s + r.open_debit, 0)
  const totOC = rows.reduce((s, r) => s + r.open_credit, 0)
  const totMD = rows.reduce((s, r) => s + r.move_debit, 0)
  const totMC = rows.reduce((s, r) => s + r.move_credit, 0)
  const totCD = rows.reduce((s, r) => s + r.close_debit, 0)
  const totCC = rows.reduce((s, r) => s + r.close_credit, 0)

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-800">⚖️ تراز آزمایشی</h1>
      <div className="card !p-3 grid grid-cols-2 gap-2">
        <div><label className="text-xs text-slate-500">از تاریخ</label><input type="date" className="input !text-sm" value={filter.date_from} onChange={(e) => setFilter({ ...filter, date_from: e.target.value })} /></div>
        <div><label className="text-xs text-slate-500">تا تاریخ</label><input type="date" className="input !text-sm" value={filter.date_to} onChange={(e) => setFilter({ ...filter, date_to: e.target.value })} /></div>
      </div>
      {loading ? <div className="p-8 text-center text-slate-400">در حال بارگذاری…</div> : (
        <div className="card !p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50"><tr>
                <th className="px-2 py-2 text-right" rowSpan="2">کد</th><th className="px-2 py-2 text-right" rowSpan="2">نام حساب</th>
                <th className="px-2 py-1 text-center" colSpan="2">مانده اول</th>
                <th className="px-2 py-1 text-center" colSpan="2">گردش دوره</th>
                <th className="px-2 py-1 text-center" colSpan="2">مانده پایان</th>
              </tr><tr className="bg-slate-50">
                <th className="px-2 py-1 text-right">بدهکار</th><th className="px-2 py-1 text-right">بستانکار</th>
                <th className="px-2 py-1 text-right">بدهکار</th><th className="px-2 py-1 text-right">بستانکار</th>
                <th className="px-2 py-1 text-right">بدهکار</th><th className="px-2 py-1 text-right">بستانکار</th>
              </tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.code} className="border-t border-slate-100 hover:bg-indigo-50 cursor-pointer">
                    <td className="px-2 py-1.5"><Link to={`/admin/finance/ledgers/moin/${r.code}`} className="font-bold text-indigo-600 persian-num hover:underline">{r.code}</Link></td>
                    <td className="px-2 py-1.5"><Link to={`/admin/finance/ledgers/moin/${r.code}`} className="hover:text-indigo-600 hover:underline">{r.name}</Link></td>
                    <td className="px-2 py-1.5 persian-num text-right">{r.open_debit ? rial(r.open_debit) : ''}</td>
                    <td className="px-2 py-1.5 persian-num text-right">{r.open_credit ? rial(r.open_credit) : ''}</td>
                    <td className="px-2 py-1.5 persian-num text-right">{r.move_debit ? rial(r.move_debit) : ''}</td>
                    <td className="px-2 py-1.5 persian-num text-right">{r.move_credit ? rial(r.move_credit) : ''}</td>
                    <td className="px-2 py-1.5 persian-num text-right font-bold text-emerald-600">{r.close_debit ? rial(r.close_debit) : ''}</td>
                    <td className="px-2 py-1.5 persian-num text-right font-bold text-rose-600">{r.close_credit ? rial(r.close_credit) : ''}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-indigo-50 font-bold"><tr>
                <td className="px-2 py-2" colSpan="2">جمع کل</td>
                <td className="px-2 py-2 persian-num">{rial(totOD)}</td><td className="px-2 py-2 persian-num">{rial(totOC)}</td>
                <td className="px-2 py-2 persian-num">{rial(totMD)}</td><td className="px-2 py-2 persian-num">{rial(totMC)}</td>
                <td className="px-2 py-2 persian-num">{rial(totCD)}</td><td className="px-2 py-2 persian-num">{rial(totCC)}</td>
              </tr></tfoot>
            </table>
          </div>
        </div>
      )}
      {!loading && totCD === totCC && rows.length > 0 && <div className="bg-emerald-50 text-emerald-700 p-3 rounded-xl text-sm text-center">✓ تراز آزمایشی متوازن است (جمع بدهکار = جمع بستانکار)</div>}
      <div className="text-xs text-slate-400">💡 برای مشاهده دفتر معین هر حساب (گردش ردیف به ردیف با مانده تجمعی)، روی کد یا نام حساب کلیک کنید.</div>
    </div>
  )
}

export function FinancePnl() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({ date_from: '', date_to: '' })
  const load = () => { setLoading(true); finance.pnl(filter).then(setData).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [filter])

  if (loading) return <div className="p-8 text-center text-slate-400">در حال بارگذاری…</div>
  if (!data) return null

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-800">📈 صورت سود و زیان</h1>
      <div className="card !p-3 grid grid-cols-2 gap-2">
        <div><label className="text-xs text-slate-500">از تاریخ</label><input type="date" className="input !text-sm" value={filter.date_from} onChange={(e) => setFilter({ ...filter, date_from: e.target.value })} /></div>
        <div><label className="text-xs text-slate-500">تا تاریخ</label><input type="date" className="input !text-sm" value={filter.date_to} onChange={(e) => setFilter({ ...filter, date_to: e.target.value })} /></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card !p-4"><div className="text-xs text-slate-500">درآمد کل</div><div className="text-lg font-bold text-emerald-600 persian-num mt-1">{rial(data.total_revenue)} ریال</div></div>
        <div className="card !p-4"><div className="text-xs text-slate-500">هزینه کل</div><div className="text-lg font-bold text-rose-600 persian-num mt-1">{rial(data.total_expense)} ریال</div></div>
        <div className={`card !p-4 ${data.profit >= 0 ? '!bg-emerald-50' : '!bg-rose-50'}`}><div className="text-xs text-slate-500">سود/(زیان) خالص</div><div className={`text-lg font-bold persian-num mt-1 ${data.profit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{rial(data.profit)} ریال</div></div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-3">درآمدها</h3>
          <div className="space-y-1">
            {data.revenues.length === 0 ? <div className="text-sm text-slate-400">درآمدی ثبت نشده</div> :
              data.revenues.map((r) => (
                <Link key={r.code} to={`/admin/finance/ledgers/moin/${r.code}`} className="flex justify-between items-center py-1.5 border-b border-slate-100 last:border-0 hover:bg-slate-50 rounded px-1 -mx-1">
                  <div><span className="text-xs text-slate-400 persian-num">{r.code}</span> <span className="text-sm text-slate-700 hover:text-indigo-600">{r.name}</span></div>
                  <span className="font-bold text-emerald-600 text-sm persian-num">{rial(r.amount)}</span>
                </Link>
              ))}
          </div>
        </div>
        <div className="card">
          <h3 className="font-bold text-slate-800 mb-3">هزینه‌ها</h3>
          <div className="space-y-1">
            {data.expenses.length === 0 ? <div className="text-sm text-slate-400">هزینه‌ای ثبت نشده</div> :
              data.expenses.map((r) => (
                <Link key={r.code} to={`/admin/finance/ledgers/moin/${r.code}`} className="flex justify-between items-center py-1.5 border-b border-slate-100 last:border-0 hover:bg-slate-50 rounded px-1 -mx-1">
                  <div><span className="text-xs text-slate-400 persian-num">{r.code}</span> <span className="text-sm text-slate-700 hover:text-indigo-600">{r.name}</span></div>
                  <span className="font-bold text-rose-600 text-sm persian-num">{rial(r.amount)}</span>
                </Link>
              ))}
          </div>
        </div>
      </div>
      <div className="text-xs text-slate-400">💡 برای مشاهده دفتر معین هر حساب، روی کد یا نام آن کلیک کنید.</div>
    </div>
  )
}

export function FinanceBalance() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [asOf, setAsOf] = useState('')
  const load = () => { setLoading(true); finance.balanceSheet({ as_of: asOf }).then(setData).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [asOf])

  if (loading) return <div className="p-8 text-center text-slate-400">در حال بارگذاری…</div>
  if (!data) return null

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-xl font-bold text-slate-800">🏦 ترازنامه (صورت وضعیت مالی)</h1>
        <input type="date" className="input !text-sm !w-40" value={asOf} onChange={(e) => setAsOf(e.target.value)} placeholder="تا تاریخ" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <BalanceColumn title="دارایی‌ها" rows={data.assets} total={data.total_assets} color="emerald" />
        <BalanceColumn title="بدهی‌ها" rows={data.liabilities} total={data.total_liabilities} color="rose" />
        <BalanceColumn title="حقوق مالکانه" rows={data.equity} total={data.total_equity} color="indigo" extra={[{ label: 'سود دوره', amount: data.profit }]} />
      </div>
      <div className="card !p-4">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div><div className="text-xs text-slate-500">کل دارایی‌ها</div><div className="font-bold text-emerald-600 persian-num">{rial(data.total_assets)}</div></div>
          <div><div className="text-xs text-slate-500">کل بدهی‌ها</div><div className="font-bold text-rose-600 persian-num">{rial(data.total_liabilities)}</div></div>
          <div><div className="text-xs text-slate-500">کل حقوق مالکانه</div><div className="font-bold text-indigo-600 persian-num">{rial(data.total_equity)}</div></div>
        </div>
        <div className={`mt-3 p-2 rounded-lg text-center text-sm ${data.check === 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
          {data.check === 0 ? `✓ ترازنامه متوازن است (دارایی = بدهی + حقوق مالکانه)` : `اختلاف تراز: ${rial(data.check)} ریال`}
        </div>
      </div>
    </div>
  )
}

function BalanceColumn({ title, rows, total, color, extra }) {
  const colors = { emerald: 'text-emerald-600', rose: 'text-rose-600', indigo: 'text-indigo-600' }
  return (
    <div className="card">
      <h3 className="font-bold text-slate-800 mb-3 pb-2 border-b">{title}</h3>
      <div className="space-y-1">
        {rows.length === 0 && <div className="text-sm text-slate-400 py-2">موردی ثبت نشده</div>}
        {rows.map((r) => (
          <Link key={r.code} to={`/admin/finance/ledgers/moin/${r.code}`} className="flex justify-between items-center py-1.5 border-b border-slate-50 last:border-0 hover:bg-slate-50 rounded px-1 -mx-1 transition-colors">
            <div><span className="text-xs text-slate-400 persian-num">{r.code}</span> <span className="text-sm hover:text-indigo-600">{r.name}</span></div>
            <span className={`font-bold text-sm persian-num ${colors[color]}`}>{rial(r.amount)}</span>
          </Link>
        ))}
        {extra && extra.map((e, i) => (
          <div key={i} className="flex justify-between items-center py-1.5 border-b border-slate-50 last:border-0">
            <span className="text-sm text-slate-600">{e.label}</span>
            <span className={`font-bold text-sm persian-num ${colors[color]}`}>{rial(e.amount)}</span>
          </div>
        ))}
      </div>
      <div className="mt-2 pt-2 border-t-2 border-slate-200 flex justify-between font-bold">
        <span>جمع</span><span className={`persian-num ${colors[color]}`}>{rial(total)}</span>
      </div>
    </div>
  )
}
