import { useState, useEffect } from 'react'
import { finance } from '../../api'
import { rial, formatJalali, toFa } from './financeUtils'

// ============ گزارش تسویه اعضا ============
export function FinanceMemberSettlement() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [selId, setSelId] = useState(null)

  const load = () => { setLoading(true); setErr(''); finance.memberSettlement().then(setList).catch((e) => setErr(e.message)).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [])

  if (err) return <div className="bg-rose-50 text-rose-600 p-4 rounded-xl text-sm">{err}</div>
  if (selId) return <MemberDetail id={selId} onBack={() => setSelId(null)} />

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-800">📋 گزارش تسویه اعضا</h1>
      <p className="text-sm text-slate-500 -mt-2">وضعیت کامل مالی هر عضو: تعهدات، پرداخت‌ها، اعتبار تهاتر، خدمات و کیف پول. برای جزئیات روی هر عضو کلیک کنید.</p>

      {loading ? <div className="p-8 text-center text-slate-400">در حال محاسبه تسویه…</div> : (
        <div className="space-y-3">
          {list.map((m) => {
            const t = m.totals || {}
            const settledPct = t.commitments ? Math.round(t.commitments_paid / t.commitments * 100) : 0
            const net = t.net_balance || 0
            return (
              <button key={m.member.id} onClick={() => setSelId(m.member.id)}
                className="card !p-4 w-full text-right hover:!border-indigo-300 hover:!shadow-md transition-all">
                <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm">
                      {m.member.full_name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-bold text-slate-800">{m.member.full_name}</div>
                      <div className="text-xs text-slate-400 persian-num">{m.member.code} — سهام {toFa(m.share_now / 100)}٪</div>
                    </div>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-xs font-bold ${net >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                    {net >= 0 ? 'طلبکار' : 'بدهکار'}: <span className="persian-num">{rial(Math.abs(net))}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs mb-3">
                  <Cell label="تعهد کل" value={t.commitments} color="slate" />
                  <Cell label="پرداخت‌شده" value={t.commitments_paid} color="emerald" />
                  <Cell label="مانده تعهد" value={t.commitments_remaining} color="rose" />
                  <Cell label="اعتبار تهاتر" value={t.expense_credits} color="amber" />
                  <Cell label="کیف پول" value={t.wallet_balance} color="indigo" />
                </div>
                {/* نوار پیشرفت */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${settledPct}%` }} />
                  </div>
                  <span className="text-[11px] text-slate-500 persian-num w-16 text-left">تسویه {settledPct}٪</span>
                  <span className="text-indigo-400 text-xs">جزئیات ←</span>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function MemberDetail({ id, onBack }) {
  const [st, setSt] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => { finance.memberStatement(id).then(setSt).finally(() => setLoading(false)) }, [id])

  if (loading) return <div className="p-8 text-center text-slate-400">…</div>
  if (!st) return null
  const t = st.totals || {}
  const b = st.balances || {}

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="btn btn-secondary !text-sm">→ بازگشت</button>
        <h1 className="text-xl font-bold text-slate-800">👤 {st.member.full_name}</h1>
        <span className="text-xs text-slate-400 persian-num">{st.member.code}</span>
      </div>

      {/* مانده دفتری تفصیلی */}
      <div className="card !bg-gradient-to-l !from-indigo-600 !to-purple-600 !text-white !p-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div><div className="text-xs text-indigo-100">حساب جاری (2102)</div><div className="font-bold text-lg persian-num">{rial(b.current)}</div></div>
          <div><div className="text-xs text-indigo-100">وام (2103)</div><div className="font-bold text-lg persian-num">{rial(b.loan)}</div></div>
          <div><div className="text-xs text-indigo-100">سرمایه (3101)</div><div className="font-bold text-lg persian-num">{rial(b.capital)}</div></div>
          <div><div className="text-xs text-indigo-100">مانده خالص</div><div className="font-bold text-lg persian-num">{rial((b.credit_total || 0) - (b.debit_total || 0))}</div></div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Mini label="تعهد کل" value={t.commitments} />
        <Mini label="پرداخت‌شده" value={t.commitments_paid} />
        <Mini label="مانده تعهد" value={t.commitments_remaining} />
        <Mini label="پرداخت نقدی" value={t.payments_cash} />
        <Mini label="اعتبار تهاتر" value={t.expense_credits} />
        <Mini label="تسویه‌شده" value={t.total_settled} />
        <Mini label="اعتبار تخصیص‌نیافته" value={t.unallocated_credit} />
        <Mini label="موجودی کیف پول" value={t.wallet_balance} />
        <Mini label="خدمات نقدی" value={t.services_cash} />
        <Mini label="خدمات اعتباری" value={t.services_credit} />
        <Mini label="خدمات در انتظار" value={t.services_pending} />
        <Mini label="مانده خالص" value={t.net_balance} highlight />
      </div>

      {/* تعهدات */}
      <DetailTable title="تعهدات تأمین مالی" rows={st.commitments} cols={[
        { k: 'funding_no', l: 'مصوبه' }, { k: 'funding_title', l: 'عنوان' },
        { k: 'amount', l: 'مبلغ', n: true }, { k: 'paid', l: 'پرداخت', n: true },
        { k: 'remaining', l: 'مانده', n: true }, { k: 'due_date', l: 'سررسید', f: formatJalali },
      ]} empty="تعهدی ندارد" />
      {/* پرداخت‌ها */}
      <DetailTable title="پرداخت‌ها" rows={st.payments} cols={[
        { k: 'no', l: 'شماره' }, { k: 'pay_date', l: 'تاریخ', f: formatJalali },
        { k: 'amount', l: 'مبلغ', n: true }, { k: 'method', l: 'روش' },
        { k: 'allocated', l: 'تخصیص', n: true }, { k: 'status', l: 'وضعیت' },
      ]} empty="پرداختی ندارد" />
      {/* اعتبار تهاتر */}
      <DetailTable title="اعتبار تهاتر / جبران خدمات" rows={st.credits} cols={[
        { k: 'date', l: 'تاریخ', f: formatJalali }, { k: 'note', l: 'شرح' },
        { k: 'amount', l: 'مبلغ', n: true }, { k: 'remaining', l: 'مانده', n: true },
      ]} empty="اعتباری ندارد" />
      {/* خدمات */}
      <DetailTable title="خدمات ارائه‌شده" rows={st.services} cols={[
        { k: 'no', l: 'شماره' }, { k: 'title', l: 'عنوان' },
        { k: 'qty', l: 'تعداد', n: true }, { k: 'amount', l: 'مبلغ', n: true },
        { k: 'status', l: 'وضعیت' },
      ]} empty="خدمتی ندارد" />
      {/* کیف پول */}
      <DetailTable title="تراکنش‌های کیف پول" rows={st.wallet} cols={[
        { k: 'no', l: 'شماره' }, { k: 'wdate', l: 'تاریخ', f: formatJalali },
        { k: 'type', l: 'نوع' }, { k: 'amount', l: 'مبلغ', n: true }, { k: 'status', l: 'وضعیت' },
      ]} empty="تراکنشی ندارد" />
      {/* خط زمانی رویدادهای مالی */}
      <MemberTimeline memberId={id} />
    </div>
  )
}

// خط زمانی یکپارچه رویدادهای مالی عضو (پرداخت/اعتبار/خدمت/تعهد)
function MemberTimeline({ memberId }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(() => { finance.memberTimeline(memberId).then(setItems).finally(() => setLoading(false)) }, [memberId])

  const kindMeta = {
    payment: { icon: '💳', color: 'bg-emerald-100 text-emerald-700', label: 'پرداخت' },
    credit: { icon: '🔄', color: 'bg-amber-100 text-amber-700', label: 'اعتبار تهاتر' },
    service: { icon: '🛠️', color: 'bg-blue-100 text-blue-700', label: 'خدمات' },
    commitment: { icon: '📜', color: 'bg-indigo-100 text-indigo-700', label: 'تعهد' },
  }

  return (
    <div className="card">
      <h3 className="font-bold text-slate-800 mb-3 text-sm">📅 خط زمانی رویدادهای مالی</h3>
      {loading ? <div className="text-center py-4 text-slate-400 text-sm">…</div> : items.length === 0 ? (
        <div className="text-center py-4 text-slate-400 text-sm">رویدادی ثبت نشده</div>
      ) : (
        <div className="relative pr-4">
          {/* خط عمودی */}
          <div className="absolute right-2 top-2 bottom-2 w-0.5 bg-slate-200" />
          <div className="space-y-3">
            {items.map((it, i) => {
              const m = kindMeta[it.kind] || { icon: '•', color: 'bg-slate-100 text-slate-600', label: it.kind }
              return (
                <div key={i} className="relative flex items-start gap-3">
                  <div className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-sm flex-shrink-0 ${m.color}`}>
                    {m.icon}
                  </div>
                  <div className="flex-1 bg-slate-50 p-2.5 rounded-xl">
                    <div className="flex items-center justify-between flex-wrap gap-1">
                      <span className="font-bold text-xs text-slate-800">{it.title}</span>
                      <span className="text-[10px] text-slate-400 persian-num">{it.date ? formatJalali(it.date) : ''}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${m.color}`}>{m.label}</span>
                      {it.amount > 0 && <span className="text-xs font-bold text-slate-700 persian-num">{rial(it.amount)} ریال</span>}
                      {it.status && <span className="text-[10px] text-slate-400">{it.status}</span>}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function Cell({ label, value, color }) {
  const c = { slate: 'text-slate-700', emerald: 'text-emerald-600', rose: 'text-rose-600', amber: 'text-amber-600', indigo: 'text-indigo-600' }
  return <div className="bg-slate-50 p-2 rounded-lg"><div className="text-[10px] text-slate-500">{label}</div><div className={`font-bold persian-num ${c[color]}`}>{rial(value)}</div></div>
}
function Mini({ label, value, highlight }) {
  return <div className={`card !p-3 ${highlight ? '!bg-indigo-50 !border-indigo-200' : ''}`}><div className="text-[11px] text-slate-500">{label}</div><div className={`font-bold text-sm mt-0.5 persian-num ${highlight ? 'text-indigo-700' : 'text-slate-800'}`}>{rial(value)}</div></div>
}
function DetailTable({ title, rows, cols, empty }) {
  return (
    <div className="card">
      <h3 className="font-bold text-slate-800 mb-3 text-sm">{title} <span className="text-xs text-slate-400 font-normal persian-num">({rows.length})</span></h3>
      {rows.length === 0 ? <div className="text-sm text-slate-400 py-3 text-center">{empty}</div> : (
        <div className="overflow-x-auto"><table className="w-full text-xs">
          <thead className="bg-slate-50"><tr>{cols.map((c) => <th key={c.k} className="px-2 py-2 text-right">{c.l}</th>)}</tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-slate-100">
                {cols.map((c) => <td key={c.k} className={`px-2 py-1.5 ${c.n ? 'persian-num' : ''}`}>{c.f ? (r[c.k] ? c.f(r[c.k]) : '—') : (r[c.k] || '—')}</td>)}
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </div>
  )
}
