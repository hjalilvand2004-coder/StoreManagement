import { useState, useEffect } from 'react'
import { useOutletContext } from 'react-router-dom'
import { finance } from '../../api'
import { rial, formatJalali, toFa, badge, label, todayIso } from './financeUtils'
import { ShareHistory, MemberStatementView, ExpenseAttachments, PinManager } from './FinanceExtras'

// ============ اعضا/شرکا ============
export function FinanceMembers() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [selected, setSelected] = useState(null)  // عضو انتخاب‌شده برای کارت حساب
  const [form, setForm] = useState({ code: '', full_name: '', kind: 'person', national_id: '', phone: '', email: '', bank_account: '', note: '' })
  const load = () => { setLoading(true); finance.members().then(setList).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [])
  const submit = async (e) => { e.preventDefault(); try { await finance.createMember(form); setShowForm(false); setForm({ code: '', full_name: '', kind: 'person', national_id: '', phone: '', email: '', bank_account: '', note: '' }); load() } catch (e2) { alert(e2.message) } }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-xl font-bold text-slate-800">👥 اعضا و شرکا</h1><button onClick={() => setShowForm(!showForm)} className="btn btn-primary !bg-indigo-600 !text-xs">+ عضو جدید</button></div>
      {showForm && (
        <form onSubmit={submit} className="card grid grid-cols-2 md:grid-cols-3 gap-3">
          <input className="input !text-sm" placeholder="کد عضو (مثلا M-1005)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required />
          <input className="input !text-sm" placeholder="نام و نام خانوادگی" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
          <select className="input !text-sm" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}><option value="person">حقیقی</option><option value="legal">حقوقی</option></select>
          <input className="input !text-sm" placeholder="کد ملی" value={form.national_id} onChange={(e) => setForm({ ...form, national_id: e.target.value })} />
          <input className="input !text-sm" placeholder="تلفن" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <input className="input !text-sm" placeholder="ایمیل" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className="input !text-sm col-span-2 md:col-span-3" placeholder="حساب بانکی" value={form.bank_account} onChange={(e) => setForm({ ...form, bank_account: e.target.value })} />
          <button type="submit" className="btn btn-primary !bg-indigo-600 col-span-2 md:col-span-3">ثبت عضو</button>
        </form>
      )}
      {loading ? <div className="p-8 text-center text-slate-400">…</div> : (
        <div className="card !p-0 overflow-hidden"><div className="overflow-x-auto">
          <table className="w-full text-sm"><thead className="bg-slate-50"><tr>
            <th className="px-3 py-2 text-right">کد</th><th className="px-3 py-2 text-right">نام</th><th className="px-3 py-2 text-right">نوع</th>
            <th className="px-3 py-2 text-right">تلفن</th><th className="px-3 py-2 text-right">حساب بانکی</th><th className="px-3 py-2 text-right">سهم فعلی</th><th className="px-3 py-2 text-right">وضعیت</th><th></th>
          </tr></thead><tbody>
            {list.map((m) => (
              <tr key={m.id} className="border-t border-slate-100 hover:bg-slate-50">
                <td className="px-3 py-2 font-bold persian-num">{m.code}</td>
                <td className="px-3 py-2">{m.full_name}</td>
                <td className="px-3 py-2"><span className="badge badge-blue">{label(m.kind)}</span></td>
                <td className="px-3 py-2 persian-num text-xs">{m.phone || '—'}</td>
                <td className="px-3 py-2 text-xs text-slate-500">{m.bank_account || '—'}</td>
                <td className="px-3 py-2 persian-num font-bold text-indigo-600 text-xs">{m.share_now_bp ? (m.share_now_bp / 100).toFixed(2) + '٪' : '—'}</td>
                <td className="px-3 py-2">{m.is_active ? <span className="badge badge-green">فعال</span> : <span className="badge badge-gray">غیرفعال</span>}</td>
                <td className="px-3 py-2"><button onClick={() => setSelected(m)} className="text-xs text-indigo-600 hover:underline whitespace-nowrap">کارت حساب ←</button></td>
              </tr>
            ))}
          </tbody></table>
        </div></div>
      )}
      {selected && <MemberCardModal member={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}

// کارت حساب کامل عضو: پروفایل + سهام + صورت‌حساب + خط زمانی
function MemberCardModal({ member, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-start md:items-center justify-center p-2 md:p-4 overflow-y-auto" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl my-4" onClick={(e) => e.stopPropagation()}>
        <div className="bg-gradient-to-l from-indigo-600 to-purple-600 text-white px-5 py-4 rounded-t-2xl flex items-center justify-between sticky top-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center text-xl">👤</div>
            <div>
              <div className="font-bold">{member.full_name}</div>
              <div className="text-xs text-indigo-100 persian-num">کد: {member.code} · {label(member.kind)} · {member.is_active ? 'فعال' : 'غیرفعال'}</div>
            </div>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white text-2xl leading-none">✕</button>
        </div>
        <div className="p-4 space-y-4">
          {/* اطلاعات تماس */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
            {member.national_id && <InfoBox l="کد ملی" v={member.national_id} />}
            {member.phone && <InfoBox l="تلفن" v={member.phone} />}
            {member.email && <InfoBox l="ایمیل" v={member.email} />}
            {member.bank_account && <InfoBox l="حساب بانکی" v={member.bank_account} />}
          </div>
          <ShareHistory memberId={member.id} canEdit />
          <MemberStatementView memberId={member.id} />
        </div>
      </div>
    </div>
  )
}

function InfoBox({ l, v }) {
  return <div className="bg-slate-50 p-2 rounded-lg"><div className="text-[10px] text-slate-400">{l}</div><div className="text-xs font-medium text-slate-700 persian-num">{v}</div></div>
}

// ============ کدینگ حساب‌ها ============
export function FinanceAccounts() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ code: '', name: '', level: 'moin', parent_code: '', acc_type: 'asset', nature: 'debit' })
  const load = () => { setLoading(true); finance.accounts().then(setList).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [])
  const submit = async (e) => { e.preventDefault(); try { await finance.createAccount(form); setShowForm(false); setForm({ code: '', name: '', level: 'moin', parent_code: '', acc_type: 'asset', nature: 'debit' }); load() } catch (e2) { alert(e2.message) } }
  const typeLabel = { asset: 'دارایی', liability: 'بدهی', equity: 'حقوق مالکانه', income: 'درآمد', expense: 'هزینه' }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-xl font-bold text-slate-800">🔢 کدینگ حساب‌ها</h1><button onClick={() => setShowForm(!showForm)} className="btn btn-primary !bg-indigo-600 !text-xs">+ حساب جدید</button></div>
      {showForm && (
        <form onSubmit={submit} className="card grid grid-cols-2 md:grid-cols-3 gap-3">
          <input className="input !text-sm" placeholder="کد (مثلا 11022)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required />
          <input className="input !text-sm" placeholder="نام حساب" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <select className="input !text-sm" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}><option value="group">گروه</option><option value="col">کل</option><option value="moin">معین</option></select>
          <input className="input !text-sm" placeholder="کد والد (اختیاری)" value={form.parent_code} onChange={(e) => setForm({ ...form, parent_code: e.target.value })} />
          <select className="input !text-sm" value={form.acc_type} onChange={(e) => setForm({ ...form, acc_type: e.target.value })}>{Object.entries(typeLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <select className="input !text-sm" value={form.nature} onChange={(e) => setForm({ ...form, nature: e.target.value })}><option value="debit">بدهکار</option><option value="credit">بستانکار</option></select>
          <button type="submit" className="btn btn-primary !bg-indigo-600 col-span-2 md:col-span-3">ثبت حساب</button>
        </form>
      )}
      {loading ? <div className="p-8 text-center text-slate-400">…</div> : (
        <div className="card !p-0 overflow-hidden"><div className="overflow-x-auto">
          <table className="w-full text-sm"><thead className="bg-slate-50"><tr>
            <th className="px-3 py-2 text-right">کد</th><th className="px-3 py-2 text-right">نام</th><th className="px-3 py-2 text-right">سطح</th>
            <th className="px-3 py-2 text-right">نوع</th><th className="px-3 py-2 text-right">ماهیت</th><th className="px-3 py-2 text-right">والد</th>
          </tr></thead><tbody>
            {list.map((a) => (
              <tr key={a.id} className="border-t border-slate-100 hover:bg-slate-50">
                <td className="px-3 py-2 font-bold persian-num">{a.code}</td>
                <td className={`px-3 py-2 ${a.level === 'group' ? 'font-bold' : a.level === 'col' ? 'font-medium pr-4' : 'pr-8 text-slate-600'}`}>{a.name}</td>
                <td className="px-3 py-2 text-xs">{a.level === 'group' ? 'گروه' : a.level === 'col' ? 'کل' : 'معین'}</td>
                <td className="px-3 py-2 text-xs"><span className="badge badge-blue">{typeLabel[a.acc_type]}</span></td>
                <td className="px-3 py-2 text-xs">{a.nature === 'debit' ? 'بدهکار' : 'بستانکار'}</td>
                <td className="px-3 py-2 text-xs text-slate-400 persian-num">{a.parent_code || '—'}</td>
              </tr>
            ))}
          </tbody></table>
        </div></div>
      )}
    </div>
  )
}

