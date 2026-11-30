// ابزارهای ماژول امور مالی: تبدیل تاریخ جلالی + قالب‌بندی ریال

const JMONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند']

const BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210,
  1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178]

const div = (a, b) => { const q = Math.abs(a) / Math.abs(b); return (a >= 0) === (b >= 0) ? Math.floor(q) : -Math.floor(q) }
const mod = (a, b) => a - b * div(a, b)

function jalCal(jy) {
  const bl = BREAKS.length
  const gy = jy + 621
  let leapJ = -14, jp = BREAKS[0], jump = 0
  for (let i = 1; i < bl; i++) {
    const jm = BREAKS[i]
    jump = jm - jp
    if (jy < jm) break
    leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4)
    jp = jm
  }
  let n = jy - jp
  leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4)
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150
  const march = 20 + leapJ - leapG
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33
  let leap = mod(mod(n + 1, 33) - 1, 4)
  if (leap === -1) leap = 4
  return { leap, gy, march }
}

function g2d(gy, gm, gd) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408
  return d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752
}

function d2j(jdn) {
  const gy = d2g(jdn).gy
  let jy = gy - 621
  const r = jalCal(jy)
  const jdn1f = g2d(gy, 3, r.march)
  let k = jdn - jdn1f
  if (k >= 0) {
    if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 }
    k -= 186
  } else {
    jy -= 1
    k += 179
    if (r.leap === 1) k += 1
  }
  return { jy, jm: 7 + div(k, 30), jd: mod(k, 30) + 1 }
}

function d2g(jdn) {
  let j = 4 * jdn + 139361631
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908
  const i = div(mod(j, 1461), 4) * 5 + 308
  const gd = div(mod(i, 153), 5) + 1
  const gm = mod(div(i, 153), 12) + 1
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6)
  return { gy, gm, gd }
}

export function gregorianToJalali(gy, gm, gd) { return d2j(g2d(gy, gm, gd)) }

export function isoToJalali(iso) {
  // محافظت در برابر ورودی غیررشته‌ای (آبجکت، عدد، آرایه، null)
  // قبلاً اگر iso آبجکت بود iso.split('-') کرش می‌کرد و کل صفحه خراب می‌شد
  if (iso === null || iso === undefined || iso === '') return { jy: 0, jm: 0, jd: 0 }
  // اگر عدد (timestamp) بود، به تاریخ تبدیل کن
  if (typeof iso === 'number') {
    try { iso = new Date(iso).toISOString() } catch { return { jy: 0, jm: 0, jd: 0 } }
  }
  // اگر آبجکت Date بود
  if (iso instanceof Date) {
    try { iso = iso.toISOString() } catch { return { jy: 0, jm: 0, jd: 0 } }
  }
  // حالا باید رشته باشد؛ اگر نبود، خروجی پیش‌فرض
  if (typeof iso !== 'string') return { jy: 0, jm: 0, jd: 0 }
  // فقط بخش تاریخ (YYYY-MM-DD) را بگیر — زمان را حذف کن
  const datePart = iso.split('T')[0].split(' ')[0]
  const parts = datePart.split('-')
  if (parts.length < 3) return { jy: 0, jm: 0, jd: 0 }
  const gy = Number(parts[0]); const gm = Number(parts[1]); const gd = Number(parts[2])
  if (isNaN(gy) || isNaN(gm) || isNaN(gd)) return { jy: 0, jm: 0, jd: 0 }
  return gregorianToJalali(gy, gm, gd)
}

export function formatJalali(iso) {
  const { jy, jm, jd } = isoToJalali(iso)
  if (!jy && !jm && !jd) return ''
  return `${jy}/${String(jm).padStart(2, '0')}/${String(jd).padStart(2, '0')}`
}

export function formatJalaliLong(iso) {
  const { jy, jm, jd } = isoToJalali(iso)
  if (!jy && !jm && !jd) return ''
  return `${jd} ${JMONTHS[jm - 1]} ${jy}`
}

export function monthName(m) { return JMONTHS[m - 1] || '?' }

// اعداد فارسی
const FA = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']
export function toFa(s) { return String(s).replace(/\d/g, (d) => FA[d]) }

// قالب‌بندی ریال با جداکننده هزارگان
export function rial(n) {
  if (n === null || n === undefined || n === '') return '-'
  const num = Number(n)
  if (isNaN(num)) return String(n)
  return toFa(Math.round(num).toLocaleString('en-US'))
}

// قالب‌بندی تومان (÷۱۰)
export function toman(n) {
  if (n === null || n === undefined || n === '') return '-'
  const num = Number(n)
  if (isNaN(num)) return String(n)
  return toFa(Math.round(num / 10).toLocaleString('en-US'))
}

// امروز میلادی ISO
export function todayIso() { return new Date().toISOString().slice(0, 10) }

// رنگ برچسب وضعیت
export const STATUS_COLOR = {
  draft: 'badge-gray', pending: 'badge-amber', approved: 'badge-green',
  rejected: 'badge-red', confirmed: 'badge-green', paid: 'badge-green',
  unpaid: 'badge-red', partial: 'badge-amber', declared: 'badge-amber',
  compensated: 'badge-green', charge: 'badge-blue', settle: 'badge-teal',
  current: 'badge-blue', loan: 'badge-purple', capital: 'badge-indigo',
  active: 'badge-green',
}

export const STATUS_LABEL = {
  draft: 'پیش‌نویس', pending: 'در انتظار', approved: 'تأییدشده', rejected: 'ردشده',
  confirmed: 'قطعی', paid: 'پرداخت‌شده', unpaid: 'پرداخت‌نشده', partial: 'جزئی',
  declared: 'اعلام‌شده', compensated: 'جبران‌شده', charge: 'شارژ', settle: 'تسویه',
  current: 'جاری', loan: 'وام', capital: 'سرمایه', active: 'فعال',
  expense: 'هزینه', asset: 'دارایی', deposit: 'سپرده',
  person: 'حقیقی', legal: 'حقوقی',
  tech: 'فنی', legal_svc: 'حقوقی', accounting: 'حسابداری', design: 'طراحی',
  consult: 'مشاوره', other: 'سایر',
}

export function badge(status) {
  return `${STATUS_COLOR[status] || 'badge-gray'}`
}

export function label(status) {
  return STATUS_LABEL[status] || status
}
