import { useState, useEffect } from 'react'
import { finance } from '../../api'
import { rial, formatJalali, toFa, badge, label, todayIso } from './financeUtils'

export default function FinanceVouchers() {
  const [list, setList] = useState([])
  const [accounts, setAccounts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [filter, setFilter] = useState({ status: '', date_from: '', date_to: '', no: '' })
  const [sel, setSel] = useState(null)

  const load = () => {
    setLoading(true)
    finance.vouchers(filter).then(setList).finally(() => setLoading(false))
  }
  useEffect(() => { finance.accounts().then(setAccounts).catch(() => {}); load() }, [])
  useEffect(() => { load() }, [filter])

  const accName = (code) => accounts.find((a) => a.code === code)?.name || code

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-xl font-bold text-slate-800">📒 اسناد حسابداری</h1>
        <button onClick={() => setShowForm(true)} className="btn btn-primary !bg-indigo-600 !text-xs">+ سند جدید</button>
      </div>

      {/* فیلتر */}
      <div className="card !p-3 grid grid-cols-2 md:grid-cols-4 gap-2">
        <input className="input !text-sm" placeholder="شماره سند" value={filter.no} onChange={(e) => setFilter({ ...filter, no: e.target.value })} />
        <input type="date" className="input !text-sm" value={filter.date_from} onChange={(e) => setFilter({ ...filter, date_from: e.target.value })} />
        <input type="date" className="input !text-sm" value={filter.date_to} onChange={(e) => setFilter({ ...filter, date_to: e.target.value })} />
        <select className="input !text-sm" value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value })}>
          <option value="">همه وضعیت‌ها</option>
          <option value="confirmed">قطعی</option>
          <option value="draft">پیش‌نویس</option>
        </select>
      </div>

      {loading ? <div className="p-8 text-center text-slate-400">در حال بارگذاری…</div> : (
        <div className="card !p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                <th className="px-3 py-2.5 text-right">شماره</th><th className="px-3 py-2.5 text-right">تاریخ</th>
                <th className="px-3 py-2.5 text-right">شرح</th><th className="px-3 py-2.5 text-right">مبلغ</th>
                <th className="px-3 py-2.5 text-right">وضعیت</th><th className="px-3 py-2.5 text-right">منبع</th>
              </tr></thead>
              <tbody>
                {list.length === 0 ? <tr><td colSpan="6" className="text-center py-8 text-slate-400">سندی یافت نشد</td></tr> :
                  list.map((v) => (
                    <tr key={v.id} className="border-b border-slate-100 hover:bg-slate-50 cursor-pointer" onClick={() => finance.voucher(v.id).then(setSel)}>
                      <td className="px-3 py-2.5 font-bold text-indigo-600 persian-num">{v.no}</td>
                      <td className="px-3 py-2.5 persian-num">{formatJalali(v.date)}</td>
                      <td className="px-3 py-2.5 max-w-xs truncate">{v.description}</td>
                      <td className="px-3 py-2.5 persian-num font-bold">{rial(v.total_debit)}</td>
                      <td className="px-3 py-2.5"><span className={`badge ${badge(v.status)}`}>{label(v.status)}</span></td>
                      <td className="px-3 py-2.5 text-xs text-slate-500">{v.source_type === 'manual' ? 'دستی' : label(v.source_type) || v.source_type}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showForm && <VoucherForm accounts={accounts} onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load() }} />}
      {sel && <VoucherDetail voucher={sel} accName={accName} onClose={() => setSel(null)} onChanged={load} />}
    </div>
  )
}

