import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useStore } from '../store/useStore'
import { DEMO_PACKAGES } from '../lib/demoData'
import { Play, Package, Clock, Star, ShoppingBag, LogOut, Settings, Heart } from 'lucide-react'

export default function Dashboard() {
  const { user, purchases, isAdmin, signOut, getProgress } = useStore()
  const [myPackages, setMyPackages] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('packages')

  useEffect(() => { loadMyPackages() }, [purchases])

  async function loadMyPackages() {
    if (!purchases.length) {
      setMyPackages([])
      setLoading(false)
      return
    }
    const ids = purchases.map(p => p.package_id)
    try {
      const { data } = await supabase.from('packages').select('*').in('id', ids)
      setMyPackages(data || DEMO_PACKAGES.filter(p => ids.includes(p.id)))
    } catch {
      setMyPackages(DEMO_PACKAGES.filter(p => ids.includes(p.id)))
    } finally {
      setLoading(false)
    }
  }

  const displayName = user?.user_metadata?.name || user?.email?.split('@')[0] || 'Aluna'

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Profile header */}
        <div className="glass border border-purple-700/30 rounded-3xl p-6 mb-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center text-white text-2xl font-bold font-display flex-shrink-0">
              {displayName[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="font-display font-bold text-xl text-white truncate">{displayName}</h1>
              <p className="text-purple-400 text-sm truncate">{user?.email}</p>
              <div className="flex items-center gap-3 mt-2">
                <div className="flex items-center gap-1 text-xs text-purple-300">
                  <Package className="w-3.5 h-3.5" />
                  {purchases.length} pacote{purchases.length !== 1 ? 's' : ''}
                </div>
                {isAdmin && (
                  <Link to="/admin" className="text-xs bg-purple-600/30 text-purple-300 border border-purple-600/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Settings className="w-3 h-3" />Admin
                  </Link>
                )}
              </div>
            </div>
            <button onClick={signOut} className="text-purple-500 hover:text-pink-400 transition-colors">
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {[
            { id: 'packages', label: 'Meus Treinos', icon: Play },
            { id: 'history', label: 'Histórico', icon: Clock },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all ${tab === t.id ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white' : 'glass border border-purple-700/30 text-purple-400'}`}
            >
              <t.icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
        </div>

        {/* My packages */}
        {tab === 'packages' && (
          <div>
            {loading ? (
              <div className="space-y-4">
                {[1, 2].map(i => <div key={i} className="skeleton h-32 rounded-2xl" />)}
              </div>
            ) : myPackages.length === 0 ? (
              <div className="glass border border-purple-700/30 rounded-3xl p-10 text-center">
                <ShoppingBag className="w-12 h-12 text-purple-600 mx-auto mb-3" />
                <h3 className="font-display font-bold text-white text-lg mb-2">Nenhum pacote ainda</h3>
                <p className="text-purple-400 text-sm mb-6">Explore nossos pacotes e comece a treinar!</p>
                <Link to="/" className="bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold px-6 py-3 rounded-xl inline-block hover:opacity-90 transition-opacity">
                  Ver pacotes
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {myPackages.map(pkg => {
                  const purchase = purchases.find(p => p.package_id === pkg.id)
                  return (
                    <div key={pkg.id} className="glass border border-purple-700/30 rounded-2xl overflow-hidden flex">
                      <img src={pkg.thumbnail} alt={pkg.name} className="w-28 h-28 object-cover flex-shrink-0" />
                      <div className="p-4 flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <h3 className="font-display font-bold text-white text-sm truncate">{pkg.name}</h3>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="flex">
                              {Array(5).fill(0).map((_, i) => <Star key={i} className="w-3 h-3 text-yellow-400" fill="#facc15" />)}
                            </div>
                            <span className="text-purple-500 text-xs">Comprado</span>
                          </div>
                        </div>
                        <Link
                          to={`/assistir/${pkg.id}/v1`}
                          className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-500 text-white text-xs font-bold px-4 py-2 rounded-xl w-fit hover:opacity-90 transition-opacity mt-2"
                        >
                          <Play className="w-3.5 h-3.5" fill="white" />
                          Continuar
                        </Link>
                      </div>
                    </div>
                  )
                })}
                {/* Explore more */}
                <div className="glass border border-purple-700/20 rounded-2xl p-4 flex items-center gap-3 border-dashed">
                  <Heart className="w-8 h-8 text-pink-400" />
                  <div className="flex-1">
                    <div className="text-white text-sm font-semibold">Descubra mais treinos</div>
                    <div className="text-purple-400 text-xs">Explore nossa biblioteca completa</div>
                  </div>
                  <Link to="/" className="text-purple-300 text-xs font-semibold hover:text-white transition-colors">
                    Ver →
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        {/* History tab */}
        {tab === 'history' && (
          <div className="glass border border-purple-700/30 rounded-3xl p-6">
            <h3 className="font-display font-bold text-white mb-4">Histórico de compras</h3>
            {purchases.length === 0 ? (
              <p className="text-purple-400 text-sm text-center py-4">Nenhuma compra registrada ainda.</p>
            ) : (
              <div className="space-y-3">
                {purchases.map((purchase, i) => {
                  const pkg = DEMO_PACKAGES.find(p => p.id === purchase.package_id)
                  return (
                    <div key={i} className="flex items-center gap-3 py-3 border-b border-purple-800/30 last:border-0">
                      <div className="w-10 h-10 rounded-xl bg-purple-800/40 flex items-center justify-center">
                        <Package className="w-5 h-5 text-purple-400" />
                      </div>
                      <div className="flex-1">
                        <div className="text-white text-sm font-medium">{pkg?.name || 'Pacote'}</div>
                        <div className="text-purple-500 text-xs">Status: {purchase.status === 'active' ? '✓ Ativo' : purchase.status}</div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
