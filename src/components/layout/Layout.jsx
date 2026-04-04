import React, { useState, useEffect } from 'react'
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { useStore } from '../../store/useStore'
import { Home, User, ShoppingBag, Menu, X, Zap, LogOut, Settings } from 'lucide-react'

export default function Layout() {
  const { user, isAdmin, signOut } = useStore()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => setMenuOpen(false), [location])

  const isPlayer = location.pathname.includes('/assistir/')

  if (isPlayer) return <Outlet />

  return (
    <div className="min-h-screen bg-purple-950 flex flex-col">
      {/* Navbar */}
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'glass shadow-lg shadow-purple-900/20' : 'bg-transparent'}`}>
        <nav className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" fill="white" />
            </div>
            <span className="font-display font-bold text-white text-sm sm:text-base">
              LB <span className="text-gradient">Personal</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-6">
            <Link to="/" className="text-purple-200 hover:text-white text-sm font-medium transition-colors">Início</Link>
            {user && <Link to="/dashboard" className="text-purple-200 hover:text-white text-sm font-medium transition-colors">Meus Treinos</Link>}
            {isAdmin && <Link to="/admin" className="text-purple-200 hover:text-white text-sm font-medium transition-colors flex items-center gap-1"><Settings className="w-4 h-4" />Admin</Link>}
          </div>

          {/* Auth buttons */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <Link to="/dashboard">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xs font-bold">
                    {user.email?.[0]?.toUpperCase()}
                  </div>
                </Link>
                <button onClick={signOut} className="text-purple-300 hover:text-white transition-colors">
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <>
                <Link to="/login" className="text-purple-200 hover:text-white text-sm font-medium transition-colors">Entrar</Link>
                <Link to="/cadastro" className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-sm font-semibold px-4 py-2 rounded-full hover:opacity-90 transition-opacity">
                  Começar agora
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button className="md:hidden text-white p-1" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </nav>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden glass border-t border-purple-700/30 px-4 py-4 flex flex-col gap-4">
            <Link to="/" className="text-purple-200 font-medium py-2 flex items-center gap-2"><Home className="w-4 h-4" />Início</Link>
            {user && <Link to="/dashboard" className="text-purple-200 font-medium py-2 flex items-center gap-2"><User className="w-4 h-4" />Meus Treinos</Link>}
            {isAdmin && <Link to="/admin" className="text-purple-200 font-medium py-2 flex items-center gap-2"><Settings className="w-4 h-4" />Painel Admin</Link>}
            <hr className="border-purple-700/30" />
            {user ? (
              <button onClick={signOut} className="text-pink-400 font-medium py-2 flex items-center gap-2 text-left"><LogOut className="w-4 h-4" />Sair</button>
            ) : (
              <>
                <Link to="/login" className="text-purple-200 font-medium py-2">Entrar</Link>
                <Link to="/cadastro" className="bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold px-4 py-3 rounded-xl text-center">
                  Começar agora 🔥
                </Link>
              </>
            )}
          </div>
        )}
      </header>

      {/* Page content */}
      <main className="flex-1 pt-16">
        <Outlet />
      </main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 glass border-t border-purple-700/30">
        <div className="flex items-center justify-around py-2 px-4">
          <Link to="/" className={`flex flex-col items-center gap-0.5 p-2 ${location.pathname === '/' ? 'text-purple-300' : 'text-purple-500'}`}>
            <Home className="w-5 h-5" />
            <span className="text-xs">Início</span>
          </Link>
          {user ? (
            <Link to="/dashboard" className={`flex flex-col items-center gap-0.5 p-2 ${location.pathname === '/dashboard' ? 'text-purple-300' : 'text-purple-500'}`}>
              <ShoppingBag className="w-5 h-5" />
              <span className="text-xs">Treinos</span>
            </Link>
          ) : (
            <Link to="/cadastro" className="flex flex-col items-center gap-0.5 p-2 text-purple-500">
              <ShoppingBag className="w-5 h-5" />
              <span className="text-xs">Começar</span>
            </Link>
          )}
          <Link to={user ? "/dashboard" : "/login"} className={`flex flex-col items-center gap-0.5 p-2 ${location.pathname.includes('dashboard') || location.pathname === '/login' ? 'text-purple-300' : 'text-purple-500'}`}>
            <User className="w-5 h-5" />
            <span className="text-xs">{user ? 'Perfil' : 'Entrar'}</span>
          </Link>
        </div>
      </nav>

      {/* Bottom padding for mobile nav */}
      <div className="md:hidden h-16" />
    </div>
  )
}
