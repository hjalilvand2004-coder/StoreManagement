import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { acc } from '../../api'
import { formatNumber, formatCurrency } from '../../utils'
import { Loading, EmptyState } from '../../components/Loading'
import Modal from '../../components/Modal'

const TABLE_CONFIG = {
  sal: {
    title: 'سال‌های مالی', icon: '📅',
    listFn: (params) => acc.listSal(params),
    createFn: (d) => acc.createSal(d),
    updateFn: (code, d) => acc.updateSal(code, d),
    deleteFn: (code) => acc.deleteSal(code),
    pkField: 'CodeS',
    columns: [
      { key: 'CodeS', label: 'کد سال' },
      { key: 'NameSal', label: 'نام سال مالی' },
    ],
    fields: [
      { name: 'CodeS', label: 'کد سال مالی', type: 'text', required: true },
      { name: 'NameSal', label: 'نام سال مالی', type: 'text' },
    ],
  },
  groukala: {
    title: 'گروه‌های کالا', icon: '🗂️',
    listFn: (params) => acc.listGrouKala(params),
    createFn: (d) => acc.createGrouKala(d),
    updateFn: (code, d) => acc.updateGrouKala(code, d),
    deleteFn: (code) => acc.deleteGrouKala(code),
    pkField: 'CodeGK',
    columns: [
      { key: 'CodeGK', label: 'کد گروه' },
      { key: 'NameGK', label: 'نام گروه' },
    ],
    fields: [
      { name: 'CodeGK', label: 'کد گروه', type: 'text', required: true },
      { name: 'NameGK', label: 'نام گروه', type: 'text' },
    ],
  },
  groupersoin: {
    title: 'گروه‌های اشخاص', icon: '👥',
    listFn: (params) => acc.listGrouPersoin(params),
    createFn: (d) => acc.createGrouPersoin(d),
    updateFn: (code, d) => acc.updateGrouPersoin(code, d),
    deleteFn: (code) => acc.deleteGrouPersoin(code),
    pkField: 'CodeGP',
    columns: [
      { key: 'CodeGP', label: 'کد گروه' },
      { key: 'NameGP', label: 'نام گروه' },
    ],
    fields: [
      { name: 'CodeGP', label: 'کد گروه', type: 'text', required: true },
      { name: 'NameGP', label: 'نام گروه', type: 'text' },
    ],
  },
  anbar: {
    title: 'انبارها', icon: '🏭',
    listFn: (params) => acc.listAnbar(params),
    createFn: (d) => acc.createAnbar(d),
    updateFn: (code, d) => acc.updateAnbar(code, d),
    deleteFn: (code) => acc.deleteAnbar(code),
    pkField: 'CodeA',
    columns: [
      { key: 'CodeA', label: 'کد انبار' },
      { key: 'NameA', label: 'نام انبار' },
    ],
    fields: [
      { name: 'CodeA', label: 'کد انبار', type: 'text', required: true },
      { name: 'NameA', label: 'نام انبار', type: 'text' },
    ],
  },
  kala: {
    title: 'کالاهای حسابداری', icon: '📦',
    listFn: (params) => acc.listKala(params),
    createFn: (d) => acc.createKala(d),
    updateFn: (code, d) => acc.updateKala(code, d),
    deleteFn: (code) => acc.deleteKala(code),
    pkField: 'CodeK',
    columns: [
      { key: 'CodeK', label: 'کد کالا' },
      { key: 'NameK', label: 'نام کالا' },
      { key: 'Unit', label: 'واحد' },
      { key: 'Price', label: 'قیمت', type: 'currency' },
      { key: 'Code12', label: 'بارکد' },
      { key: 'CodeGK', label: 'گروه' },
      { key: 'Active', label: 'وضعیت', type: 'bool' },
    ],
    fields: [
      { name: 'CodeK', label: 'کد کالا', type: 'text', required: true },
      { name: 'NameK', label: 'نام کالا', type: 'text' },
      { name: 'Unit', label: 'واحد', type: 'text' },
      { name: 'Price', label: 'قیمت (ریال)', type: 'number' },
      { name: 'Code12', label: 'بارکد', type: 'text' },
      { name: 'CodeGK', label: 'کد گروه', type: 'text' },
      { name: 'Active', label: 'فعال', type: 'bool' },
    ],
  },
  edarat: {
    title: 'اشخاص/ادارات', icon: '📇',
    listFn: (params) => acc.listEdarat(params),
    createFn: (d) => acc.createEdarat(d),
    updateFn: (code, d) => acc.updateEdarat(code, d),
    deleteFn: (code) => acc.deleteEdarat(code),
    pkField: 'CodeP',
    columns: [
      { key: 'CodeP', label: 'کد شخص' },
      { key: 'NameP', label: 'نام' },
      { key: 'NameM', label: 'مدیر' },
      { key: 'Tel', label: 'تلفن' },
      { key: 'Active', label: 'وضعیت', type: 'bool' },
    ],
    fields: [
      { name: 'CodeP', label: 'کد شخص', type: 'text', required: true },
      { name: 'NameP', label: 'نام شخص/اداره', type: 'text' },
      { name: 'NameM', label: 'نام مدیر', type: 'text' },
      { name: 'Tel', label: 'تلفن', type: 'text' },
      { name: 'Fax', label: 'فکس', type: 'text' },
      { name: 'Address', label: 'نشانی', type: 'textarea' },
      { name: 'Email', label: 'ایمیل', type: 'text' },
      { name: 'WebSite', label: 'وب‌سایت', type: 'text' },
      { name: 'CodeGP', label: 'گروه شخص', type: 'text' },
      { name: 'Active', label: 'فعال', type: 'bool' },
    ],
  },
  sherkat: {
    title: 'شرکت‌ها', icon: '🏢',
    listFn: (params) => acc.listSherkat(params),
    createFn: (d) => acc.createSherkat(d),
    updateFn: (code, d) => acc.updateSherkat(code, d),
    deleteFn: (code) => acc.deleteSherkat(code),
    pkField: 'codesh',
    columns: [
      { key: 'codesh', label: 'کد شرکت' },
      { key: 'namesh', label: 'نام شرکت' },
    ],
    fields: [
      { name: 'codesh', label: 'کد شرکت', type: 'text', required: true },
      { name: 'namesh', label: 'نام شرکت', type: 'text' },
    ],
  },
  daryafti: {
    title: 'دریافت‌ها', icon: '💰',
    listFn: (params) => acc.listDaryafti(params),
    createFn: (d) => acc.createDaryafti(d),
    updateFn: (id, d) => acc.updateDaryafti(id, d),
    deleteFn: (id) => acc.deleteDaryafti(id),
    pkField: 'id',
    columns: [
      { key: 'NumF', label: 'شماره سند' },
      { key: 'DateP', label: 'تاریخ' },
      { key: 'Tozihat', label: 'توضیحات' },
      { key: 'PriceP', label: 'مبلغ', type: 'currency' },
      { key: 'CodeP', label: 'شخص' },
    ],
    fields: [
      { name: 'NumF', label: 'شماره سند', type: 'text', required: true },
      { name: 'DateP', label: 'تاریخ', type: 'date' },
      { name: 'Tozihat', label: 'توضیحات', type: 'textarea' },
      { name: 'PriceP', label: 'مبلغ (ریال)', type: 'number' },
      { name: 'CodeP', label: 'کد شخص', type: 'text' },
      { name: 'CodeS', label: 'کد سال مالی', type: 'text' },
    ],
  },
  pardakhtif: {
    title: 'پرداخت‌ها', icon: '💸',
    listFn: (params) => acc.listPardakhtiF(params),
    createFn: (d) => acc.createPardakhtiF(d),
    updateFn: (id, d) => acc.updatePardakhtiF(id, d),
    deleteFn: (id) => acc.deletePardakhtiF(id),
    pkField: 'id',
    columns: [
      { key: 'Sanad', label: 'شماره سند' },
      { key: 'DateP', label: 'تاریخ' },
      { key: 'Tozihat', label: 'توضیحات' },
      { key: 'PriceP', label: 'مبلغ', type: 'currency' },
      { key: 'CodeP', label: 'شخص' },
    ],
    fields: [
      { name: 'Sanad', label: 'شماره سند', type: 'text', required: true },
      { name: 'DateP', label: 'تاریخ', type: 'date' },
      { name: 'Tozihat', label: 'توضیحات', type: 'textarea' },
      { name: 'PriceP', label: 'مبلغ (ریال)', type: 'number' },
      { name: 'CodeP', label: 'کد شخص', type: 'text' },
      { name: 'CodeS', label: 'کد سال مالی', type: 'text' },
    ],
  },
  factorfrosh: {
    title: 'فاکتورهای فروش', icon: '🧾',
    listFn: (params) => acc.listFactorFrosh(params),
    createFn: (d) => acc.createFactorFrosh(d),
    deleteFn: (id) => acc.deleteFactorFrosh(id),
    pkField: 'id',
    columns: [
      { key: 'NumF', label: 'شماره' },
      { key: 'DateF', label: 'تاریخ' },
      { key: 'PriceLow', label: 'مبلغ', type: 'currency' },
      { key: 'Hazineh', label: 'هزینه', type: 'currency' },
      { key: 'CodeP', label: 'شخص' },
      { key: 'CodeSh', label: 'شرکت' },
    ],
    fields: [
      { name: 'NumF', label: 'شماره فاکتور', type: 'text', required: true },
      { name: 'DateF', label: 'تاریخ', type: 'date' },
      { name: 'PriceLow', label: 'مبلغ کل', type: 'number' },
      { name: 'Hazineh', label: 'هزینه', type: 'number' },
      { name: 'CodeP', label: 'کد شخص', type: 'text' },
      { name: 'CodeSh', label: 'کد شرکت', type: 'text' },
      { name: 'CodeS', label: 'کد سال مالی', type: 'text' },
    ],
  },
  factorkharid: {
    title: 'فاکتورهای خرید', icon: '🛒',
    listFn: (params) => acc.listFactorKharid(params),
    createFn: (d) => acc.createFactorKharid(d),
    pkField: 'id',
    columns: [
      { key: 'NumF', label: 'شماره' },
      { key: 'DateF', label: 'تاریخ' },
      { key: 'PriceLow', label: 'مبلغ', type: 'currency' },
      { key: 'Hazineh', label: 'هزینه', type: 'currency' },
      { key: 'CodeP', label: 'شخص' },
    ],
    fields: [
      { name: 'NumF', label: 'شماره فاکتور', type: 'text', required: true },
      { name: 'DateF', label: 'تاریخ', type: 'date' },
      { name: 'PriceLow', label: 'مبلغ کل', type: 'number' },
      { name: 'Hazineh', label: 'هزینه', type: 'number' },
      { name: 'CodeP', label: 'کد شخص', type: 'text' },
      { name: 'CodeS', label: 'کد سال مالی', type: 'text' },
    ],
  },
}

