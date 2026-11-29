import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { catalog } from '../../api'
import ProductCard from '../../components/ProductCard'
import { Loading, EmptyState } from '../../components/Loading'

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const pageSize = 12

  const search = searchParams.get('search') || ''
  const categoryId = searchParams.get('category') || ''
  const sort = searchParams.get('sort') || 'newest'
  const featured = searchParams.get('featured') || ''

  useEffect(() => { catalog.listCategories().then(setCategories).catch(() => {}) }, [])

  useEffect(() => {
    setLoading(true)
    catalog.listProducts({
      page, page_size: pageSize, search, category_id: categoryId, sort,
      featured_only: featured === '1' ? true : '',
    }).then((d) => { setProducts(d.items || []); setTotal(d.total || 0) })
      .finally(() => setLoading(false))
  }, [page, search, categoryId, sort, featured])

  const totalPages = Math.ceil(total / pageSize)
  const updateParam = (k, v) => {
    const np = new URLSearchParams(searchParams)
    if (v) np.set(k, v); else np.delete(k)
    setSearchParams(np); setPage(1)
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800 mb-2">محصولات سلامت</h1>
        <p className="text-sm text-slate-500">{total > 0 ? `${total} محصول یافت شد` : ''}</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        <aside className="lg:w-64 flex-shrink-0">
          <div className="card !p-4 sticky top-24">
            <div className="font-bold text-slate-800 mb-3">فیلترها</div>

            <div className="mb-4">
              <input type="text" className="input !text-sm" placeholder="جستجو..." defaultValue={search}
                onChange={(e) => updateParam('search', e.target.value)} />
            </div>

            <div className="mb-4">
              <div className="text-sm font-bold text-slate-700 mb-2">دسته‌بندی</div>
              <div className="space-y-1">
                <button onClick={() => updateParam('category', '')}
                  className={`block w-full text-right px-3 py-1.5 rounded-lg text-sm ${!categoryId ? 'bg-teal-100 text-teal-700 font-bold' : 'text-slate-600 hover:bg-slate-100'}`}>
                  همه دسته‌ها
                </button>
                {categories.map((c) => (
                  <button key={c.id} onClick={() => updateParam('category', c.id)}
                    className={`block w-full text-right px-3 py-1.5 rounded-lg text-sm ${categoryId == c.id ? 'bg-teal-100 text-teal-700 font-bold' : 'text-slate-600 hover:bg-slate-100'}`}>
                    {c.icon} {c.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <div className="text-sm font-bold text-slate-700 mb-2">مرتب‌سازی</div>
              <select className="input !text-sm" value={sort} onChange={(e) => updateParam('sort', e.target.value)}>
                <option value="newest">جدیدترین</option>
                <option value="popular">محبوب‌ترین</option>
                <option value="bestseller">پرفروش‌ترین</option>
                <option value="price_asc">ارزان‌ترین</option>
                <option value="price_desc">گران‌ترین</option>
              </select>
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={featured === '1'} onChange={(e) => updateParam('featured', e.target.checked ? '1' : '')} className="w-4 h-4 accent-teal-600" />
              <span className="text-sm text-slate-700">⭐ فقط محصولات ویژه</span>
            </label>
          </div>
        </aside>

        <div className="flex-1">
          {loading ? <Loading message="بارگذاری محصولات..." /> : products.length === 0 ? (
            <EmptyState message="محصولی یافت نشد" icon="📦" />
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {products.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-8">
                  <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="btn-secondary !py-1.5 !px-3 text-xs disabled:opacity-40">قبلی</button>
                  <span className="px-4 py-2 bg-teal-100 text-teal-700 rounded-xl font-bold persian-num">{page} / {totalPages}</span>
                  <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="btn-secondary !py-1.5 !px-3 text-xs disabled:opacity-40">بعدی</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
