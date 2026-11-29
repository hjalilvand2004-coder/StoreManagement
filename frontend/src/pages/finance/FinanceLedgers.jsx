import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { finance } from '../../api'
import { rial, formatJalali, toFa, todayIso } from './financeUtils'

// ============ دفتر معین مستقل (از پارامتر URL) — مقصد دریل‌داون از تراز/ترازنامه/سودوزیان ============
export function FinanceMoinPage() {
  const { code } = useParams()
  return <FinanceMoinLedger code={code} onBack={null} standalone />
}

// ============ دفتر کل ============
export function FinanceGeneralLedger() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({ date_from: '', date_to: '' })
  const [moinCode, setMoinCode] = useState(null)  // اگر روی حسابی کلیک شد → دفتر معین

  const load = () => { setLoading(true); finance.generalLedger(filter).then(setRows).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [filter])

  if (moinCode) return <FinanceMoinLedger code={moinCode} onBack={() => setMoinCode(null)} />

  const totD = rows.reduce((s, r) => s + r.debit, 0)
  const totC = rows.reduce((s, r) => s + r.credit, 0)
  const typeLabel = { asset: 'دارایی', liability: 'بدهی', equity: 'حقوق مالکانه', income: 'درآمد', expense: 'هزینه' }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-800">📚 دفتر کل</h1>
      <p className="text-sm text-slate-500 -mt-2">گردش و مانده حساب‌ها در سطح کل (۴ رقم). برای مشاهده دفتر معین هر حساب، روی آن کلیک کنید.</p>
      <div className="card !p-3 grid grid-cols-2 gap-2">
        <div><label className="text-xs text-slate-500">از تاریخ</label><input type="date" className="input !text-sm" value={filter.date_from} onChange={(e) => setFilter({ ...filter, date_from: e.target.value })} /></div>
        <div><label className="text-xs text-slate-500">تا تاریخ</label><input type="date" className="input !text-sm" value={filter.date_to} onChange={(e) => setFilter({ ...filter, date_to: e.target.value })} /></div>
      </div>
      {loading ? <div className="p-8 text-center text-slate-400">…</div> : (
        <div className="card !p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                <th className="px-3 py-2.5 text-right">کد کل</th><th className="px-3 py-2.5 text-right">نام حساب</th>
                <th className="px-3 py-2.5 text-right">نوع</th><th className="px-3 py-2.5 text-right">گردش بدهکار</th>
                <th className="px-3 py-2.5 text-right">گردش بستانکار</th><th className="px-3 py-2.5 text-right">مانده بدهکار</th>
                <th className="px-3 py-2.5 text-right">مانده بستانکار</th>
              </tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.code} className="border-t border-slate-100 hover:bg-indigo-50 cursor-pointer" onClick={() => setMoinCode(r.code)}>
                    <td className="px-3 py-2.5 font-bold text-indigo-600 persian-num">{r.code}</td>
                    <td className="px-3 py-2.5">{r.name}</td>
                    <td className="px-3 py-2.5"><span className="badge badge-blue text-[10px]">{typeLabel[r.acc_type] || r.acc_type}</span></td>
                    <td className="px-3 py-2.5 persian-num">{rial(r.debit)}</td>
                    <td className="px-3 py-2.5 persian-num">{rial(r.credit)}</td>
                    <td className="px-3 py-2.5 persian-num font-bold text-emerald-600">{r.balance_debit ? rial(r.balance_debit) : ''}</td>
                    <td className="px-3 py-2.5 persian-num font-bold text-rose-600">{r.balance_credit ? rial(r.balance_credit) : ''}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-indigo-50 font-bold"><tr>
                <td className="px-3 py-2.5" colSpan="3">جمع کل</td>
                <td className="px-3 py-2.5 persian-num">{rial(totD)}</td>
                <td className="px-3 py-2.5 persian-num">{rial(totC)}</td>
                <td className="px-3 py-2.5" colSpan="2"></td>
              </tr></tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

// ============ دفتر معین ============
export function FinanceMoinLedger({ code, onBack, standalone }) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({ date_from: '', date_to: '' })
  const [selVoucher, setSelVoucher] = useState(null)

  const load = () => { setLoading(true); finance.moinLedger(code, filter).then(setRows).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [code, filter])

  const lastBal = rows.length ? rows[rows.length - 1].balance : 0

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        {standalone ? (
          <Link to="/admin/finance/ledgers" className="btn btn-secondary !text-sm">→ بازگشت به دفتر کل</Link>
        ) : (
          <button onClick={onBack} className="btn btn-secondary !text-sm">→ بازگشت به دفتر کل</button>
        )}
        <h1 className="text-xl font-bold text-slate-800">📖 دفتر معین — حساب <span className="text-indigo-600 persian-num">{code}</span></h1>
      </div>
      <div className="card !p-3 grid grid-cols-2 gap-2">
        <div><label className="text-xs text-slate-500">از تاریخ</label><input type="date" className="input !text-sm" value={filter.date_from} onChange={(e) => setFilter({ ...filter, date_from: e.target.value })} /></div>
        <div><label className="text-xs text-slate-500">تا تاریخ</label><input type="date" className="input !text-sm" value={filter.date_to} onChange={(e) => setFilter({ ...filter, date_to: e.target.value })} /></div>
      </div>
      {loading ? <div className="p-8 text-center text-slate-400">…</div> : rows.length === 0 ? (
        <div className="card text-center py-8 text-slate-400">گردشی برای این حساب ثبت نشده</div>
      ) : (
        <div className="card !p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50"><tr>
                <th className="px-2 py-2 text-right">تاریخ</th><th className="px-2 py-2 text-right">شماره سند</th>
                <th className="px-2 py-2 text-right">شرح</th><th className="px-2 py-2 text-right">تفصیلی</th>
                <th className="px-2 py-2 text-right">بدهکار</th><th className="px-2 py-2 text-right">بستانکار</th>
                <th className="px-2 py-2 text-right">مانده تجمعی</th>
              </tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-t border-slate-100 hover:bg-indigo-50 cursor-pointer" onClick={() => setSelVoucher(r.voucher_no)}>
                    <td className="px-2 py-1.5 persian-num whitespace-nowrap">{formatJalali(r.date)}</td>
                    <td className="px-2 py-1.5 font-bold text-indigo-600 persian-num">{r.voucher_no}</td>
                    <td className="px-2 py-1.5 text-slate-600 max-w-xs truncate">{r.line_desc || r.voucher_desc}</td>
                    <td className="px-2 py-1.5 text-slate-500">{r.tafsil || '—'}</td>
                    <td className="px-2 py-1.5 persian-num text-emerald-600">{r.debit ? rial(r.debit) : ''}</td>
                    <td className="px-2 py-1.5 persian-num text-rose-600">{r.credit ? rial(r.credit) : ''}</td>
                    <td className="px-2 py-1.5 persian-num font-bold">{rial(r.balance)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-indigo-50 font-bold"><tr>
                <td className="px-2 py-2" colSpan="4">مانده پایان</td>
                <td className="px-2 py-2 persian-num">{rial(rows.reduce((s, r) => s + r.debit, 0))}</td>
                <td className="px-2 py-2 persian-num">{rial(rows.reduce((s, r) => s + r.credit, 0))}</td>
                <td className="px-2 py-2 persian-num">{rial(lastBal)}</td>
              </tr></tfoot>
            </table>
          </div>
        </div>
      )}
      <div className="text-xs text-slate-400">💡 برای مشاهده جزئیات سند، روی هر ردیف کلیک کنید.</div>
      {selVoucher && <VoucherQuickView no={selVoucher} onClose={() => setSelVoucher(null)} />}
    </div>
  )
}