// ============ بانک‌ها/صندوق ============
export function FinanceBanks() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', bank_name: '', account_no: '', kind: 'bank' })
  const load = () => { setLoading(true); finance.banks().then(setList).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [])
  const submit = async (e) => { e.preventDefault(); try { await finance.createBank(form); setShowForm(false); setForm({ name: '', bank_name: '', account_no: '', kind: 'bank' }); load() } catch (e2) { alert(e2.message) } }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-xl font-bold text-slate-800">🏛️ بانک‌ها و صندوق‌ها</h1><button onClick={() => setShowForm(!showForm)} className="btn btn-primary !bg-indigo-600 !text-xs">+ حساب جدید</button></div>
      {showForm && (
        <form onSubmit={submit} className="card grid grid-cols-2 md:grid-cols-4 gap-3">
          <input className="input !text-sm" placeholder="نام حساب" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="input !text-sm" placeholder="نام بانک" value={form.bank_name} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} />
          <input className="input !text-sm" placeholder="شماره حساب" value={form.account_no} onChange={(e) => setForm({ ...form, account_no: e.target.value })} />
          <select className="input !text-sm" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}><option value="bank">بانک</option><option value="cash">صندوق</option></select>
          <button type="submit" className="btn btn-primary !bg-indigo-600 col-span-2 md:col-span-4">ثبت</button>
        </form>
      )}
      {loading ? <div className="p-8 text-center text-slate-400">…</div> : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {list.map((b) => (
            <div key={b.id} className="card !p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl">{b.kind === 'cash' ? '💵' : '🏦'}</span>
                <span className={`badge ${b.kind === 'cash' ? 'badge-amber' : 'badge-blue'}`}>{b.kind === 'cash' ? 'صندوق' : 'بانک'}</span>
              </div>
              <div className="font-bold text-slate-800">{b.name}</div>
              <div className="text-xs text-slate-500 persian-num mt-1">{b.bank_name} {b.account_no && `— ${b.account_no}`}</div>
              <div className="text-sm font-bold text-indigo-600 persian-num mt-2">مانده: {b.balance ? rial(b.balance) : '—'}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ============ هزینه‌ها ============
export function FinanceExpenses() {
  const [list, setList] = useState([])
  const [accounts, setAccounts] = useState([])
  const [banks, setBanks] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ exp_date: todayIso(), title: '', description: '', invoice_no: '', base_amount: '', tax_amount: '', party_name: '', category_code: '51091', paid_via: 'bank', bank_id: '', asset_kind: 'expense' })
  const [dupWarn, setDupWarn] = useState(null)   // {count, items:[...]}
  const load = () => { setLoading(true); finance.expenses({ page_size: 100 }).then(setList).finally(() => setLoading(false)) }
  useEffect(() => { finance.accounts().then(setAccounts).catch(() => {}); finance.banks().then(setBanks).catch(() => {}); load() }, [])
  const expenseAccounts = accounts.filter((a) => a.acc_type === 'expense' || a.acc_type === 'asset')

  // کنترل فاکتور تکراری — هرگاه شماره فاکتور یا طرف حساب یا مبلغ تغییر کرد
  const checkDup = async (f) => {
    const total = (Number(f.base_amount) || 0) + (Number(f.tax_amount) || 0)
    if (!f.invoice_no && !f.party_name && !total) { setDupWarn(null); return }
    try {
      const r = await finance.dupcheck(f.invoice_no || '', f.party_name || '', total)
      const items = (r && (r.duplicates || r.items)) || []
      if (items.length > 0) setDupWarn({ items })
      else setDupWarn(null)
    } catch (e) { setDupWarn(null) }
  }
  const update = (patch) => { const nf = { ...form, ...patch }; setForm(nf); checkDup(nf) }

  const submit = async (e) => {
    e.preventDefault()
    try {
      const base = Number(form.base_amount) || 0
      const tax = Number(form.tax_amount) || 0
      await finance.createExpense({
        ...form, base_amount: base, tax_amount: tax, total_amount: base + tax,
        bank_id: form.bank_id ? Number(form.bank_id) : null,
      })
      setShowForm(false); load(); setDupWarn(null)
    } catch (e2) { alert(e2.message) }
  }
  const approve = async (id) => { try { await finance.approveExpense(id); load() } catch (e) { alert(e.message) } }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-xl font-bold text-slate-800">💸 هزینه‌ها</h1><button onClick={() => setShowForm(!showForm)} className="btn btn-primary !bg-indigo-600 !text-xs">+ ثبت هزینه</button></div>
      {showForm && (
        <form onSubmit={submit} className="card grid grid-cols-2 md:grid-cols-3 gap-3">
          <input type="date" className="input !text-sm" value={form.exp_date} onChange={(e) => update({ exp_date: e.target.value })} required />
          <input className="input !text-sm" placeholder="عنوان هزینه" value={form.title} onChange={(e) => update({ title: e.target.value })} required />
          <input className="input !text-sm" placeholder="شماره فاکتور (اختیاری)" value={form.invoice_no} onChange={(e) => update({ invoice_no: e.target.value })} />
          <input className="input !text-sm" placeholder="طرف حساب" value={form.party_name} onChange={(e) => update({ party_name: e.target.value })} />
          <input className="input !text-sm persian-num" type="number" placeholder="مبلغ پایه (ریال)" value={form.base_amount} onChange={(e) => update({ base_amount: e.target.value })} required />
          <input className="input !text-sm persian-num" type="number" placeholder="مالیات (ریال)" value={form.tax_amount} onChange={(e) => update({ tax_amount: e.target.value })} />
          <select className="input !text-sm" value={form.category_code} onChange={(e) => update({ category_code: e.target.value })}>
            {expenseAccounts.map((a) => <option key={a.code} value={a.code}>{a.code} — {a.name}</option>)}
          </select>
          <select className="input !text-sm" value={form.asset_kind} onChange={(e) => update({ asset_kind: e.target.value })}>
            <option value="expense">هزینه</option><option value="asset">دارایی</option><option value="deposit">سپرده</option>
          </select>
          <select className="input !text-sm" value={form.paid_via} onChange={(e) => update({ paid_via: e.target.value })}>
            <option value="bank">بانک</option><option value="cash">صندوق</option><option value="none">پرداخت‌نشده</option>
          </select>
          <select className="input !text-sm" value={form.bank_id} onChange={(e) => update({ bank_id: e.target.value })}>
            <option value="">حساب پرداخت…</option>
            {banks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <input className="input !text-sm col-span-2 md:col-span-3" placeholder="توضیحات" value={form.description} onChange={(e) => update({ description: e.target.value })} />
          {/* هشدار فاکتور تکراری */}
          {dupWarn && dupWarn.items && dupWarn.items.length > 0 && (
            <div className="col-span-2 md:col-span-3 bg-amber-50 border border-amber-300 rounded-xl p-3 text-xs text-amber-800">
              <div className="font-bold mb-1">⚠️ مورد مشکوک به تکراری یافت شد ({dupWarn.items.length} مورد)</div>
              {dupWarn.items.slice(0, 3).map((it, i) => (
                <div key={i} className="leading-5">
                  • سند {it.no} — {it.title} ({it.party_name || 'بی‌نام'}) مبلغ {rial(it.total_amount)} ریال در {it.date}
                </div>
              ))}
              <div className="mt-1 opacity-75">لطفاً پیش از ثبت، از اصالت این فاکتور مطمئن شوید.</div>
            </div>
          )}
          <div className="col-span-2 md:col-span-3 text-sm text-slate-600">جمع کل: <span className="font-bold text-indigo-600 persian-num">{rial((Number(form.base_amount) || 0) + (Number(form.tax_amount) || 0))} ریال</span></div>
          <button type="submit" className="btn btn-primary !bg-indigo-600 col-span-2 md:col-span-3">ثبت هزینه (پیش‌نویس)</button>
        </form>
      )}
      {loading ? <div className="p-8 text-center text-slate-400">…</div> : (
        <div className="space-y-2">
          {list.map((e) => (
            <ExpenseRow key={e.id} e={e} onApprove={approve} />
          ))}
        </div>
      )}
    </div>
  )
}

// ردیف هزینه با امکان باز شدن برای پیوست‌ها
function ExpenseRow({ e, onApprove }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="card !p-0 overflow-hidden">
      <div className="flex items-center gap-3 p-3 hover:bg-slate-50 cursor-pointer" onClick={() => setOpen(!open)}>
        <span className="text-slate-400 text-xs">{open ? '▼' : '◀'}</span>
        <span className="font-bold text-xs persian-num w-20 flex-shrink-0">{e.no}</span>
        <span className="persian-num text-xs text-slate-500 w-24 flex-shrink-0">{formatJalali(e.exp_date)}</span>
        <span className="text-xs flex-1 min-w-0 truncate">{e.title}</span>
        <span className="text-xs text-slate-500 hidden md:block w-32 truncate">{e.party_name || '—'}</span>
        <span className="persian-num font-bold text-xs w-24 text-left flex-shrink-0">{rial(e.total_amount)}</span>
        <span className={`badge ${badge(e.appr_status)} flex-shrink-0`}>{label(e.appr_status)}</span>
        {e.appr_status === 'pending' && (
          <button onClick={(ev) => { ev.stopPropagation(); onApprove(e.id) }} className="text-xs text-emerald-600 hover:underline flex-shrink-0">تأیید</button>
        )}
        {e.attachments_count > 0 && <span className="text-xs text-indigo-500 flex-shrink-0">📎 {toFa(e.attachments_count)}</span>}
      </div>
      {open && (
        <div className="p-3 bg-slate-50 border-t border-slate-100">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs mb-3">
            <div className="bg-white p-2 rounded"><div className="text-[10px] text-slate-400">مبلغ پایه</div><div className="persian-num font-bold">{rial(e.base_amount)}</div></div>
            <div className="bg-white p-2 rounded"><div className="text-[10px] text-slate-400">مالیات</div><div className="persian-num font-bold">{rial(e.tax_amount)}</div></div>
            <div className="bg-white p-2 rounded"><div className="text-[10px] text-slate-400">طرف حساب</div><div>{e.party_name || '—'}</div></div>
            <div className="bg-white p-2 rounded"><div className="text-[10px] text-slate-400">شماره فاکتور</div><div className="persian-num">{e.invoice_no || '—'}</div></div>
          </div>
          {e.description && <div className="text-xs text-slate-600 bg-white p-2 rounded mb-3">{e.description}</div>}
          <ExpenseAttachments expenseId={e.id} canEdit={e.appr_status !== 'rejected'} />
        </div>
      )}
    </div>
  )
}

// ============ تأمین مالی ============
export function FinanceFunding() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const load = () => { setLoading(true); finance.fundings({ page_size: 100 }).then(setList).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [])
  const approve = async (id) => { try { await finance.approveFunding(id); load() } catch (e) { alert(e.message) } }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-800">💰 درخواست‌های تأمین مالی</h1>
      {loading ? <div className="p-8 text-center text-slate-400">…</div> : list.length === 0 ? <div className="card text-center py-8 text-slate-400">درخواستی ثبت نشده</div> : (
        <div className="space-y-3">
          {list.map((f) => (
            <div key={f.id} className="card !p-4">
              <div className="flex items-center justify-between mb-2">
                <div><span className="font-bold text-indigo-600 persian-num">{f.no}</span> <span className="text-slate-800">{f.title}</span></div>
                <span className={`badge ${badge(f.status)}`}>{label(f.status)}</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs text-slate-600 mb-2">
                <div>مبلغ: <span className="font-bold persian-num">{rial(f.amount)}</span></div>
                <div>روش: {f.split_method === 'share' ? 'درصد سهام' : f.split_method === 'equal' ? 'مساوی' : f.split_method === 'fixed' ? 'مبلغ ثابت' : 'سفارشی'}</div>
                <div>نوع: <span className={`badge ${badge(f.ftype)}`}>{label(f.ftype)}</span></div>
                <div>سررسید: <span className="persian-num">{f.due_date ? formatJalali(f.due_date) : '—'}</span></div>
              </div>
              {f.commitments && f.commitments.length > 0 && (
                <div className="bg-slate-50 p-2 rounded-lg">
                  <div className="text-xs font-bold text-slate-600 mb-1">تعهد اعضا ({f.commitments.length}):</div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-1">
                    {f.commitments.map((c) => (
                      <div key={c.id} className="text-xs flex justify-between bg-white p-1.5 rounded">
                        <span>{c.member_name}</span>
                        <span className="persian-num">{rial(c.paid)}/{rial(c.amount)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 text-xs text-slate-500">پیشرفت: <span className="font-bold persian-num">{f.progress || 0}%</span></div>
                </div>
              )}
              {f.status === 'pending' && <button onClick={() => approve(f.id)} className="btn btn-primary !bg-indigo-600 !text-xs mt-2">تأیید و ایجاد تعهد</button>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ============ پرداخت‌ها ============
export function FinancePayments() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [members, setMembers] = useState([])
  const [banks, setBanks] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ pay_date: todayIso(), member_id: '', amount: '', method: 'transfer', bank_id: '', tracking_no: '', note: '' })
  const load = () => { setLoading(true); finance.payments({ page_size: 100 }).then(setList).finally(() => setLoading(false)) }
  useEffect(() => { finance.members().then(setMembers).catch(() => {}); finance.banks().then(setBanks).catch(() => {}); load() }, [])
  const submit = async (e) => { e.preventDefault(); try { await finance.createPayment({ ...form, member_id: Number(form.member_id), amount: Number(form.amount), bank_id: form.bank_id ? Number(form.bank_id) : null }); setShowForm(false); load() } catch (e2) { alert(e2.message) } }
  const approve = async (id) => { try { await finance.approvePayment(id); load() } catch (e) { alert(e.message) } }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-xl font-bold text-slate-800">🔄 پرداخت‌های اعضا</h1><button onClick={() => setShowForm(!showForm)} className="btn btn-primary !bg-indigo-600 !text-xs">+ ثبت پرداخت</button></div>
      {showForm && (
        <form onSubmit={submit} className="card grid grid-cols-2 md:grid-cols-3 gap-3">
          <input type="date" className="input !text-sm" value={form.pay_date} onChange={(e) => setForm({ ...form, pay_date: e.target.value })} required />
          <select className="input !text-sm" value={form.member_id} onChange={(e) => setForm({ ...form, member_id: e.target.value })} required><option value="">عضو…</option>{members.map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}</select>
          <input className="input !text-sm persian-num" type="number" placeholder="مبلغ (ریال)" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
          <select className="input !text-sm" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}><option value="transfer">انتقال بانکی</option><option value="cash">نقدی</option><option value="cheque">چک</option></select>
          <select className="input !text-sm" value={form.bank_id} onChange={(e) => setForm({ ...form, bank_id: e.target.value })}><option value="">حساب مقصد…</option>{banks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
          <input className="input !text-sm" placeholder="شماره پیگیری" value={form.tracking_no} onChange={(e) => setForm({ ...form, tracking_no: e.target.value })} />
          <input className="input !text-sm col-span-2 md:col-span-3" placeholder="توضیح" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          <button type="submit" className="btn btn-primary !bg-indigo-600 col-span-2 md:col-span-3">ثبت (اعلام پرداخت)</button>
        </form>
      )}
      {loading ? <div className="p-8 text-center text-slate-400">…</div> : (
        <div className="card !p-0 overflow-hidden"><div className="overflow-x-auto">
          <table className="w-full text-sm"><thead className="bg-slate-50"><tr>
            <th className="px-3 py-2 text-right">شماره</th><th className="px-3 py-2 text-right">تاریخ</th><th className="px-3 py-2 text-right">عضو</th>
            <th className="px-3 py-2 text-right">مبلغ</th><th className="px-3 py-2 text-right">روش</th><th className="px-3 py-2 text-right">وضعیت</th><th className="px-3 py-2 text-right">عملیات</th>
          </tr></thead><tbody>
            {list.map((p) => (
              <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50">
                <td className="px-3 py-2 font-bold text-xs persian-num">{p.no}</td>
                <td className="px-3 py-2 persian-num text-xs">{formatJalali(p.pay_date)}</td>
                <td className="px-3 py-2 text-xs">{p.member_name}</td>
                <td className="px-3 py-2 persian-num font-bold text-xs">{rial(p.amount)}</td>
                <td className="px-3 py-2 text-xs">{label(p.method)}</td>
                <td className="px-3 py-2"><span className={`badge ${badge(p.status)}`}>{label(p.status)}</span></td>
                <td className="px-3 py-2">{p.status === 'declared' && <button onClick={() => approve(p.id)} className="text-xs text-emerald-600 hover:underline">تأیید وصول</button>}</td>
              </tr>
            ))}
          </tbody></table>
        </div></div>
      )}
    </div>
  )
}

// ============ کیف پول ============
export function FinanceWallet() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const load = () => { setLoading(true); finance.walletTx({ page_size: 100 }).then(setList).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [])
  const approve = async (id) => { try { await finance.approveWallet(id); load() } catch (e) { alert(e.message) } }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-800">👛 تراکنش‌های کیف پول اعضا</h1>
      {loading ? <div className="p-8 text-center text-slate-400">…</div> : (
        <div className="card !p-0 overflow-hidden"><div className="overflow-x-auto">
          <table className="w-full text-sm"><thead className="bg-slate-50"><tr>
            <th className="px-3 py-2 text-right">شماره</th><th className="px-3 py-2 text-right">تاریخ</th><th className="px-3 py-2 text-right">عضو</th>
            <th className="px-3 py-2 text-right">نوع</th><th className="px-3 py-2 text-right">مبلغ</th><th className="px-3 py-2 text-right">روش</th><th className="px-3 py-2 text-right">وضعیت</th><th className="px-3 py-2 text-right">عملیات</th>
          </tr></thead><tbody>
            {list.map((w) => (
              <tr key={w.id} className="border-t border-slate-100 hover:bg-slate-50">
                <td className="px-3 py-2 font-bold text-xs persian-num">{w.no}</td>
                <td className="px-3 py-2 persian-num text-xs">{formatJalali(w.wdate)}</td>
                <td className="px-3 py-2 text-xs">{w.member_name}</td>
                <td className="px-3 py-2"><span className={`badge ${badge(w.type)}`}>{label(w.type)}</span></td>
                <td className="px-3 py-2 persian-num font-bold text-xs">{rial(w.amount)}</td>
                <td className="px-3 py-2 text-xs">{label(w.method)}</td>
                <td className="px-3 py-2"><span className={`badge ${badge(w.status)}`}>{label(w.status)}</span></td>
                <td className="px-3 py-2">{w.status === 'pending' && <button onClick={() => approve(w.id)} className="text-xs text-emerald-600 hover:underline">تأیید</button>}</td>
              </tr>
            ))}
          </tbody></table>
        </div></div>
      )}
    </div>
  )
}

// ============ خدمات اعضا ============
export function FinanceServices() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [members, setMembers] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ sdate: todayIso(), member_id: '', stype: 'tech', title: '', description: '', qty: '', unit: 'ساعت', unit_price: '', calc_note: '' })
  const load = () => { setLoading(true); finance.services({ page_size: 100 }).then(setList).finally(() => setLoading(false)) }
  useEffect(() => { finance.members().then(setMembers).catch(() => {}); load() }, [])
  const submit = async (e) => {
    e.preventDefault()
    const qty = Number(form.qty) || 0, up = Number(form.unit_price) || 0
    try { await finance.createService({ ...form, member_id: Number(form.member_id), qty, unit_price: up, amount: qty * up }); setShowForm(false); load() } catch (e2) { alert(e2.message) }
  }
  const approve = async (id) => { try { await finance.approveService(id); load() } catch (e) { alert(e.message) } }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-xl font-bold text-slate-800">🛠️ خدمات اعضا و جبران خدمات</h1><button onClick={() => setShowForm(!showForm)} className="btn btn-primary !bg-indigo-600 !text-xs">+ ثبت خدمت</button></div>
      {showForm && (
        <form onSubmit={submit} className="card grid grid-cols-2 md:grid-cols-3 gap-3">
          <input type="date" className="input !text-sm" value={form.sdate} onChange={(e) => setForm({ ...form, sdate: e.target.value })} required />
          <select className="input !text-sm" value={form.member_id} onChange={(e) => setForm({ ...form, member_id: e.target.value })} required><option value="">عضو…</option>{members.map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}</select>
          <select className="input !text-sm" value={form.stype} onChange={(e) => setForm({ ...form, stype: e.target.value })}><option value="tech">فنی</option><option value="legal">حقوقی</option><option value="accounting">حسابداری</option><option value="design">طراحی</option><option value="consult">مشاوره</option><option value="other">سایر</option></select>
          <input className="input !text-sm col-span-2 md:col-span-3" placeholder="عنوان خدمت" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <input className="input !text-sm persian-num" type="number" placeholder="تعداد" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} required />
          <input className="input !text-sm" placeholder="واحد" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
          <input className="input !text-sm persian-num" type="number" placeholder="نرخ واحد (ریال)" value={form.unit_price} onChange={(e) => setForm({ ...form, unit_price: e.target.value })} required />
          <div className="col-span-2 md:col-span-3 text-sm text-slate-600">مبلغ کل: <span className="font-bold text-indigo-600 persian-num">{rial((Number(form.qty) || 0) * (Number(form.unit_price) || 0))} ریال</span></div>
          <button type="submit" className="btn btn-primary !bg-indigo-600 col-span-2 md:col-span-3">ثبت خدمت</button>
        </form>
      )}
      {loading ? <div className="p-8 text-center text-slate-400">…</div> : (
        <div className="card !p-0 overflow-hidden"><div className="overflow-x-auto">
          <table className="w-full text-sm"><thead className="bg-slate-50"><tr>
            <th className="px-3 py-2 text-right">شماره</th><th className="px-3 py-2 text-right">تاریخ</th><th className="px-3 py-2 text-right">عضو</th>
            <th className="px-3 py-2 text-right">عنوان</th><th className="px-3 py-2 text-right">مبلغ</th><th className="px-3 py-2 text-right">وضعیت</th><th className="px-3 py-2 text-right">عملیات</th>
          </tr></thead><tbody>
            {list.map((s) => (
              <tr key={s.id} className="border-t border-slate-100 hover:bg-slate-50">
                <td className="px-3 py-2 font-bold text-xs persian-num">{s.no}</td>
                <td className="px-3 py-2 persian-num text-xs">{formatJalali(s.sdate)}</td>
                <td className="px-3 py-2 text-xs">{s.member_name}</td>
                <td className="px-3 py-2 text-xs">{s.title}</td>
                <td className="px-3 py-2 persian-num font-bold text-xs">{rial(s.amount)}</td>
                <td className="px-3 py-2"><span className={`badge ${badge(s.status)}`}>{label(s.status)}</span></td>
                <td className="px-3 py-2">{s.status === 'pending' && <button onClick={() => approve(s.id)} className="text-xs text-emerald-600 hover:underline">تأیید و جبران</button>}</td>
              </tr>
            ))}
          </tbody></table>
        </div></div>
      )}
    </div>
  )
}

