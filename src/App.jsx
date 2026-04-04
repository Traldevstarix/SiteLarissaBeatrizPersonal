import React, { useEffect, Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { supabase } from './lib/supabase'
import { useStore } from './store/useStore'
import Layout from './components/layout/Layout'
import LoadingScreen from './components/ui/LoadingScreen'

// Lazy pages
const Home = lazy(() => import('./pages/Home'))
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const PackagePage = lazy(() => import('./pages/PackagePage'))
const PlayerPage = lazy(() => import('./pages/PlayerPage'))
const Checkout = lazy(() => import('./pages/Checkout'))
const AdminPanel = lazy(() => import('./pages/AdminPanel'))

function PrivateRoute({ children }) {
  const { user, loading } = useStore()
  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  return children
}

function AdminRoute({ children }) {
  const { user, isAdmin, loading } = useStore()
  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  if (!isAdmin) return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  const { setUser, setAdmin, setLoading, loadUserData } = useStore()

  useEffect(() => {
    setLoading(true)
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user)
        checkAdmin(session.user)
        loadUserData(session.user.id)
      }
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(session.user)
        checkAdmin(session.user)
        loadUserData(session.user.id)
      } else {
        setUser(null)
        setAdmin(false)
      }
    })
    return () => subscription.unsubscribe()
  }, [])

  async function checkAdmin(user) {
    // Check email-based admin or profiles table
    const adminEmails = ['leo@admin.com', 'lari@admin.com', 'leo', 'lari']
    const emailPart = user.email?.split('@')[0]
    if (adminEmails.includes(user.email) || adminEmails.includes(emailPart)) {
      setAdmin(true)
      return
    }
    try {
      const { data } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', user.id)
        .single()
      setAdmin(data?.is_admin || false)
    } catch {
      setAdmin(false)
    }
  }

  return (
    <BrowserRouter>
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: '#2d1b4e',
            color: '#f3d9ff',
            border: '1px solid #7B2CBF',
            fontFamily: 'DM Sans, sans-serif',
          },
        }}
      />
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="login" element={<Login />} />
            <Route path="cadastro" element={<Register />} />
            <Route path="pacote/:id" element={<PackagePage />} />
            <Route path="checkout/:id" element={
              <PrivateRoute><Checkout /></PrivateRoute>
            } />
            <Route path="dashboard" element={
              <PrivateRoute><Dashboard /></PrivateRoute>
            } />
            <Route path="assistir/:packageId/:videoId" element={
              <PrivateRoute><PlayerPage /></PrivateRoute>
            } />
            <Route path="admin" element={
              <AdminRoute><AdminPanel /></AdminRoute>
            } />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