// ============ دفتر تفصیلی ============
export function FinanceTafsilLedger() {
  const [tafsils, setTafsils] = useState([])
  const [selTid, setSelTid] = useState(null)
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({ date_from: '', date_to: '' })
  const [selVoucher, setSelVoucher] = useState(null)

  useEffect(() => { finance.banks().then(() => {}).catch(() => {}); loadTafsils() }, [])
  const loadTafsils = async () => {
    // دریافت تفصیلی‌ها از profiles (members) + banks + parties
    try {
      const [prof, banks] = await Promise.all([finance.profiles(), finance.banks()])
      const list = []
      prof.members.forEach((m) => list.push({ id: `m-${m.id}`, tid: null, name: m.full_name, kind: 'عضو', refId: m.id }))
      // برای اعضا باید tid واقعی را از memberStatement بگیریم؛ اما ساده‌سازی: از گزارش member-settlement
      setTafsils(list)
    } catch (e) {}
    setLoading(false)
  }

  // نسخه ساده‌شده: انتخاب عضو و نمایش گردش تفصیلی
  const [members, setMembers] = useState([])
  const [selMember, setSelMember] = useState(null)
  useEffect(() => {
    finance.memberSettlement().then((data) => {
      // پیدا کردن tafsil_id از طریق memberStatement هر عضو
      Promise.all(data.map((d) => finance.memberStatement(d.member.id).catch(() => null))).then((stmts) => {
        const list = stmts.filter(Boolean).map((st) => ({
          id: st.member.id, name: st.member.full_name, code: st.member.code,
          balances: st.balances, totals: st.totals,
        }))
        setMembers(list)
      })
    }).catch(() => setLoading(false))
  }, [])

  if (selMember) return <TafsilDetail memberId={selMember} onBack={() => setSelMember(null)} />

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-800">📇 دفتر تفصیلی اشخاص</h1>
      <p className="text-sm text-slate-500 -mt-2">گردش تفصیلی هر عضو/شخص در همه حساب‌ها. برای مشاهده، روی شخص کلیک کنید.</p>
      {loading ? <div className="p-8 text-center text-slate-400">…</div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {members.map((m) => {
            const b = m.balances || {}
            const net = b.credit_total - b.debit_total
            return (
              <button key={m.id} onClick={() => setSelMember(m.id)}
                className="card !p-4 text-right hover:!border-indigo-300 hover:!shadow-md transition-all">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-slate-800 text-sm">{m.name}</span>
                  <span className="text-[10px] text-slate-400 persian-num">{m.code}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-50 p-2 rounded-lg"><div className="text-slate-500">جاری</div><div className="font-bold persian-num">{rial(b.current)}</div></div>
                  <div className="bg-slate-50 p-2 rounded-lg"><div className="text-slate-500">وام</div><div className="font-bold persian-num">{rial(b.loan)}</div></div>
                  <div className="bg-slate-50 p-2 rounded-lg"><div className="text-slate-500">سرمایه</div><div className="font-bold persian-num">{rial(b.capital)}</div></div>
                  <div className="bg-slate-50 p-2 rounded-lg"><div className="text-slate-500">مانده خالص</div><div className={`font-bold persian-num ${net >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{rial(net)}</div></div>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

// جزئیات تفصیلی یک عضو (از memberStatement کامل)
function TafsilDetail({ memberId, onBack }) {
  const [st, setSt] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => { finance.memberStatement(memberId).then(setSt).finally(() => setLoading(false)) }, [memberId])

  if (loading) return <div className="p-8 text-center text-slate-400">…</div>
  if (!st) return null
  const t = st.totals || {}

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="btn btn-secondary !text-sm">→ بازگشت</button>
        <h1 className="text-xl font-bold text-slate-800">📇 کارت تفصیلی — {st.member.full_name}</h1>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Mini label="تعهد کل" value={t.commitments} />
        <Mini label="پرداخت‌شده" value={t.commitments_paid} />
        <Mini label="مانده تعهد" value={t.commitments_remaining} />
        <Mini label="پرداخت نقدی" value={t.payments_cash} />
        <Mini label="اعتبار تهاتر" value={t.expense_credits} />
        <Mini label="تسویه‌شده" value={t.total_settled} />
        <Mini label="اعطار تخصیص‌نیافته" value={t.unallocated_credit} />
        <Mini label="موجودی کیف پول" value={t.wallet_balance} />
      </div>
      {/* تعهدات */}
      <div className="card">
        <h3 className="font-bold text-slate-800 mb-3 text-sm">تعهدات تأمین مالی</h3>
        <div className="overflow-x-auto"><table className="w-full text-xs">
          <thead className="bg-slate-50"><tr><th className="px-2 py-2 text-right">شماره مصوبه</th><th className="px-2 py-2 text-right">عنوان</th><th className="px-2 py-2 text-right">مبلغ تعهد</th><th className="px-2 py-2 text-right">پرداخت‌شده</th><th className="px-2 py-2 text-right">مانده</th><th className="px-2 py-2 text-right">سررسید</th></tr></thead>
          <tbody>
            {st.commitments.map((c) => (
              <tr key={c.id} className="border-t border-slate-100">
                <td className="px-2 py-1.5 font-bold persian-num">{c.funding_no}</td>
                <td className="px-2 py-1.5">{c.funding_title}</td>
                <td className="px-2 py-1.5 persian-num">{rial(c.amount)}</td>
                <td className="px-2 py-1.5 persian-num text-emerald-600">{rial(c.paid)}</td>
                <td className="px-2 py-1.5 persian-num text-rose-600">{rial(c.remaining)}</td>
                <td className="px-2 py-1.5 persian-num">{c.due_date ? formatJalali(c.due_date) : '—'}</td>
              </tr>
            ))}
            {st.commitments.length === 0 && <tr><td colSpan="6" className="text-center py-4 text-slate-400">تعهدی ندارد</td></tr>}
          </tbody>
        </table></div>
      </div>
      {/* پرداخت‌ها */}
      <div className="card">
        <h3 className="font-bold text-slate-800 mb-3 text-sm">پرداخت‌ها</h3>
        <div className="overflow-x-auto"><table className="w-full text-xs">
          <thead className="bg-slate-50"><tr><th className="px-2 py-2 text-right">شماره</th><th className="px-2 py-2 text-right">تاریخ</th><th className="px-2 py-2 text-right">مبلغ</th><th className="px-2 py-2 text-right">روش</th><th className="px-2 py-2 text-right">تخصیص‌یافته</th><th className="px-2 py-2 text-right">وضعیت</th></tr></thead>
          <tbody>
            {st.payments.map((p) => (
              <tr key={p.id} className="border-t border-slate-100">
                <td className="px-2 py-1.5 font-bold persian-num">{p.no}</td>
                <td className="px-2 py-1.5 persian-num">{formatJalali(p.pay_date)}</td>
                <td className="px-2 py-1.5 persian-num">{rial(p.amount)}</td>
                <td className="px-2 py-1.5">{p.method}</td>
                <td className="px-2 py-1.5 persian-num">{rial(p.allocated)}</td>
                <td className="px-2 py-1.5">{p.status}</td>
              </tr>
            ))}
            {st.payments.length === 0 && <tr><td colSpan="6" className="text-center py-4 text-slate-400">پرداختی ندارد</td></tr>}
          </tbody>
        </table></div>
      </div>
    </div>
  )
}

function Mini({ label, value }) {
  return <div className="card !p-3"><div className="text-[11px] text-slate-500">{label}</div><div className="font-bold text-slate-800 text-sm mt-0.5 persian-num">{rial(value)}</div></div>
}

// نمایش سریع سند (با استفاده از journal فیلتر شده)
function VoucherQuickView({ no, onClose }) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(() => { finance.journal({ voucher_no: no }).then(setRows).finally(() => setLoading(false)) }, [no])

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[80vh] overflow-y-auto p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-slate-800">سند <span className="text-indigo-600 persian-num">{no}</span></h2>
          <button onClick={onClose} className="text-slate-400">✕</button>
        </div>
        {loading ? <div className="text-center py-6 text-slate-400">…</div> : (
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-slate-50"><tr><th className="px-2 py-2 text-right">حساب</th><th className="px-2 py-2 text-right">بدهکار</th><th className="px-2 py-2 text-right">بستانکار</th></tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-t border-slate-100">
                    <td className="px-2 py-1.5">{r.account_name}<div className="text-[10px] text-slate-400 persian-num">{r.account_code}</div></td>
                    <td className="px-2 py-1.5 persian-num">{r.debit ? rial(r.debit) : ''}</td>
                    <td className="px-2 py-1.5 persian-num">{r.credit ? rial(r.credit) : ''}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 font-bold"><tr>
                <td className="px-2 py-2">جمع</td>
                <td className="px-2 py-2 persian-num">{rial(rows.reduce((s, r) => s + r.debit, 0))}</td>
                <td className="px-2 py-2 persian-num">{rial(rows.reduce((s, r) => s + r.credit, 0))}</td>
              </tr></tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