function VoucherForm({ accounts, onClose, onSaved }) {
  const [vdate, setVdate] = useState(todayIso())
  const [description, setDescription] = useState('')
  const [lines, setLines] = useState([{ account_code: '', debit: '', credit: '', description: '' }])
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)

  const moinAccounts = accounts.filter((a) => a.level === 'moin' || a.level === 'col')
  const totalD = lines.reduce((s, l) => s + (Number(l.debit) || 0), 0)
  const totalC = lines.reduce((s, l) => s + (Number(l.credit) || 0), 0)
  const balanced = totalD > 0 && totalD === totalC

  const updateLine = (i, field, val) => {
    const nl = [...lines]
    if (field === 'debit' && val) nl[i].credit = ''
    if (field === 'credit' && val) nl[i].debit = ''
    nl[i][field] = val
    setLines(nl)
  }
  const addLine = () => setLines([...lines, { account_code: '', debit: '', credit: '', description: '' }])
  const delLine = (i) => setLines(lines.filter((_, idx) => idx !== i))

  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    if (!balanced) { setErr('سند متوازن نیست: جمع بدهکار باید برابر بستانکار باشد'); return }
    const cleanLines = lines.filter((l) => l.account_code && (l.debit || l.credit))
    if (cleanLines.length < 2) { setErr('سند باید حداقل دو ردیف داشته باشد'); return }
    setSaving(true)
    try {
      await finance.createVoucher({
        vdate, description,
        lines: cleanLines.map((l) => ({
          account_code: l.account_code,
          debit: Number(l.debit) || 0,
          credit: Number(l.credit) || 0,
          description: l.description,
        })),
        confirm: true,
      })
      onSaved()
    } catch (e2) { setErr(e2.message) }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-800">ثبت سند حسابداری</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">تاریخ سند</label>
              <input type="date" className="input !text-sm" value={vdate} onChange={(e) => setVdate(e.target.value)} required />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">شرح سند</label>
              <input className="input !text-sm" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="شرح کلی سند" required />
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-slate-50"><tr>
                <th className="px-2 py-2 text-right">حساب</th><th className="px-2 py-2 text-right w-28">بدهکار</th>
                <th className="px-2 py-2 text-right w-28">بستانکار</th><th className="px-2 py-2 text-right">شرح ردیف</th><th className="w-8"></th>
              </tr></thead>
              <tbody>
                {lines.map((l, i) => (
                  <tr key={i} className="border-t border-slate-100">
                    <td className="px-1 py-1">
                      <select className="input !text-xs !py-1" value={l.account_code} onChange={(e) => updateLine(i, 'account_code', e.target.value)}>
                        <option value="">انتخاب حساب…</option>
                        {moinAccounts.map((a) => <option key={a.code} value={a.code}>{a.code} — {a.name}</option>)}
                      </select>
                    </td>
                    <td className="px-1 py-1"><input className="input !text-xs !py-1 persian-num" type="number" value={l.debit} onChange={(e) => updateLine(i, 'debit', e.target.value)} disabled={!!l.credit} /></td>
                    <td className="px-1 py-1"><input className="input !text-xs !py-1 persian-num" type="number" value={l.credit} onChange={(e) => updateLine(i, 'credit', e.target.value)} disabled={!!l.debit} /></td>
                    <td className="px-1 py-1"><input className="input !text-xs !py-1" value={l.description} onChange={(e) => updateLine(i, 'description', e.target.value)} /></td>
                    <td className="px-1 py-1 text-center">{lines.length > 1 && <button type="button" onClick={() => delLine(i)} className="text-rose-500">✕</button>}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 font-bold"><tr>
                <td className="px-2 py-2">جمع</td>
                <td className="px-2 py-2 persian-num">{rial(totalD)}</td>
                <td className="px-2 py-2 persian-num">{rial(totalC)}</td>
                <td className="px-2 py-2" colSpan="2">
                  {balanced ? <span className="text-emerald-600 text-xs">✓ متوازن</span> : <span className="text-rose-600 text-xs">نامتازن ({rial(totalD - totalC)})</span>}
                </td>
              </tr></tfoot>
            </table>
          </div>
          <button type="button" onClick={addLine} className="btn btn-secondary !text-xs">+ ردیف جدید</button>

          {err && <div className="bg-rose-50 text-rose-600 text-sm p-3 rounded-xl">{err}</div>}
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={onClose} className="btn btn-secondary !text-sm">انصراف</button>
            <button type="submit" disabled={saving || !balanced} className="btn btn-primary !bg-indigo-600 !text-sm">{saving ? 'در حال ثبت…' : 'ثبت و قطعی کردن سند'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

function VoucherDetail({ voucher, accName, onClose, onChanged }) {
  const [err, setErr] = useState('')
  const reverse = async () => {
    const reason = prompt('دلیل ابطال سند؟')
    if (reason === null) return
    try { await finance.reverseVoucher(voucher.id, { reason }); alert('✓ سند ابطال شد'); onClose(); onChanged() }
    catch (e) { setErr(e.message) }
  }
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">سند {voucher.no}</h2>
            <div className="text-xs text-slate-500 persian-num">{formatJalali(voucher.date)} — {label(voucher.status)}</div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        <div className="bg-slate-50 p-3 rounded-xl mb-3 text-sm"><span className="text-slate-500">شرح:</span> {voucher.description}</div>
        {err && <div className="bg-rose-50 text-rose-600 text-sm p-3 rounded-xl mb-3">{err}</div>}
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50"><tr>
              <th className="px-3 py-2 text-right">حساب</th><th className="px-3 py-2 text-right">تفصیلی</th>
              <th className="px-3 py-2 text-right">بدهکار</th><th className="px-3 py-2 text-right">بستانکار</th>
            </tr></thead>
            <tbody>
              {voucher.lines.map((l) => (
                <tr key={l.id} className="border-t border-slate-100">
                  <td className="px-3 py-2"><div className="font-bold text-xs">{accName(l.account_code)}</div><div className="text-[10px] text-slate-400 persian-num">{l.account_code}</div></td>
                  <td className="px-3 py-2 text-xs text-slate-600">{l.tafsil_name || '—'}</td>
                  <td className="px-3 py-2 persian-num">{l.debit ? rial(l.debit) : ''}</td>
                  <td className="px-3 py-2 persian-num">{l.credit ? rial(l.credit) : ''}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 font-bold"><tr>
              <td className="px-3 py-2" colSpan="2">جمع</td>
              <td className="px-3 py-2 persian-num">{rial(voucher.total_debit)}</td>
              <td className="px-3 py-2 persian-num">{rial(voucher.total_credit)}</td>
            </tr></tfoot>
          </table>
        </div>
        {voucher.status === 'confirmed' && !voucher.reversal_of && (
          <div className="flex justify-end mt-4">
            <button onClick={reverse} className="btn btn-secondary !text-rose-600 !text-sm">ابطال سند (سند معکوس)</button>
          </div>
        )}
        {voucher.reversal_of && <div className="mt-3 text-xs text-amber-600 bg-amber-50 p-2 rounded-lg">این سند، معکوسِ سند #{voucher.reversal_of} است.</div>}
      </div>
    </div>
  )
}
