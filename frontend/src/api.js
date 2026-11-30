import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      if (window.location.pathname.startsWith('/admin') ||
          window.location.pathname.startsWith('/account') ||
          window.location.pathname.startsWith('/delivery')) {
        window.location.href = '/login'
      }
    }
    let msg = error.response?.data?.detail || error.message || 'خطای ناشناخته'
    if (typeof msg === 'object') msg = JSON.stringify(msg)
    return Promise.reject(new Error(msg))
  }
)

export const httpGet = async (url, params = {}) => (await api.get(url, { params })).data
export const httpPost = async (url, data = {}) => (await api.post(url, data)).data
export const httpPut = async (url, data = {}) => (await api.put(url, data)).data
export const httpDelete = async (url) => (await api.delete(url)).data

export const auth = {
  register: (d) => httpPost('/auth/register', d),
  login: (d) => httpPost('/auth/login', d),
  me: () => httpGet('/auth/me'),
  updateMe: (d) => httpPut('/auth/me', d),
  listAddresses: () => httpGet('/auth/addresses'),
  addAddress: (d) => httpPost('/auth/addresses', d),
  updateAddress: (id, d) => httpPut(`/auth/addresses/${id}`, d),
  deleteAddress: (id) => httpDelete(`/auth/addresses/${id}`),
  listUsers: (params) => httpGet('/auth/users', params),
}

export const catalog = {
  listCategories: () => httpGet('/catalog/categories'),
  createCategory: (d) => httpPost('/catalog/categories', d),
  updateCategory: (id, d) => httpPut(`/catalog/categories/${id}`, d),
  deleteCategory: (id) => httpDelete(`/catalog/categories/${id}`),
  listProducts: (params) => httpGet('/catalog/products', params),
  featured: () => httpGet('/catalog/products/featured'),
  bestSellers: () => httpGet('/catalog/products/best-sellers'),
  newProducts: () => httpGet('/catalog/products/new'),
  getProduct: (s) => httpGet(`/catalog/products/${s}`),
  createProduct: (d) => httpPost('/catalog/products', d),
  updateProduct: (id, d) => httpPut(`/catalog/products/${id}`, d),
  deleteProduct: (id) => httpDelete(`/catalog/products/${id}`),
  listReviews: (pid) => httpGet(`/catalog/products/${pid}/reviews`),
  addReview: (d) => httpPost('/catalog/reviews', d),
}

export const orders = {
  getCart: () => httpGet('/orders/cart'),
  addToCart: (pid, q) => httpPost('/orders/cart/items', { product_id: pid, quantity: q }),
  updateCartItem: (pid, q) => httpPut(`/orders/cart/items/${pid}`, { quantity: q }),
  deleteCartItem: (pid) => httpDelete(`/orders/cart/items/${pid}`),
  clearCart: () => httpDelete('/orders/cart'),
  checkout: (d) => httpPost('/orders/checkout', d),
  myOrders: (params) => httpGet('/orders/my', params),
  getOrder: (id) => httpGet(`/orders/${id}`),
  listOrders: (params) => httpGet('/orders', params),
  updateStatus: (id, d) => httpPut(`/orders/${id}/status`, d),
  assignDelivery: (id, did) => httpPut(`/orders/${id}/assign-delivery`, { delivery_id: did }),
  deliveryAssigned: () => httpGet('/orders/delivery/assigned'),
  markDelivered: (id) => httpPut(`/orders/${id}/delivered`),
  paymentRequest: (oid) => httpPost('/orders/payments/request', { order_id: oid }),
  paymentVerify: (a) => httpPost('/orders/payments/verify', { authority: a }),
}

export const wallet = {
  balance: () => httpGet('/wallet/balance'),
  transactions: (params) => httpGet('/wallet/transactions', params),
  topup: (amt) => httpPost('/wallet/topup', { amount: amt }),
}

export const reports = {
  customer: () => httpGet('/reports/dashboard'),
  admin: () => httpGet('/reports/admin/dashboard'),
  adminSales: (params) => httpGet('/reports/admin/sales', params),
  adminProducts: () => httpGet('/reports/admin/products'),
}

export default api

// === Search autocomplete & suggestions ===
export const search = {
  autocomplete: (q) => httpGet('/catalog/search/autocomplete', { q }),
  trending: () => httpGet('/catalog/search/trending'),
  suggestions: (categoryId) => httpGet('/catalog/search/suggestions', categoryId ? { category_id: categoryId } : {}),
}