// ============ تنظیمات مالی ============
export function FinanceSettings() {
  const { user } = useOutletContext()
  const [s, setS] = useState(null)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [periodMsg, setPeriodMsg] = useState('')
  const [backupMsg, setBackupMsg] = useState('')
  const [periodReason, setPeriodReason] = useState('')
  useEffect(() => { finance.settings().then(setS).catch(() => {}) }, [])
  const save = async (e) => {
    e.preventDefault(); setSaving(true); setMsg('')
    try { await finance.updateSettings(s); setMsg('✓ تنظیمات ذخیره شد') } catch (e2) { setMsg(e2.message) }
    finally { setSaving(false) }
  }
  const togglePeriod = async (close) => {
    setPeriodMsg('')
    try {
      const r = await finance.setPeriod(close, periodReason)
      setS({ ...s, period_closed: r.period_closed })
      setPeriodMsg(close ? '✓ دوره مالی بسته شد — ثبت‌های جدید در این دوره مسدود است' : '✓ دوره مالی باز شد')
      setPeriodReason('')
    } catch (e) { setPeriodMsg(e.message) }
  }
  const doBackup = async () => {
    setBackupMsg('در حال تهیه پشتیبان…')
    try {
      const data = await finance.backup()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `maliyar-backup-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      setBackupMsg('✓ فایل پشتیبان دانلود شد')
    } catch (e) { setBackupMsg(e.message) }
  }
  if (!s) return <div className="p-8 text-center text-slate-400">…</div>
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-800">⚙️ تنظیمات مالی</h1>
      <form onSubmit={save} className="card space-y-4">
        <h3 className="font-bold text-slate-800 text-sm border-b border-slate-100 pb-2">پروفایل شرکت</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <Field label="نام شرکت" v={s.company_name} on={(v) => setS({ ...s, company_name: v })} />
          <Field label="کد اقتصادی" v={s.company_economic_code} on={(v) => setS({ ...s, company_economic_code: v })} />
          <Field label="شماره ثبت" v={s.company_reg_no} on={(v) => setS({ ...s, company_reg_no: v })} />
          <Field label="کد ملی شرکت" v={s.company_national_id} on={(v) => setS({ ...s, company_national_id: v })} />
          <Field label="تلفن" v={s.company_phone} on={(v) => setS({ ...s, company_phone: v })} />
          <Field label="ایمیل" v={s.company_email} on={(v) => setS({ ...s, company_email: v })} />
          <Field label="وب‌سایت" v={s.company_website} on={(v) => setS({ ...s, company_website: v })} />
          <Field label="برچسب سال مالی" v={s.fiscal_label} on={(v) => setS({ ...s, fiscal_label: v })} />
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">واحد نمایش</label>
            <select className="input !text-sm" value={s.currency_display} onChange={(e) => setS({ ...s, currency_display: e.target.value })}><option value="toman">تومان</option><option value="rial">ریال</option></select>
          </div>
          <Field label="شروع سال مالی" type="date" v={s.fiscal_start} on={(v) => setS({ ...s, fiscal_start: v })} />
          <Field label="پایان سال مالی" type="date" v={s.fiscal_end} on={(v) => setS({ ...s, fiscal_end: v })} />
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">تهاتر خودکار</label>
            <select className="input !text-sm" value={s.auto_offset ? '1' : '0'} onChange={(e) => setS({ ...s, auto_offset: e.target.value === '1' })}><option value="1">فعال</option><option value="0">غیرفعال</option></select>
          </div>
        </div>
        <Field label="نشانی" v={s.company_address} on={(v) => setS({ ...s, company_address: v })} full />
        <Field label="موضوع فعالیت" v={s.company_activity} on={(v) => setS({ ...s, company_activity: v })} full />
        {msg && <div className={`text-sm p-2 rounded-lg ${msg.startsWith('✓') ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{msg}</div>}
        <button type="submit" disabled={saving} className="btn btn-primary !bg-indigo-600">{saving ? 'در حال ذخیره…' : 'ذخیره تنظیمات'}</button>
      </form>

      {/* مدیریت دوره مالی */}
      <div className="card space-y-3">
        <h3 className="font-bold text-slate-800 text-sm border-b border-slate-100 pb-2">🔒 مدیریت دوره مالی</h3>
        <div className={`p-3 rounded-xl text-sm ${s.period_closed ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
          {s.period_closed
            ? '⛔ دوره مالی بسته است — ثبت رخدادهای جدید با تاریخ در این دوره توسط نگهبان سامانه مسدود می‌شود.'
            : '✓ دوره مالی باز است — ثبت رخدادها مجاز است.'}
        </div>
        <p className="text-xs text-slate-500 leading-6">
          بستن دوره مالی برای جلوگیری از تغییر اسناد و گزارش‌های دوره‌های گذشته استفاده می‌شود (مانند بستن سال مالی پس از تسویه پایان دوره). فقط مدیر مالی و مدیر سامانه می‌توانند دوره را ببندند یا باز کنند.
        </p>
        <Field label="دلیل (اختیاری)" v={periodReason} on={setPeriodReason} full />
        {periodMsg && <div className={`text-sm p-2 rounded-lg ${periodMsg.startsWith('✓') ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{periodMsg}</div>}
        <div className="flex gap-2">
          {s.period_closed ? (
            <button onClick={() => togglePeriod(false)} className="btn btn-secondary !text-sm">🔓 باز کردن دوره</button>
          ) : (
            <button onClick={() => togglePeriod(true)} className="btn !bg-rose-600 !text-white !text-sm">🔒 بستن دوره</button>
          )}
        </div>
      </div>

      {/* پشتیبان‌گیری */}
      <div className="card space-y-3">
        <h3 className="font-bold text-slate-800 text-sm border-b border-slate-100 pb-2">💾 پشتیبان‌گیری از داده‌ها</h3>
        <p className="text-xs text-slate-500 leading-6">
          خروجی کامل JSON از همه جدول‌های سامانه (تنظیمات، کاربران، اعضا، اسناد، هزینه‌ها، تأمین مالی، کیف پول و ردپای حسابرسی) برای پشتیبان‌گیری یا انتقال به سرور دیگر. توصیه می‌شود پیش از بستن دوره مالی، یک نسخه پشتیبان تهیه کنید.
        </p>
        {backupMsg && <div className={`text-sm p-2 rounded-lg ${backupMsg.startsWith('✓') ? 'bg-emerald-50 text-emerald-700' : backupMsg.startsWith('در') ? 'bg-blue-50 text-blue-700' : 'bg-rose-50 text-rose-700'}`}>{backupMsg}</div>}
        <button onClick={doBackup} className="btn btn-secondary !text-sm">⬇ دانلود فایل پشتیبان (JSON)</button>
      </div>

      {/* امنیت: PIN دومرحله‌ای */}
      {user && <PinManager user={user} />}
    </div>
  )
}

function Field({ label, v, on, type = 'text', full }) {
  return (
    <div className={full ? 'col-span-2 md:col-span-3' : ''}>
      <label className="block text-xs font-bold text-slate-600 mb-1">{label}</label>
      <input type={type} className="input !text-sm" value={v || ''} onChange={(e) => on(e.target.value)} />
    </div>
  )
}
