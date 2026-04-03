import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { DEMO_PACKAGES } from '../lib/demoData'
import toast from 'react-hot-toast'
import {
  Package, Users, ShoppingCart, TrendingUp, Plus, Edit3,
  Trash2, Upload, Tag, Eye, EyeOff, Check, X, BarChart3,
  MessageSquare, Unlock
} from 'lucide-react'

const TABS = [
  { id: 'overview', label: 'Visão Geral', icon: BarChart3 },
  { id: 'packages', label: 'Pacotes', icon: Package },
  { id: 'users', label: 'Usuários', icon: Users },
  { id: 'sales', label: 'Vendas', icon: ShoppingCart },
  { id: 'comments', label: 'Comentários', icon: MessageSquare },
]

export default function AdminPanel() {
  const [tab, setTab] = useState('overview')
  const [packages, setPackages] = useState([])
  const [users, setUsers] = useState([])
  const [sales, setSales] = useState([])
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingPkg, setEditingPkg] = useState(null)
  const [showPkgForm, setShowPkgForm] = useState(false)
  const [uploadingVideo, setUploadingVideo] = useState(false)

  // Package form
  const [form, setForm] = useState({ name: '', description: '', price: '', discount: '0', category: 'ritbox', thumbnail: '' })

  useEffect(() => { loadAll() }, [])

  async function loadAll() {
    setLoading(true)
    try {
      const [{ data: pkgs }, { data: usrs }, { data: slsData }, { data: cmts }] = await Promise.all([
        supabase.from('packages').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('purchases').select('*, profiles(name,email), packages(name)').order('created_at', { ascending: false }),
        supabase.from('comments').select('*, profiles(name), packages(name)').order('created_at', { ascending: false }),
      ])
      setPackages(pkgs || DEMO_PACKAGES)
      setUsers(usrs || [])
      setSales(slsData || [])
      setComments(cmts || [])
    } catch {
      setPackages(DEMO_PACKAGES)
    } finally {
      setLoading(false)
    }
  }

  async function savePackage(e) {
    e.preventDefault()
    try {
      const payload = { ...form, price: parseFloat(form.price), discount: parseInt(form.discount) || 0 }
      if (editingPkg) {
        const { error } = await supabase.from('packages').update(payload).eq('id', editingPkg.id)
        if (error) throw error
        toast.success('Pacote atualizado!')
      } else {
        const { error } = await supabase.from('packages').insert(payload)
        if (error) throw error
        toast.success('Pacote criado!')
      }
      setShowPkgForm(false)
      setEditingPkg(null)
      setForm({ name: '', description: '', price: '', discount: '0', category: 'ritbox', thumbnail: '' })
      loadAll()
    } catch (err) {
      toast.error(err.message)
    }
  }

  async function deletePackage(id) {
    if (!confirm('Deletar este pacote?')) return
    const { error } = await supabase.from('packages').delete().eq('id', id)
    if (error) { toast.error(error.message); return }
    toast.success('Pacote removido')
    loadAll()
  }

  async function uploadVideo(e, packageId) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingVideo(true)
    try {
      const path = `packages/${packageId}/videos/${Date.now()}-${file.name}`
      const { data, error } = await supabase.storage.from('videos').upload(path, file, { contentType: file.type })
      if (error) throw error
      const { data: { publicUrl } } = supabase.storage.from('videos').getPublicUrl(path)
      // Save video record
      await supabase.from('videos').insert({
        package_id: packageId,
        title: file.name.replace(/\.[^.]+$/, ''),
        url: publicUrl,
        order: 99,
      })
      toast.success('Vídeo enviado!')
      loadAll()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setUploadingVideo(false)
    }
  }

  async function grantAccess(userId, packageId) {
    const { error } = await supabase.from('purchases').upsert({
      user_id: userId,
      package_id: packageId,
      status: 'active',
    }, { onConflict: 'user_id,package_id' })
    if (error) { toast.error(error.message); return }
    toast.success('Acesso liberado!')
  }

  async function deleteComment(id) {
    const { error } = await supabase.from('comments').delete().eq('id', id)
    if (error) { toast.error(error.message); return }
    toast.success('Comentário removido')
    loadAll()
  }

  function editPkg(pkg) {
    setEditingPkg(pkg)
    setForm({ name: pkg.name, description: pkg.description || '', price: pkg.price?.toString(), discount: pkg.discount?.toString() || '0', category: pkg.category || 'ritbox', thumbnail: pkg.thumbnail || '' })
    setShowPkgForm(true)
  }

  const totalRevenue = sales.reduce((sum, s) => sum + (s.amount || 0), 0)

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-display font-bold text-2xl text-white">Painel Admin</h1>
          <div className="flex items-center gap-2 text-xs text-purple-400 glass border border-purple-700/30 px-3 py-1.5 rounded-full">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Online
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto scrollbar-hide pb-1" style={{ scrollbarWidth: 'none' }}>
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm whitespace-nowrap transition-all flex-shrink-0 ${tab === t.id ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white' : 'glass border border-purple-700/30 text-purple-400'}`}
            >
              <t.icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
        </div>

        {/* Overview */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Pacotes', value: packages.length, icon: Package, color: 'from-purple-600 to-purple-400' },
                { label: 'Usuários', value: users.length, icon: Users, color: 'from-blue-600 to-blue-400' },
                { label: 'Vendas', value: sales.length, icon: ShoppingCart, color: 'from-emerald-600 to-emerald-400' },
                { label: 'Receita', value: `R$${totalRevenue.toFixed(0)}`, icon: TrendingUp, color: 'from-pink-600 to-pink-400' },
              ].map(stat => (
                <div key={stat.label} className="glass border border-purple-700/30 rounded-2xl p-4">
                  <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center mb-2`}>
                    <stat.icon className="w-4 h-4 text-white" />
                  </div>
                  <div className="font-display font-bold text-xl text-white">{stat.value}</div>
                  <div className="text-purple-400 text-xs">{stat.label}</div>
                </div>
              ))}
            </div>

            <div className="glass border border-purple-700/30 rounded-2xl p-5">
              <h3 className="font-display font-bold text-white mb-4">Vendas Recentes</h3>
              {sales.length === 0 ? (
                <p className="text-purple-500 text-sm">Nenhuma venda ainda.</p>
              ) : (
                <div className="space-y-3">
                  {sales.slice(0, 5).map((sale, i) => (
                    <div key={i} className="flex items-center gap-3 text-sm">
                      <div className="w-2 h-2 rounded-full bg-emerald-400" />
                      <span className="text-purple-300 flex-1">{sale.profiles?.name || sale.profiles?.email || 'Usuário'}</span>
                      <span className="text-white font-medium truncate max-w-[120px]">{sale.packages?.name || 'Pacote'}</span>
                      <span className="text-emerald-400 font-mono text-xs">R${(sale.amount || 0).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Packages */}
        {tab === 'packages' && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-display font-bold text-white">Pacotes ({packages.length})</h2>
              <button
                onClick={() => { setEditingPkg(null); setForm({ name: '', description: '', price: '', discount: '0', category: 'ritbox', thumbnail: '' }); setShowPkgForm(true) }}
                className="flex items-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold px-4 py-2 rounded-xl text-sm"
              >
                <Plus className="w-4 h-4" />Novo
              </button>
            </div>

            {showPkgForm && (
              <div className="glass border border-purple-500/40 rounded-2xl p-6 mb-4">
                <h3 className="font-display font-bold text-white mb-4">{editingPkg ? 'Editar' : 'Novo'} Pacote</h3>
                <form onSubmit={savePackage} className="space-y-3">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-purple-300 text-xs mb-1 block">Nome</label>
                      <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required placeholder="Nome do pacote"
                        className="w-full bg-purple-900/40 border border-purple-700/40 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-purple-400" />
                    </div>
                    <div>
                      <label className="text-purple-300 text-xs mb-1 block">Categoria</label>
                      <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}
                        className="w-full bg-purple-900/40 border border-purple-700/40 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-purple-400">
                        {['ritbox', 'ritmos', 'jump', 'dancas', 'treinos', 'combo'].map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-purple-300 text-xs mb-1 block">Descrição</label>
                    <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} placeholder="Descrição do pacote"
                      className="w-full bg-purple-900/40 border border-purple-700/40 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-purple-400 resize-none" />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-purple-300 text-xs mb-1 block">Preço (R$)</label>
                      <input type="number" step="0.01" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} required placeholder="97.00"
                        className="w-full bg-purple-900/40 border border-purple-700/40 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-purple-400" />
                    </div>
                    <div>
                      <label className="text-purple-300 text-xs mb-1 block">Desconto (%)</label>
                      <input type="number" min="0" max="100" value={form.discount} onChange={e => setForm({ ...form, discount: e.target.value })} placeholder="0"
                        className="w-full bg-purple-900/40 border border-purple-700/40 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-purple-400" />
                    </div>
                    <div>
                      <label className="text-purple-300 text-xs mb-1 block">Thumbnail URL</label>
                      <input value={form.thumbnail} onChange={e => setForm({ ...form, thumbnail: e.target.value })} placeholder="https://..."
                        className="w-full bg-purple-900/40 border border-purple-700/40 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-purple-400" />
                    </div>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button type="submit" className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors">
                      <Check className="w-4 h-4" />{editingPkg ? 'Salvar' : 'Criar'}
                    </button>
                    <button type="button" onClick={() => setShowPkgForm(false)} className="flex items-center gap-2 glass border border-purple-700/30 text-purple-300 font-semibold px-5 py-2.5 rounded-xl text-sm">
                      <X className="w-4 h-4" />Cancelar
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="space-y-3">
              {packages.map(pkg => (
                <div key={pkg.id} className="glass border border-purple-700/30 rounded-2xl p-4 flex items-center gap-3">
                  <img src={pkg.thumbnail} alt={pkg.name} className="w-14 h-10 object-cover rounded-xl flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-white font-semibold text-sm truncate">{pkg.name}</div>
                    <div className="flex items-center gap-2 text-xs text-purple-400 mt-0.5">
                      <span>R$ {pkg.price?.toFixed(2)}</span>
                      {pkg.discount > 0 && <span className="text-pink-400">-{pkg.discount}%</span>}
                      <span className="text-purple-600">·</span>
                      <span>{pkg.category}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {/* Upload video */}
                    <label className="cursor-pointer text-purple-400 hover:text-white transition-colors" title="Upload vídeo">
                      <Upload className="w-4 h-4" />
                      <input type="file" accept="video/*" className="hidden" onChange={e => uploadVideo(e, pkg.id)} />
                    </label>
                    <button onClick={() => editPkg(pkg)} className="text-purple-400 hover:text-white transition-colors">
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button onClick={() => deletePackage(pkg.id)} className="text-purple-400 hover:text-red-400 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Users */}
        {tab === 'users' && (
          <div>
            <h2 className="font-display font-bold text-white mb-4">Usuários ({users.length})</h2>
            <div className="space-y-2">
              {users.length === 0 && <p className="text-purple-500 text-sm">Nenhum usuário cadastrado ainda.</p>}
              {users.map(user => (
                <div key={user.id} className="glass border border-purple-700/30 rounded-2xl p-4 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                    {(user.name || user.email || 'U')[0].toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-white text-sm font-medium truncate">{user.name || 'Sem nome'}</div>
                    <div className="text-purple-400 text-xs truncate">{user.email}</div>
                  </div>
                  {user.is_admin && <span className="text-xs bg-purple-600/30 text-purple-300 border border-purple-600/40 px-2 py-0.5 rounded-full">Admin</span>}
                  {/* Grant access dropdown */}
                  <select
                    onChange={e => { if (e.target.value) { grantAccess(user.id, e.target.value); e.target.value = '' } }}
                    className="text-xs bg-purple-900/40 border border-purple-700/40 rounded-lg px-2 py-1.5 text-purple-300 focus:outline-none"
                    defaultValue=""
                  >
                    <option value="" disabled>Liberar acesso...</option>
                    {packages.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sales */}
        {tab === 'sales' && (
          <div>
            <h2 className="font-display font-bold text-white mb-4">Vendas ({sales.length})</h2>
            <div className="space-y-2">
              {sales.length === 0 && <p className="text-purple-500 text-sm">Nenhuma venda registrada.</p>}
              {sales.map((sale, i) => (
                <div key={i} className="glass border border-purple-700/30 rounded-2xl p-4 flex items-center gap-3">
                  <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${sale.status === 'active' ? 'bg-emerald-400' : 'bg-yellow-400'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-white text-sm font-medium truncate">{sale.packages?.name || 'Pacote'}</div>
                    <div className="text-purple-400 text-xs">{sale.profiles?.name || sale.profiles?.email || 'Usuário'}</div>
                  </div>
                  <div className="text-emerald-400 font-mono font-bold text-sm">R$ {(sale.amount || 0).toFixed(2)}</div>
                  <div className={`text-xs px-2 py-0.5 rounded-full border ${sale.status === 'active' ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' : 'bg-yellow-500/10 text-yellow-300 border-yellow-500/30'}`}>
                    {sale.status === 'active' ? 'Ativo' : sale.status}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Comments */}
        {tab === 'comments' && (
          <div>
            <h2 className="font-display font-bold text-white mb-4">Comentários ({comments.length})</h2>
            <div className="space-y-2">
              {comments.length === 0 && <p className="text-purple-500 text-sm">Nenhum comentário ainda.</p>}
              {comments.map(comment => (
                <div key={comment.id} className="glass border border-purple-700/30 rounded-2xl p-4 flex gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-white text-sm font-medium">{comment.profiles?.name || 'Aluna'}</span>
                      <span className="text-purple-500 text-xs">em</span>
                      <span className="text-purple-300 text-xs">{comment.packages?.name}</span>
                    </div>
                    <p className="text-purple-300 text-sm">{comment.text}</p>
                  </div>
                  <button onClick={() => deleteComment(comment.id)} className="text-purple-500 hover:text-red-400 transition-colors flex-shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