// === Legacy accounting (admin) ===
export const acc = {
  // Sal
  listSal: (params) => httpGet('/acc/sal', params),
  allSal: () => httpGet('/acc/sal/all'),
  createSal: (d) => httpPost('/acc/sal', d),
  updateSal: (code, d) => httpPut(`/acc/sal/${code}`, d),
  deleteSal: (code) => httpDelete(`/acc/sal/${code}`),
  // GrouKala
  listGrouKala: (params) => httpGet('/acc/groukala', params),
  allGrouKala: () => httpGet('/acc/groukala/all'),
  createGrouKala: (d) => httpPost('/acc/groukala', d),
  updateGrouKala: (code, d) => httpPut(`/acc/groukala/${code}`, d),
  deleteGrouKala: (code) => httpDelete(`/acc/groukala/${code}`),
  // GrouPersoin
  listGrouPersoin: (params) => httpGet('/acc/groupersoin', params),
  allGrouPersoin: () => httpGet('/acc/groupersoin/all'),
  createGrouPersoin: (d) => httpPost('/acc/groupersoin', d),
  updateGrouPersoin: (code, d) => httpPut(`/acc/groupersoin/${code}`, d),
  deleteGrouPersoin: (code) => httpDelete(`/acc/groupersoin/${code}`),
  // Anbar
  listAnbar: (params) => httpGet('/acc/anbar', params),
  allAnbar: () => httpGet('/acc/anbar/all'),
  createAnbar: (d) => httpPost('/acc/anbar', d),
  updateAnbar: (code, d) => httpPut(`/acc/anbar/${code}`, d),
  deleteAnbar: (code) => httpDelete(`/acc/anbar/${code}`),
  // Kala
  listKala: (params) => httpGet('/acc/kala', params),
  allKala: () => httpGet('/acc/kala/all'),
  createKala: (d) => httpPost('/acc/kala', d),
  updateKala: (code, d) => httpPut(`/acc/kala/${code}`, d),
  deleteKala: (code) => httpDelete(`/acc/kala/${code}`),
  // Edarat
  listEdarat: (params) => httpGet('/acc/edarat', params),
  allEdarat: () => httpGet('/acc/edarat/all'),
  createEdarat: (d) => httpPost('/acc/edarat', d),
  updateEdarat: (code, d) => httpPut(`/acc/edarat/${code}`, d),
  deleteEdarat: (code) => httpDelete(`/acc/edarat/${code}`),
  // Sherkat
  listSherkat: (params) => httpGet('/acc/sherkat', params),
  allSherkat: () => httpGet('/acc/sherkat/all'),
  createSherkat: (d) => httpPost('/acc/sherkat', d),
  updateSherkat: (code, d) => httpPut(`/acc/sherkat/${code}`, d),
  deleteSherkat: (code) => httpDelete(`/acc/sherkat/${code}`),
  // MojodiAnbar
  listMojodi: (params) => httpGet('/acc/mojodianbar', params),
  createMojodi: (d) => httpPost('/acc/mojodianbar', d),
  updateMojodi: (id, d) => httpPut(`/acc/mojodianbar/${id}`, d),
  deleteMojodi: (id) => httpDelete(`/acc/mojodianbar/${id}`),
  // Change
  listChange: (params) => httpGet('/acc/change', params),
  createChange: (d) => httpPost('/acc/change', d),
  deleteChange: (id) => httpDelete(`/acc/change/${id}`),
  // Daryafti
  listDaryafti: (params) => httpGet('/acc/daryafti', params),
  createDaryafti: (d) => httpPost('/acc/daryafti', d),
  updateDaryafti: (id, d) => httpPut(`/acc/daryafti/${id}`, d),
  deleteDaryafti: (id) => httpDelete(`/acc/daryafti/${id}`),
  // PardakhtiF
  listPardakhtiF: (params) => httpGet('/acc/pardakhtif', params),
  createPardakhtiF: (d) => httpPost('/acc/pardakhtif', d),
  updatePardakhtiF: (id, d) => httpPut(`/acc/pardakhtif/${id}`, d),
  deletePardakhtiF: (id) => httpDelete(`/acc/pardakhtif/${id}`),
  // Pardakht
  listPardakht: (params) => httpGet('/acc/pardakht', params),
  createPardakht: (d) => httpPost('/acc/pardakht', d),
  updatePardakht: (id, d) => httpPut(`/acc/pardakht/${id}`, d),
  deletePardakht: (id) => httpDelete(`/acc/pardakht/${id}`),
  // FactorFrosh
  listFactorFrosh: (params) => httpGet('/acc/factorfrosh/s', params),
  getFactorFroshL: (numF) => httpGet(`/acc/factorfrosh/l/${numF}`),
  createFactorFrosh: (d) => httpPost('/acc/factorfrosh/s', d),
  createFactorFroshL: (d) => httpPost('/acc/factorfrosh/l', d),
  deleteFactorFrosh: (id) => httpDelete(`/acc/factorfrosh/s/${id}`),
  // FactorKharid
  listFactorKharid: (params) => httpGet('/acc/factorkharid/s', params),
  getFactorKharidL: (numF) => httpGet(`/acc/factorkharid/l/${numF}`),
  createFactorKharid: (d) => httpPost('/acc/factorkharid/s', d),
  createFactorKharidL: (d) => httpPost('/acc/factorkharid/l', d),
  // Reports
  dashboard: () => httpGet('/acc/reports/dashboard'),
  reportInventory: (params) => httpGet('/acc/reports/inventory', params),
  reportPersonBalance: (params) => httpGet('/acc/reports/person-balance', params),
  reportTransfers: (params) => httpGet('/acc/reports/transfers', params),
}

