import { useState, useEffect, useRef } from 'react'
import { finance } from '../../api'
import { rial, formatJalali } from './financeUtils'

/* =========================================================
 *  قابلیت‌های تکمیلی حسابداری استاندارد (مستند مالیار v1.10.3)
 *  - تاریخچه سهام (shares) با ثبت/حذف رکورد
 *  - پیوست فاکتور/رسید هزینه (attachments)
 *  - صورت‌حساب جداگانه عضو (statement)
 *  - مدیریت PIN دومرحله‌ای
 * =======================================================*/

// ---------- ۱) تاریخچه سهام ----------
export function ShareHistory({ memberId, canEdit }) {
  const [shares, setShares] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ percent: '', from_date: '', to_date: '', doc_ref: '', note: '' })
  const [msg, setMsg] = useState('')
  const load = () => finance.listShares(memberId).then(setShares).catch(() => setShares([]))
  useEffect(() => { load() }, [memberId])

  const add = async (e) => {
    e.preventDefault(); setMsg('')
    try {
      await finance.createShare(memberId, {
        percent_bp: Math.round(Number(form.percent) * 100),  // درصد → ده‌هزارک
        from_date: form.from_date, to_date: form.to_date || null,
        doc_ref: form.doc_ref, note: form.note,
      })
      setForm({ percent: '', from_date: '', to_date: '', doc_ref: '', note: '' })
      setShowForm(false); load()
    } catch (e2) { setMsg(e2.message) }
  }
  const del = async (sid) => {
    if (!confirm('این رکورد سهم حذف شود؟')) return
    try { await finance.deleteShare(memberId, sid); load() } catch (e) { alert(e.message) }
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
        <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5"><span>📊</span>تاریخچه سهام</h3>
        {canEdit && <button onClick={() => setShowForm(!showForm)} className="text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded-lg hover:bg-indigo-100">+ ثبت سهم</button>}
      </div>
      {shares.length === 0 ? (
        <div className="text-center text-xs text-slate-400 py-3">سهمی ثبت نشده</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr><th className="px-2 py-1.5 text-right">از تاریخ</th><th className="px-2 py-1.5 text-right">تا تاریخ</th><th className="px-2 py-1.5 text-right">درصد سهم</th><th className="px-2 py-1.5 text-right">سند مرجع</th><th className="px-2 py-1.5 text-right">یادداشت</th>{canEdit && <th></th>}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shares.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-2 py-1.5 persian-num">{formatJalali(s.from_date)}</td>
                  <td className="px-2 py-1.5 persian-num">{s.to_date ? formatJalali(s.to_date) : 'تاکنون'}</td>
                  <td className="px-2 py-1.5 font-bold text-indigo-600 persian-num">{(s.percent_bp / 100).toFixed(2)}٪</td>
                  <td className="px-2 py-1.5 text-slate-500">{s.doc_ref || '—'}</td>
                  <td className="px-2 py-1.5 text-slate-500">{s.note || '—'}</td>
                  {canEdit && <td className="px-2 py-1.5"><button onClick={() => del(s.id)} className="text-rose-500 hover:text-rose-700">✕</button></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {canEdit && showForm && (
        <form onSubmit={add} className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 md:grid-cols-3 gap-2">
          <input type="date" className="input !text-xs !py-2" placeholder="از تاریخ" value={form.from_date} onChange={(e) => setForm({ ...form, from_date: e.target.value })} required />
          <input type="date" className="input !text-xs !py-2" placeholder="تا تاریخ (اختیاری)" value={form.to_date} onChange={(e) => setForm({ ...form, to_date: e.target.value })} />
          <input type="number" step="0.01" className="input !text-xs !py-2 persian-num" placeholder="درصد سهم (مثلاً 25)" value={form.percent} onChange={(e) => setForm({ ...form, percent: e.target.value })} required />
          <input className="input !text-xs !py-2" placeholder="شماره سند/مصوبه" value={form.doc_ref} onChange={(e) => setForm({ ...form, doc_ref: e.target.value })} />
          <input className="input !text-xs !py-2 col-span-2 md:col-span-2" placeholder="یادداشت" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          {msg && <div className="col-span-2 md:col-span-3 text-xs text-rose-600">{msg}</div>}
          <button type="submit" className="btn btn-primary !bg-indigo-600 !text-xs col-span-2 md:col-span-3">ثبت سهم</button>
        </form>
      )}
    </div>
  )
}

// ---------- ۲) صورت‌حساب جداگانه عضو ----------
export function MemberStatementView({ memberId }) {
  const [st, setSt] = useState(null)
  const [tab, setTab] = useState('commitments')
  useEffect(() => { finance.memberStatement(memberId).then(setSt).catch(() => setSt(null)) }, [memberId])
  if (!st) return <div className="card text-center text-slate-400 text-sm py-6">در حال بارگذاری صورت‌حساب…</div>

  const tabs = [
    { k: 'commitments', l: 'تعهدات', n: st.commitments?.length || 0 },
    { k: 'payments', l: 'پرداخت‌ها', n: st.payments?.length || 0 },
    { k: 'credits', l: 'اعتبار تهاتر', n: st.credits?.length || 0 },
    { k: 'wallet', l: 'کیف پول', n: st.wallet?.length || 0 },
  ]

  return (
    <div className="card">
      <h3 className="font-bold text-slate-800 text-sm mb-3 pb-2 border-b border-slate-100 flex items-center gap-1.5"><span>🧾</span>صورت‌حساب مالی عضو</h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
        <SumBox label="تعهد کل" value={st.totals?.commitments} color="indigo" />
        <SumBox label="پرداخت‌شده" value={st.totals?.paid} color="emerald" />
        <SumBox label="مانده تعهد" value={st.totals?.remaining} color="rose" />
        <SumBox label="اعتبار تهاتر" value={st.totals?.credits} color="amber" />
      </div>
      <div className="flex gap-1 mb-3 border-b border-slate-100 overflow-x-auto">
        {tabs.map((t) => (
          <button key={t.k} onClick={() => setTab(t.k)} className={`px-3 py-1.5 text-xs font-medium border-b-2 whitespace-nowrap ${tab === t.k ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
            {t.l} <span className="persian-num">({t.n})</span>
          </button>
        ))}
      </div>
      <StatementTab tab={tab} st={st} />
    </div>
  )
}

function StatementTab({ tab, st }) {
  if (tab === 'commitments') return <Rows rows={st.commitments || []} cols={[
    { k: 'funding_no', l: 'مصوبه' }, { k: 'funding_title', l: 'عنوان' },
    { k: 'due_date', l: 'سررسید', f: formatJalali }, { k: 'amount', l: 'مبلغ', n: true },
    { k: 'paid', l: 'پرداخت‌شده', n: true }, { k: 'remaining', l: 'مانده', n: true },
    { k: 'settled', l: 'وضعیت', f: (v) => v ? '✓ تسویه' : '—' },
  ]} />
  if (tab === 'payments') return <Rows rows={st.payments || []} cols={[
    { k: 'no', l: 'شماره' }, { k: 'pay_date', l: 'تاریخ', f: formatJalali },
    { k: 'amount', l: 'مبلغ', n: true }, { k: 'method', l: 'روش' },
    { k: 'tracking_no', l: 'رهگیری' }, { k: 'allocated', l: 'تخصیص‌یافته', n: true },
    { k: 'status', l: 'وضعیت' },
  ]} />
  if (tab === 'credits') return <Rows rows={st.credits || []} cols={[
    { k: 'expense_no', l: 'هزینه' }, { k: 'expense_title', l: 'عنوان' },
    { k: 'amount', l: 'مبلغ', n: true }, { k: 'remaining', l: 'مانده', n: true },
  ]} />
  return <Rows rows={st.wallet || []} cols={[
    { k: 'no', l: 'شماره' }, { k: 'wdate', l: 'تاریخ', f: formatJalali },
    { k: 'type', l: 'نوع' }, { k: 'amount', l: 'مبلغ', n: true }, { k: 'status', l: 'وضعیت' },
  ]} />
}

function Rows({ rows, cols }) {
  if (!rows.length) return <div className="text-center text-xs text-slate-400 py-4">موردی ثبت نشده</div>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead className="bg-slate-50 text-slate-500"><tr>{cols.map((c) => <th key={c.k} className="px-2 py-1.5 text-right font-medium">{c.l}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((r, i) => (
            <tr key={r.id || i} className="hover:bg-slate-50">
              {cols.map((c) => {
                let v = r[c.k]
                if (c.f) v = c.f(v)
                if (c.n) v = v != null ? rial(v) : '—'
                return <td key={c.k} className={`px-2 py-1.5 ${c.n ? 'persian-num text-slate-700' : 'text-slate-600'}`}>{v ?? '—'}</td>
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function SumBox({ label, value, color }) {
  const colors = { indigo: 'text-indigo-600 bg-indigo-50', emerald: 'text-emerald-600 bg-emerald-50', rose: 'text-rose-600 bg-rose-50', amber: 'text-amber-600 bg-amber-50' }
  return (
    <div className={`p-2.5 rounded-xl ${colors[color]}`}>
      <div className="text-[10px] opacity-80">{label}</div>
      <div className="font-bold text-sm persian-num mt-0.5">{value != null ? rial(value) : '—'}</div>
    </div>
  )
}

// ---------- ۳) پیوست هزینه ----------
export function ExpenseAttachments({ expenseId, canEdit }) {
  const [list, setList] = useState([])
  const [exp, setExp] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [msg, setMsg] = useState('')
  const fileRef = useRef(null)
  const load = () => finance.listAttachments(expenseId).then((e) => { setExp(e); setList(e.attachments || []) }).catch(() => {})
  useEffect(() => { load() }, [expenseId])

  const upload = async (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    setUploading(true); setMsg('')
    try {
      const fd = new FormData()
      fd.append('file', f)
      await finance.addAttachment(expenseId, fd)
      if (fileRef.current) fileRef.current.value = ''
      load()
    } catch (e2) { setMsg(e2.message) } finally { setUploading(false) }
  }
  const del = async (attId) => {
    if (!confirm('این پیوست حذف شود؟')) return
    try { await finance.deleteAttachment(expenseId, attId); load() } catch (e) { alert(e.message) }
  }

  return (
    <div className="mt-3 pt-3 border-t border-slate-100">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold text-slate-600">📎 پیوست‌ها ({list.length})</span>
        {canEdit && (
          <label className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg hover:bg-indigo-100 cursor-pointer">
            {uploading ? 'در حال بارگذاری…' : '+ افزودن فایل'}
            <input ref={fileRef} type="file" className="hidden" onChange={upload} accept="image/*,application/pdf" disabled={uploading} />
          </label>
        )}
      </div>
      {msg && <div className="text-xs text-rose-600 mb-2">{msg}</div>}
      {list.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {list.map((a) => (
            <div key={a.id} className="bg-slate-50 p-2 rounded-lg flex items-center gap-2">
              <span className="text-lg">{a.mime?.startsWith('image') ? '🖼️' : a.mime?.includes('pdf') ? '📄' : '📎'}</span>
              <div className="flex-1 min-w-0">
                <div className="text-[11px] font-medium text-slate-700 truncate">{a.name}</div>
                <div className="text-[10px] text-slate-400 persian-num">{(a.size / 1024).toFixed(0)} کیلوبایت · {a.uploaded_by}</div>
              </div>
              {canEdit && <button onClick={() => del(a.id)} className="text-rose-400 hover:text-rose-600 text-xs">✕</button>}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-xs text-slate-400 text-center py-2">پیوستی ثبت نشده</div>
      )}
    </div>
  )
}

// ---------- ۴) مدیریت PIN دومرحله‌ای ----------
export function PinManager({ user }) {
  const [hasPin, setHasPin] = useState(user?.has_pin || false)
  const [pin, setPin] = useState('')
  const [mode, setMode] = useState(null)  // 'set' | 'remove'
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    if (mode === 'set' && pin.length < 4) { setMsg('PIN باید حداقل ۴ رقم باشد'); return }
    setBusy(true); setMsg('')
    try {
      await finance.setPin(mode === 'set' ? pin : '')
      setHasPin(mode === 'set')
      setPin(''); setMode(null)
      setMsg(mode === 'set' ? '✓ PIN دومرحله‌ای فعال شد' : '✓ PIN غیرفعال شد')
    } catch (e) { setMsg(e.message) } finally { setBusy(false) }
  }

  return (
    <div className="card">
      <h3 className="font-bold text-slate-800 text-sm mb-2 flex items-center gap-1.5"><span>🔐</span>احراز هویت دومرحله‌ای (PIN)</h3>
      <p className="text-xs text-slate-500 leading-6 mb-3">
        با فعال‌سازی PIN، پس از ورود با نام کاربری و رمز، سامانه یک کد چهاررقمی یا بیشتر از شما می‌خواهد. این لایه امنیتی اضافی برای حساب‌های حساس مالی توصیه می‌شود.
      </p>
      <div className={`p-3 rounded-xl text-xs mb-3 ${hasPin ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-50 text-slate-500 border border-slate-200'}`}>
        {hasPin ? '✓ PIN فعال است — ورود دومرحله‌ای لازم است' : 'PIN فعال نیست'}
      </div>
      {!mode ? (
        <button onClick={() => setMode(hasPin ? 'remove' : 'set')} className={`btn !text-xs ${hasPin ? 'btn-secondary' : '!bg-indigo-600 !text-white'}`}>
          {hasPin ? 'غیرفعال‌سازی PIN' : 'فعال‌سازی PIN'}
        </button>
      ) : (
        <div className="space-y-2">
          {mode === 'set' && (
            <input type="password" inputMode="numeric" className="input !text-sm !py-2 tracking-widest text-center persian-num" placeholder="کد PIN (حداقل ۴ رقم)" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} autoFocus />
          )}
          {mode === 'remove' && <p className="text-xs text-slate-500">برای غیرفعال‌سازی PIN تایید کنید.</p>}
          {msg && <div className={`text-xs p-2 rounded-lg ${msg.startsWith('✓') ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{msg}</div>}
          <div className="flex gap-2">
            <button onClick={save} disabled={busy} className="btn !bg-indigo-600 !text-white !text-xs">{busy ? '…' : 'تایید'}</button>
            <button onClick={() => { setMode(null); setPin(''); setMsg('') }} className="btn btn-secondary !text-xs">انصراف</button>
          </div>
        </div>
      )}
    </div>
  )
}
