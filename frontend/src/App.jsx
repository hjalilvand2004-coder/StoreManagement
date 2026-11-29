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
import LoginPage from './pages/auth/LoginPage'
import AdminLayout from './pages/admin/AdminLayout'
import DeliveryLayout from './pages/delivery/DeliveryLayout'
import SalesAgentLayout from './pages/sales/SalesAgentLayout'

function StoreLayout({ children }) {
  return <><Header /><main className="min-h-[60vh]">{children}</main><Footer /></>
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Routes>
          <Route path="/*" element={<StoreLayout><Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:slugOrId" element={<ProductDetailPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/mobile-app" element={<MobileAppPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/account/*" element={<AccountLayout />} />
            <Route path="/admin/*" element={<AdminLayout />} />
            <Route path="/delivery/*" element={<DeliveryLayout />} />
            <Route path="/agent/*" element={<SalesAgentLayout />} />
          </Routes></StoreLayout>} />
        </Routes>
      </AppProvider>
    </BrowserRouter>
  )
}