// === Sales Agent ===
export const sales = {
  profile: () => httpGet('/sales/profile'),
  dashboard: () => httpGet('/sales/dashboard'),
  // Invoices
  listInvoices: (params) => httpGet('/sales/invoices', params),
  getInvoice: (id) => httpGet(`/sales/invoices/${id}`),
  createInvoice: (d) => httpPost('/sales/invoices', d),
  updateInvoice: (id, d) => httpPut(`/sales/invoices/${id}`, d),
  updateInvoiceStatus: (id, status) => httpPut(`/sales/invoices/${id}/status?status=${status}`),
  deleteInvoice: (id) => httpDelete(`/sales/invoices/${id}`),
  // Pre-invoices
  listPreInvoices: (params) => httpGet('/sales/pre-invoices', params),
  getPreInvoice: (id) => httpGet(`/sales/pre-invoices/${id}`),
  createPreInvoice: (d) => httpPost('/sales/pre-invoices', d),
  convertPreToInvoice: (id) => httpPut(`/sales/pre-invoices/${id}/convert`),
  deletePreInvoice: (id) => httpDelete(`/sales/pre-invoices/${id}`),
  // Receipts
  listReceipts: (params) => httpGet('/sales/receipts', params),
  createReceipt: (d) => httpPost('/sales/receipts', d),
  deleteReceipt: (id) => httpDelete(`/sales/receipts/${id}`),
  // Shipments
  listShipments: (params) => httpGet('/sales/shipments', params),
  createShipment: (d) => httpPost('/sales/shipments', d),
  updateShipmentStatus: (id, status) => httpPut(`/sales/shipments/${id}/status?status=${status}`),
}

// === Inventory ===
export const inventory = {
  listWarehouses: () => httpGet('/inventory/warehouses'),
  createWarehouse: (d) => httpPost('/inventory/warehouses', d),
  listStock: (params) => httpGet('/inventory/stock', params),
  listTransactions: (params) => httpGet('/inventory/transactions', params),
  createTransaction: (d) => httpPost('/inventory/transactions', d),
  // Stock takes
  listStockTakes: (params) => httpGet('/inventory/stock-takes', params),
  getStockTake: (id) => httpGet(`/inventory/stock-takes/${id}`),
  createStockTake: (d) => httpPost('/inventory/stock-takes', d),
  updateStockTakeItem: (takeId, itemId, d) => httpPut(`/inventory/stock-takes/${takeId}/items/${itemId}`, d),
  completeStockTake: (id) => httpPut(`/inventory/stock-takes/${id}/complete`),
  // Reports
  stockValueReport: (params) => httpGet('/inventory/reports/stock-value', params),
  lowStockReport: () => httpGet('/inventory/reports/low-stock'),
}

