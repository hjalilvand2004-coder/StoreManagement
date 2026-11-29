import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { auth, orders } from '../api'
import { applyTheme } from '../themes'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(localStorage.getItem('token'))
  const [cartCount, setCartCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'red')

  const refreshUser = useCallback(async () => {
    if (!token) { setUser(null); setLoading(false); return }
    try {
      const me = await auth.me()
      setUser(me)
      // Load user theme
      try {
        const { default: api } = await import('../api')
        const t = await api.httpGet('/settings/my-theme')
        if (t.theme && t.theme !== theme) {
          setTheme(t.theme)
          localStorage.setItem('theme', t.theme)
          applyTheme(t.theme)
        }
      } catch {}
      try {
        const cart = await orders.getCart()
        setCartCount(cart.total_items || 0)
      } catch {}
    } catch {
      localStorage.removeItem('token')
      setToken(null)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    applyTheme(theme)
    refreshUser()
  }, [refreshUser])

  const login = (token, user) => {
    localStorage.setItem('token', token)
    setToken(token)
    setUser(user)
  }

  const logout = () => {
    localStorage.removeItem('token')
    setToken(null)
    setUser(null)
    setCartCount(0)
  }

  const refreshCartCount = async () => {
    try {
      const cart = await orders.getCart()
      setCartCount(cart.total_items || 0)
    } catch { setCartCount(0) }
  }

  const changeTheme = async (newTheme) => {
    setTheme(newTheme)
    localStorage.setItem('theme', newTheme)
    applyTheme(newTheme)
    // Save to backend if logged in
    if (token) {
      try {
        const { default: api } = await import('../api')
        await api.httpPut(`/settings/my-theme?theme=${newTheme}`)
      } catch {}
    }
  }

  return (
    <AppContext.Provider value={{
      user, token, login, logout, refreshUser,
      cartCount, refreshCartCount, loading,
      theme, changeTheme,
      isAdmin: user?.role === 'admin',
      isCustomer: user?.role === 'customer' || user?.role === 'admin',
      isDelivery: user?.role === 'delivery' || user?.role === 'admin',
      isSalesAgent: user?.role === 'sales_agent' || user?.role === 'admin',
    }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
