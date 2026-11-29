export const formatNumber = (n, d = 0) => {
  if (n === null || n === undefined || n === '') return '-'
  const num = Number(n)
  if (isNaN(num)) return '-'
  return num.toLocaleString('fa-IR', { minimumFractionDigits: d, maximumFractionDigits: d })
}

export const formatCurrency = (n) => {
  if (n === null || n === undefined || n === '') return '-'
  const num = Number(n)
  if (isNaN(num)) return '-'
  return num.toLocaleString('fa-IR', { maximumFractionDigits: 0 }) + ' ریال'
}

export const formatDate = (iso) => {
  if (!iso) return '-'
  try {
    return new Date(iso).toLocaleDateString('fa-IR', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch { return iso }
}

export const ORDER_STATUS = {
  pending:    { label: 'در انتظار تأیید',   color: 'gold',     icon: '⏳' },
  confirmed:  { label: 'تأیید شد',          color: 'blue',     icon: '✓' },
  processing: { label: 'در حال آماده‌سازی',  color: 'teal',     icon: '📦' },
  shipping:   { label: 'ارسال شد',          color: 'purple',    icon: '🚚' },
  delivered:  { label: 'تحویل شد',          color: 'green',     icon: '✅' },
  cancelled:  { label: 'لغو شد',            color: 'red',       icon: '✗' },
}
