import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import { Zap, Eye, EyeOff, Mail, Lock, User } from 'lucide-react'

export default function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function handleRegister(e) {
    e.preventDefault()
    if (password.length < 6) {
      toast.error('A senha deve ter pelo menos 6 caracteres')
      return
    }
    setLoading(true)
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name } }
      })
      if (error) throw error

      // Create profile
      if (data.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          email,
          name,
          is_admin: false,
        })
      }

      toast.success('Conta criada! Bem-vinda 💜')
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.message || 'Erro ao criar conta')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 right-1/4 w-64 h-64 rounded-full bg-purple-600/10 blur-3xl" />
        <div className="absolute bottom-1/3 left-1/4 w-48 h-48 rounded-full bg-pink-500/10 blur-3xl" />
      </div>

      <div className="w-full max-w-sm relative z-10">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center mx-auto mb-4 glow-purple">
            <Zap className="w-7 h-7 text-white" fill="white" />
          </div>
          <h1 className="font-display font-bold text-2xl text-white">Crie sua conta</h1>
          <p className="text-purple-400 text-sm mt-1">Grátis. Acesse em segundos.</p>
        </div>

        <div className="glass border border-purple-700/30 rounded-3xl p-6">
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="text-purple-300 text-xs font-medium mb-1.5 block">Seu nome</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Seu nome completo"
                  required
                  className="w-full bg-purple-900/40 border border-purple-700/40 rounded-xl pl-10 pr-4 py-3 text-white placeholder-purple-500 text-sm focus:outline-none focus:border-purple-400 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="text-purple-300 text-xs font-medium mb-1.5 block">E-mail</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  required
                  className="w-full bg-purple-900/40 border border-purple-700/40 rounded-xl pl-10 pr-4 py-3 text-white placeholder-purple-500 text-sm focus:outline-none focus:border-purple-400 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="text-purple-300 text-xs font-medium mb-1.5 block">Senha</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  required
                  className="w-full bg-purple-900/40 border border-purple-700/40 rounded-xl pl-10 pr-10 py-3 text-white placeholder-purple-500 text-sm focus:outline-none focus:border-purple-400 transition-colors"
                />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-400 hover:text-purple-200">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold py-3.5 rounded-xl hover:opacity-90 transition-all disabled:opacity-60 flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <><Zap className="w-4 h-4" />Criar conta grátis</>
              )}
            </button>
          </form>

          <p className="text-center text-purple-500 text-xs mt-4">
            Ao criar conta, você concorda com nossos termos de uso.
          </p>
        </div>

        <p className="text-center text-purple-400 text-sm mt-6">
          Já tem conta?{' '}
          <Link to="/login" className="text-purple-300 font-semibold hover:text-white transition-colors">
            Entrar
          </Link>
        </p>
      </div>
    </div>
  )
}