// === Advanced Sales ===
export const advancedSales = {
  // Customers
  listCustomers: (params) => httpGet('/sales/customers', params),
  getCustomer: (id) => httpGet(`/sales/customers/${id}`),
  createCustomer: (d) => httpPost('/sales/customers', d),
  updateCustomer: (id, d) => httpPut(`/sales/customers/${id}`, d),
  deleteCustomer: (id) => httpDelete(`/sales/customers/${id}`),
  // Suppliers
  listSuppliers: (params) => httpGet('/sales/suppliers', params),
  createSupplier: (d) => httpPost('/sales/suppliers', d),
  // Purchase invoices
  listPurchaseInvoices: (params) => httpGet('/sales/purchase-invoices', params),
  createPurchaseInvoice: (d) => httpPost('/sales/purchase-invoices', d),
  // Checks
  listChecks: (params) => httpGet('/sales/checks', params),
  createCheck: (d) => httpPost('/sales/checks', d),
  updateCheckStatus: (id, status) => httpPut(`/sales/checks/${id}/status?status=${status}`),
  // Bank accounts & cash
  listBankAccounts: () => httpGet('/sales/bank-accounts'),
  createBankAccount: (d) => httpPost('/sales/bank-accounts', d),
  listCashTransactions: (params) => httpGet('/sales/cash-transactions', params),
  createCashTransaction: (d) => httpPost('/sales/cash-transactions', d),
  // Settlements
  listSettlements: (params) => httpGet('/sales/settlements', params),
  createSettlement: (d) => httpPost('/sales/settlements', d),
  // Reports
  reportSalesDaily: (params) => httpGet('/sales/reports/sales-daily', params),
  reportAgentPerformance: () => httpGet('/sales/reports/agent-performance'),
  reportProfitLoss: (params) => httpGet('/sales/reports/profit-loss', params),
  reportCustomerBalance: (params) => httpGet('/sales/reports/customer-balance', params),
  reportBestSellers: (params) => httpGet('/sales/reports/best-sellers', params),
  reportChecksCalendar: (params) => httpGet('/sales/reports/checks-calendar', params),
  dashboard: () => httpGet('/sales/reports/dashboard'),
}

// === Settings ===
export const settings = {
  get: () => httpGet('/settings'),
  update: (d) => httpPut('/settings', d),
  listThemes: () => httpGet('/settings/themes'),
  getMyTheme: () => httpGet('/settings/my-theme'),
  setMyTheme: (theme) => httpPut(`/settings/my-theme?theme=${theme}`),
  listPages: () => httpGet('/settings/pages'),
  updatePage: (id, d) => httpPut(`/settings/pages/${id}`, d),
  createPage: (d) => httpPost('/settings/pages', d),
  checkAccess: (pageKey) => httpGet('/settings/check-access', { page_key: pageKey }),
}

// ============================================================
// === ماژول امور مالی و حسابداری دوطرفه (پورت مالیار) ===
// namespace: /api/finance/*  |  توکن جدا: fin_token
// ============================================================

const finApi = axios.create({ baseURL: '/api/finance', headers: { 'Content-Type': 'application/json' } })
finApi.interceptors.request.use((config) => {
  const t = localStorage.getItem('fin_token')
  if (t) config.headers.Authorization = `Bearer ${t}`
  return config
})
finApi.interceptors.response.use(
  (r) => r,
  (error) => {
    let msg = error.response?.data?.detail || error.message || 'خطای ناشناخته'
    if (typeof msg === 'object') msg = JSON.stringify(msg)
    return Promise.reject(new Error(msg))
  }
)
const fget = async (u, p = {}) => (await finApi.get(u, { params: p })).data
const fpost = async (u, d = {}, multipart = false) =>
  (await finApi.post(u, d, multipart ? { headers: { 'Content-Type': 'multipart/form-data' } } : {})).data
const fput = async (u, d = {}) => (await finApi.put(u, d)).data
const fdel = async (u) => (await finApi.delete(u)).data