export default function AccTablePage() {
  const { tableName } = useParams()
  const config = TABLE_CONFIG[tableName]
  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [grandTotal, setGrandTotal] = useState(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({})

  if (!config) {
    return <EmptyState message="جدول یافت نشد" icon="❌" />
  }

  const load = () => {
    setLoading(true)
    config.listFn({ page, page_size: 50, search }).then((d) => {
      setRows(d.items || [])
      setTotal(d.total || 0)
      setGrandTotal(d.grand_total || null)
    }).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [tableName, page, search])

  const openCreate = () => {
    setEditing(null)
    const init = {}
    config.fields.forEach((f) => {
      init[f.name] = f.type === 'bool' ? true : ''
    })
    setForm(init)
    setModalOpen(true)
  }

  const openEdit = (row) => {
    setEditing(row)
    const init = {}
    config.fields.forEach((f) => {
      init[f.name] = row[f.name] ?? (f.type === 'bool' ? true : '')
    })
    setForm(init)
    setModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const data = { ...form }
    config.fields.forEach((f) => {
      if (f.type === 'number' && data[f.name] !== '' && data[f.name] !== null) {
        data[f.name] = Number(data[f.name])
      }
      if (f.type === 'bool') data[f.name] = !!data[f.name]
    })
    try {
      if (editing) {
        await config.updateFn(editing[config.pkField], data)
      } else {
        await config.createFn(data)
      }
      setModalOpen(false)
      load()
    } catch (err) {
      alert('خطا: ' + err.message)
    }
  }

  const handleDelete = async (row) => {
    if (!confirm('حذف این رکورد؟')) return
    try {
      await config.deleteFn(row[config.pkField])
      load()
    } catch (err) {
      alert('خطا: ' + err.message)
    }
  }

  const renderCell = (row, col) => {
    let val = row[col.key]
    if (val === null || val === undefined || val === '') return <span className="text-slate-300">—</span>
    if (col.type === 'currency') return <span className="persian-num font-bold text-red-600">{formatNumber(val)}</span>
    if (col.type === 'bool') return val ? <span className="badge badge-green">فعال</span> : <span className="badge badge-gray">غیرفعال</span>
    if (col.type === 'date') return <span className="persian-num text-slate-600">{val}</span>
    return String(val)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-md hero-bg">
            {config.icon}
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800">{config.title}</h1>
            <p className="text-sm text-slate-500 persian-num">{total} رکورد</p>
          </div>
        </div>
        <button onClick={openCreate} className="btn-primary">+ افزودن</button>
      </div>

      {grandTotal !== null && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 mb-4 text-sm">
          جمع کل: <span className="font-bold text-emerald-700 persian-num">{formatNumber(grandTotal)}</span> ریال
        </div>
      )}

      <div className="card !p-3 mb-4">
        <input
          type="text"
          className="input !text-sm"
          placeholder="جستجو..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
        />
      </div>

      <div className="card !p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                {config.columns.map((c) => <th key={c.key}>{c.label}</th>)}
                <th className="text-center">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={config.columns.length + 1} className="text-center py-12">
                  <div className="inline-flex items-center gap-3 text-slate-400">
                    <div className="w-5 h-5 border-2 border-red-200 border-t-red-500 rounded-full animate-spin"></div>
                    در حال بارگذاری...
                  </div>
                </td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={config.columns.length + 1} className="text-center py-12">
                  <div className="text-slate-400">
                    <div className="text-5xl mb-2 opacity-40">📭</div>
                    <div className="text-sm">رکوردی یافت نشد</div>
                  </div>
                </td></tr>
              ) : (
                rows.map((row, i) => (
                  <tr key={i} className="animate-fade-in">
                    {config.columns.map((c) => <td key={c.key}>{renderCell(row, c)}</td>)}
                    <td>
                      <div className="flex gap-1 justify-center">
                        <button onClick={() => openEdit(row)} className="w-8 h-8 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 flex items-center justify-center" title="ویرایش">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                        </button>
                        <button onClick={() => handleDelete(row)} className="w-8 h-8 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center" title="حذف">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `ویرایش ${config.title}` : `افزودن ${config.title}`} icon={config.icon}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {config.fields.map((f) => (
              <div key={f.name} className={f.type === 'textarea' ? 'md:col-span-2' : ''}>
                <label className="label">{f.label} {f.required && <span className="text-red-500">*</span>}</label>
                {f.type === 'text' && <input className="input" value={form[f.name] || ''} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} required={f.required} disabled={f.name === config.pkField && editing} />}
                {f.type === 'number' && <input type="number" step="any" className="input persian-num" value={form[f.name] || ''} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} />}
                {f.type === 'date' && <input className="input persian-num" placeholder="1403/01/15" value={form[f.name] || ''} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} />}
                {f.type === 'textarea' && <textarea className="input" rows={3} value={form[f.name] || ''} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} />}
                {f.type === 'bool' && (
                  <label className="flex items-center gap-3 cursor-pointer p-3 bg-slate-50 rounded-xl">
                    <input type="checkbox" className="w-5 h-5 accent-red-600" checked={!!form[f.name]} onChange={(e) => setForm({ ...form, [f.name]: e.target.checked })} />
                    <span className="text-sm">{form[f.name] ? '✅ فعال' : '⭕ غیرفعال'}</span>
                  </label>
                )}
              </div>
            ))}
          </div>
          <div className="flex gap-2 justify-end pt-4 border-t">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">انصراف</button>
            <button type="submit" className="btn-primary">ذخیره</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
