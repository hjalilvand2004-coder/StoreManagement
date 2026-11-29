import { useState, useEffect } from 'react'
import { finance } from '../../api'
import { rial, formatJalali, formatJalaliLong, toFa } from './financeUtils'

// ============ ردپای حسابرسی ============
export function FinanceAudit() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({ action: '', username: '' })

  const load = () => { setLoading(true); finance.audit({ page_size: 200, ...filter }).then(setRows).finally(() => setLoading(false)) }
  useEffect(() => { load() }, [filter])

  const actionLabel = {
    post_voucher: 'ثبت سند', confirm: 'تأیید سند', reverse: 'ابطال سند',
    create: 'ایجاد', update: 'ویرایش', delete: 'حذف',
    approve: 'تأیید', reject: 'رد', settle: 'تسویه', allocate: 'تخصیص',
    login: 'ورود', logout: 'خروج', submit: 'ارسال',
  }
  const actionColor = {
    create: 'badge-green', update: 'badge-blue', delete: 'badge-red',
    approve: 'badge-green', reject: 'badge-red', reverse: 'badge-red',
    login: 'badge-indigo', logout: 'badge-gray', post_voucher: 'badge-teal',
    confirm: 'badge-green', settle: 'badge-teal', allocate: 'badge-amber',
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-800">🔍 ردپای حسابرسی</h1>
      <p className="text-sm text-slate-500 -mt-2">ثبت کامل همه عملیات سامانه: چه کسی، کِی، چه کاری انجام داد و روی کدام موجودی.</p>

      <div className="card !p-3 grid grid-cols-2 gap-2">
        <input className="input !text-sm" placeholder="نام کاربری" value={filter.username} onChange={(e) => setFilter({ ...filter, username: e.target.value })} />
        <select className="input !text-sm" value={filter.action} onChange={(e) => setFilter({ ...filter, action: e.target.value })}>
          <option value="">همه عملیات‌ها</option>
          {Object.entries(actionLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {loading ? <div className="p-8 text-center text-slate-400">…</div> : rows.length === 0 ? (
        <div className="card text-center py-8 text-slate-400">موردی ثبت نشده</div>
      ) : (
        <div className="card !p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50"><tr>
                <th className="px-3 py-2.5 text-right">زمان</th><th className="px-3 py-2.5 text-right">کاربر</th>
                <th className="px-3 py-2.5 text-right">عملیات</th><th className="px-3 py-2.5 text-right">موجودی</th>
                <th className="px-3 py-2.5 text-right">شناسه</th><th className="px-3 py-2.5 text-right">جزئیات</th>
              </tr></thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-3 py-2 persian-num whitespace-nowrap">{a.ts ? formatJalali(a.ts.slice(0, 10)) : ''}<div className="text-[10px] text-slate-400">{a.ts ? a.ts.slice(11, 19) : ''}</div></td>
                    <td className="px-3 py-2 font-medium">{a.username}</td>
                    <td className="px-3 py-2"><span className={`badge ${actionColor[a.action] || 'badge-gray'}`}>{actionLabel[a.action] || a.action}</span></td>
                    <td className="px-3 py-2 text-slate-600">{a.entity}</td>
                    <td className="px-3 py-2 persian-num text-slate-400">{a.entity_id || '—'}</td>
                    <td className="px-3 py-2 text-slate-500 max-w-xs truncate">{a.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <div className="text-xs text-slate-400 persian-num">{rows.length} رکورد</div>
    </div>
  )
}

// ============ پروفایل‌ها ============
export function FinanceProfiles() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('members')

  useEffect(() => { finance.profiles().then(setData).finally(() => setLoading(false)) }, [])

  if (loading) return <div className="p-8 text-center text-slate-400">…</div>
  if (!data) return null

  const roleLabel = { admin: 'مدیر سامانه', finance: 'مدیر مالی', accountant: 'حسابدار', ceo: 'مدیرعامل', auditor: 'حسابرس', member: 'عضو' }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-800">👥 پروفایل‌ها</h1>
      <div className="flex gap-2">
        <button onClick={() => setTab('members')} className={`btn !text-sm ${tab === 'members' ? 'btn-primary !bg-indigo-600' : 'btn-secondary'}`}>اعضا و شرکا ({data.members.length})</button>
        <button onClick={() => setTab('staff')} className={`btn !text-sm ${tab === 'staff' ? 'btn-primary !bg-indigo-600' : 'btn-secondary'}`}>کارکنان ({data.staff.length})</button>
      </div>

      {tab === 'members' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {data.members.map((m) => {
            const t = m.totals || {}
            return (
              <div key={m.id} className="card !p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">{m.full_name.charAt(0)}</div>
                  <div className="flex-1">
                    <div className="font-bold text-slate-800 text-sm">{m.full_name}</div>
                    <div className="text-[10px] text-slate-400 persian-num">{m.code}</div>
                  </div>
                </div>
                <div className="space-y-1 text-xs">
                  <Row label="درصد سهام فعلی" value={`${toFa(m.share_now / 100)}٪`} />
                  <Row label="تعهد کل" value={rial(t.commitments)} />
                  <Row label="پرداخت‌شده" value={rial(t.commitments_paid)} />
                  <Row label="مانده" value={rial(t.commitments_remaining)} />
                  <Row label="موجودی کیف پول" value={rial(t.wallet_balance)} />
                  {m.phone && <Row label="تلفن" value={toFa(m.phone)} />}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="card !p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr>
                <th className="px-3 py-2.5 text-right">نام</th><th className="px-3 py-2.5 text-right">نام کاربری</th>
                <th className="px-3 py-2.5 text-right">نقش</th><th className="px-3 py-2.5 text-right">آخرین ورود</th>
                <th className="px-3 py-2.5 text-right">تعداد فعالیت</th>
              </tr></thead>
              <tbody>
                {data.staff.map((s) => (
                  <tr key={s.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-medium">{s.full_name}</td>
                    <td className="px-3 py-2.5 persian-num text-slate-600">{s.username}</td>
                    <td className="px-3 py-2.5"><span className="badge badge-indigo">{roleLabel[s.role] || s.role}</span></td>
                    <td className="px-3 py-2.5 persian-num text-xs text-slate-500">{s.last_login ? formatJalali(s.last_login) : '—'}</td>
                    <td className="px-3 py-2.5 persian-num">{toFa(s.action_count)}</td>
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

function Row({ label, value }) {
  return <div className="flex justify-between"><span className="text-slate-500">{label}</span><span className="font-bold text-slate-800 persian-num">{value}</span></div>
}