export const finance = {
  // احراز هویت
  login: async (d) => { const r = await fpost('/auth/login', d); if (r.token) localStorage.setItem('fin_token', r.token); return r },
  logout: () => localStorage.removeItem('fin_token'),
  getToken: () => localStorage.getItem('fin_token'),
  me: () => fget('/auth/me'),
  // داشبورد و متا
  dashboard: () => fget('/dashboard'),
  // کدینگ حساب‌ها
  accounts: () => fget('/accounts'),
  account: (code) => fget(`/accounts/${code}`),
  createAccount: (d) => fpost('/accounts', d),
  updateAccount: (code, d) => fput(`/accounts/${code}`, d),
  deleteAccount: (code) => fdel(`/accounts/${code}`),
  // بانک‌ها و صندوق‌ها
  banks: () => fget('/banks'),
  createBank: (d) => fpost('/banks', d),
  updateBank: (id, d) => fput(`/banks/${id}`, d),
  // پروژه‌ها
  projects: () => fget('/projects'),
  createProject: (d) => fpost('/projects', d),
  // اعضا/شرکا
  members: () => fget('/members'),
  member: (id) => fget(`/members/${id}`),
  createMember: (d) => fpost('/members', d),
  updateMember: (id, d) => fput(`/members/${id}`, d),
  // اسناد حسابداری
  vouchers: (p) => fget('/vouchers', p),
  voucher: (id) => fget(`/vouchers/${id}`),
  createVoucher: (d) => fpost('/vouchers', d),
  confirmVoucher: (id) => fpost(`/vouchers/${id}/confirm`),
  reverseVoucher: (id, d) => fpost(`/vouchers/${id}/reverse`, d),
  // هزینه‌ها
  expenses: (p) => fget('/expenses', p),
  expense: (id) => fget(`/expenses/${id}`),
  createExpense: (d) => fpost('/expenses', d),
  submitExpense: (id) => fpost(`/expenses/${id}/submit`),
  approveExpense: (id) => fpost(`/expenses/${id}/approve`),
  settleExpense: (id, d) => fpost(`/expenses/${id}/settle`, d),
  deleteExpense: (id) => fdel(`/expenses/${id}`),
  // تأمین مالی
  fundings: (p) => fget('/funding', p),
  funding: (id) => fget(`/funding/${id}`),
  createFunding: (d) => fpost('/funding', d),
  previewFunding: (d) => fpost('/funding/preview', d),
  approveFunding: (id) => fpost(`/funding/${id}/approve`),
  submitFunding: (id) => fpost(`/funding/${id}/submit`),
  // پرداخت‌ها
  payments: (p) => fget('/payments', p),
  createPayment: (d) => fpost('/payments', d),
  approvePayment: (id) => fpost(`/payments/${id}/approve`),
  // خدمات اعضا
  services: (p) => fget('/services', p),
  createService: (d) => fpost('/services', d),
  approveService: (id) => fpost(`/services/${id}/approve`),
  submitService: (id) => fpost(`/services/${id}/submit`),
  // کیف پول
  walletTx: (p) => fget('/wallet', p),
  approveWallet: (id) => fpost(`/wallet/charges/${id}/approve`),
  // گزارش‌ها
  journal: (p) => fget('/reports/journal', p),
  generalLedger: (p) => fget('/reports/general', p),
  moinLedger: (code, p) => fget(`/reports/moin/${code}`, p),
  tafsilLedger: (tid, p) => fget(`/reports/tafsil/${tid}`, p),
  trialBalance: (p) => fget('/reports/trial-balance', p),
  pnl: (p) => fget('/reports/pnl', p),
  balanceSheet: (p) => fget('/reports/balance-sheet', p),
  cashBalance: () => fget('/reports/cash-balance'),
  memberStatement: (id, p) => fget(`/members/${id}/statement`, p),
  memberSettlement: () => fget('/reports/member-settlement'),
  expenseDrill: (p) => fget('/reports/expense-drill', p),
  // تحلیل‌های هوشمند و دستیار
  analytics: () => fget('/analytics'),
  assistantOverview: () => fget('/assistant'),
  assistantAsk: (question) => fpost('/assistant/ask', { question }),
  // پروفایل‌ها و ردپای حسابرسی
  profiles: () => fget('/profiles'),
  audit: (p) => fget('/audit', p),
  // دوره مالی، پشتیبان‌گیری، خط زمانی عضو و کنترل تکراری
  setPeriod: (closed, reason = '') => fpost('/settings/period', { closed, reason }),
  backup: () => fget('/settings/backup'),
  memberTimeline: (id) => fget(`/members/${id}/timeline`),
  dupcheck: (invoice_no, party_name, total_amount) => fget('/expenses/dupcheck', { invoice_no, party_name, total_amount }),
  // تاریخچه سهام، پیوست هزینه، صورت‌حساب عضو و PIN دومرحله‌ای
  listShares: (mid) => fget(`/members/${mid}/shares`),
  createShare: (mid, d) => fpost(`/members/${mid}/shares`, d),
  deleteShare: (mid, sid) => fdel(`/members/${mid}/shares/${sid}`),
  memberStatement: (mid) => fget(`/members/${mid}/statement`),
  addAttachment: (eid, formData) => fpost(`/expenses/${eid}/attachments`, formData, true),
  listAttachments: (eid) => fget(`/expenses/${eid}`),
  deleteAttachment: (eid, attId) => fdel(`/expenses/${eid}/attachments/${attId}`),
  setPin: (pin) => fpost('/auth/pin', { pin }),
}
