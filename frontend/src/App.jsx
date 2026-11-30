import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AppProvider } from './store/AppContext'
import Header from './components/Header'
import Footer from './components/Footer'
import HomePage from './pages/customer/HomePage'
import ProductsPage from './pages/customer/ProductsPage'
import ProductDetailPage from './pages/customer/ProductDetailPage'
import CartPage from './pages/customer/CartPage'
import MobileAppPage from './pages/customer/MobileAppPage'
import AccountLayout from './pages/customer/AccountLayout'
import UnifiedLoginPage from './pages/auth/UnifiedLoginPage'
import AdminLayout from './pages/admin/AdminLayout'
import DeliveryLayout from './pages/delivery/DeliveryLayout'
import SalesAgentLayout from './pages/sales/SalesAgentLayout'
import FinanceLayout from './pages/finance/FinanceLayout'
import FinanceLogin from './pages/finance/FinanceLogin'
import FinanceDashboard from './pages/finance/FinanceDashboard'
import FinanceVouchers from './pages/finance/FinanceVouchers'
import FinanceAssistant from './pages/finance/FinanceAssistant'
import FinanceAnalytics from './pages/finance/FinanceAnalytics'
import FinanceExpenseDrill from './pages/finance/FinanceExpenseDrill'
import { FinanceJournal, FinanceTrial, FinancePnl, FinanceBalance } from './pages/finance/FinanceReports'
import { FinanceGeneralLedger, FinanceMoinPage, FinanceTafsilLedger } from './pages/finance/FinanceLedgers'
import { FinanceMemberSettlement } from './pages/finance/FinanceSettlement'
import { FinanceAudit, FinanceProfiles } from './pages/finance/FinanceAuditProfiles'
import { FinanceMembers, FinanceAccounts, FinanceBanks, FinanceExpenses, FinanceFunding, FinancePayments, FinanceWallet, FinanceServices, FinanceSettings } from './pages/finance/FinancePages'

// پنل امور مالی به‌عنوان یک سامانه مستقل (نه داخل پنل مدیریت)
function FinanceRoutes() {
  return (
    <Routes>
      <Route path="login" element={<FinanceLogin />} />
      <Route element={<FinanceLayout />}>
        <Route index element={<FinanceDashboard />} />
        <Route path="assistant" element={<FinanceAssistant />} />
        <Route path="analytics" element={<FinanceAnalytics />} />
        <Route path="vouchers" element={<FinanceVouchers />} />
        <Route path="journal" element={<FinanceJournal />} />
        <Route path="ledgers" element={<FinanceGeneralLedger />} />
        <Route path="ledgers/moin/:code" element={<FinanceMoinPage />} />
        <Route path="ledgers/tafsil" element={<FinanceTafsilLedger />} />
        <Route path="trial" element={<FinanceTrial />} />
        <Route path="pnl" element={<FinancePnl />} />
        <Route path="balance" element={<FinanceBalance />} />
        <Route path="expense-drill" element={<FinanceExpenseDrill />} />
        <Route path="accounts" element={<FinanceAccounts />} />
        <Route path="members" element={<FinanceMembers />} />
        <Route path="settlement" element={<FinanceMemberSettlement />} />
        <Route path="expenses" element={<FinanceExpenses />} />
        <Route path="funding" element={<FinanceFunding />} />
        <Route path="payments" element={<FinancePayments />} />
        <Route path="wallet" element={<FinanceWallet />} />
        <Route path="services" element={<FinanceServices />} />
        <Route path="banks" element={<FinanceBanks />} />
        <Route path="profiles" element={<FinanceProfiles />} />
        <Route path="audit" element={<FinanceAudit />} />
        <Route path="settings" element={<FinanceSettings />} />
      </Route>
    </Routes>
  )
}

function StoreLayout({ children }) {
  return <><Header /><main className="min-h-[60vh]">{children}</main><Footer /></>
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Routes>
          {/* سامانه فروشگاه (با هدر و فوتر مشترک) */}
          <Route path="/*" element={<StoreLayout><Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:slugOrId" element={<ProductDetailPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/mobile-app" element={<MobileAppPage />} />
            {/* صفحه ورود یکپارچه چندنقشی */}
            <Route path="/login" element={<UnifiedLoginPage />} />
            <Route path="/account/*" element={<AccountLayout />} />
            {/* پنل‌های مستقل (سایدبار خودشان را دارند) */}
            <Route path="/admin/*" element={<AdminLayout />} />
            <Route path="/delivery/*" element={<DeliveryLayout />} />
            <Route path="/agent/*" element={<SalesAgentLayout />} />
          </Routes></StoreLayout>} />

          {/* سامانه امور مالی — مستقل، بدون هدر/فوتر فروشگاه */}
          <Route path="/finance/*" element={<FinanceRoutes />} />
        </Routes>
      </AppProvider>
    </BrowserRouter>
  )
}
