import { useState, useEffect } from 'react'
import { Link, Routes, Route, useLocation } from 'react-router-dom'
import { acc } from '../../api'
import { formatNumber, formatCurrency, formatDate } from '../../utils'
import { Loading, EmptyState } from '../../components/Loading'

export default function AccountingPanel() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    acc.dashboard().then(setData).finally(() => setLoading(false))
  }, [])

  if (loading) return <Loading />
  if (!data) return <EmptyState message="خطا در بارگذاری" icon="❌" />

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-800 mb-1">سامانه حسابداری و انبارداری</h1>
        <p className="text-sm text-slate-500">بر اساس ساختار دیتابیس اصلی - مدیریت کامل فاکتورها، موجودی، دریافت/پرداخت</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="stat-card stat-card-green">
          <div className="stat-icon stat-icon-green">💰</div>
          <div className="stat-label">دریافت کل</div>
          <div className="stat-value text-lg persian-num">{formatNumber(data.total_recv)}</div>
          <div className="text-[10px] text-slate-500">ریال</div>
        </div>
        <div className="stat-card stat-card-red">
          <div className="stat-icon stat-icon-red">💸</div>
          <div className="stat-label">پرداخت کل</div>
          <div className="stat-value text-lg persian-num">{formatNumber(data.total_pay)}</div>
          <div className="text-[10px] text-slate-500">ریال</div>
        </div>
        <div className="stat-card stat-card-blue">
          <div className="stat-icon stat-icon-blue">⚖️</div>
          <div className="stat-label">تراز</div>
          <div className="stat-value text-lg persian-num">{formatNumber(data.balance)}</div>
          <div className="text-[10px] text-slate-500">ریال</div>
        </div>
        <div className="stat-card stat-card-gold">
          <div className="stat-icon stat-icon-gold">📦</div>
          <div className="stat-label">ارزش موجودی</div>
          <div className="stat-value text-lg persian-num">{formatNumber(data.inventory_value)}</div>
          <div className="text-[10px] text-slate-500">ریال</div>
        </div>
      </div>

      {/* Sales vs Purchases */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="stat-card stat-card-teal">
          <div className="stat-icon stat-icon-teal">📈</div>
          <div className="stat-label">فروش (فاکتور فروش)</div>
          <div className="stat-value text-xl persian-num">{formatNumber(data.total_sales)}</div>
          <div className="text-[10px] text-slate-500">ریال</div>
        </div>
        <div className="stat-card stat-card-purple">
          <div className="stat-icon stat-icon-purple">🛒</div>
          <div className="stat-label">خرید (فاکتور خرید)</div>
          <div className="stat-value text-xl persian-num">{formatNumber(data.total_purchases)}</div>
          <div className="text-[10px] text-slate-500">ریال</div>
        </div>
      </div>

      {/* Records count */}
      <div className="card">
        <h3 className="font-bold text-slate-800 mb-3">آمار رکوردها</h3>
        <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
          {Object.entries(data.counts).map(([k, v]) => (
            <Link key={k} to={`/admin/acc/${k}`} className="bg-slate-50 hover:bg-red-50 p-3 rounded-xl text-center transition-all hover:scale-105">
              <div className="text-xl font-bold text-red-600 persian-num">{formatNumber(v)}</div>
              <div className="text-[10px] text-slate-500 mt-1 font-bold uppercase">{accLabels[k] || k}</div>
            </Link>
          ))}
        </div>
      </div>

      {/* Quick links */}
      <div className="card">
        <h3 className="font-bold text-slate-800 mb-3">دسترسی سریع</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link to="/admin/acc/report/inventory" className="btn-secondary justify-center">
            📊 گزارش موجودی انبار
          </Link>
          <Link to="/admin/acc/report/person-balance" className="btn-secondary justify-center">
            ⚖️ تراز اشخاص
          </Link>
          <Link to="/admin/acc/report/transfers" className="btn-secondary justify-center">
            🔄 انتقالات بین انبار
          </Link>
        </div>
      </div>
    </div>
  )
}

const accLabels = {
  sal: 'سال مالی', groukala: 'گروه کالا', groupersoin: 'گروه اشخاص',
  anbar: 'انبارها', kala: 'کالاها', edarat: 'اشخاص', sherkat: 'شرکت‌ها',
  mojodianbar: 'موجودی', change: 'انتقالات', daryafti: 'دریافت‌ها',
  pardakhtif: 'پرداخت‌ها', pardakht: 'پرداخت جامع', pishfactor: 'پیش‌فاکتور',
  factorfrosh: 'فاکتور فروش', factorkharid: 'فاکتور خرید',
}
