import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useStore } from '../store/useStore'
import { DEMO_PACKAGES } from '../lib/demoData'
import toast from 'react-hot-toast'
import { CreditCard, QrCode, Shield, ChevronLeft, Check, Zap, Copy } from 'lucide-react'

const STRIPE_PK = import.meta.env.VITE_STRIPE_PUBLIC_KEY
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || ''

export default function Checkout() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, setPurchases, purchases } = useStore()
  const [pkg, setPkg] = useState(null)
  const [payMethod, setPayMethod] = useState('pix')
  const [loading, setLoading] = useState(false)
  const [pixCode, setPixCode] = useState(null)
  const [pixCopied, setPixCopied] = useState(false)
  const [paymentStatus, setPaymentStatus] = useState(null) // null | 'pending' | 'success'

  // Card fields
  const [cardNumber, setCardNumber] = useState('')
  const [cardName, setCardName] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvv, setCvv] = useState('')

  useEffect(() => { loadPackage() }, [id])

  async function loadPackage() {
    try {
      const { data } = await supabase.from('packages').select('*').eq('id', id).single()
      setPkg(data || DEMO_PACKAGES.find(p => p.id === id) || DEMO_PACKAGES[0])
    } catch {
      setPkg(DEMO_PACKAGES.find(p => p.id === id) || DEMO_PACKAGES[0])
    }
  }

  const finalPrice = pkg ? (pkg.discount ? pkg.price * (1 - pkg.discount / 100) : pkg.price) : 0

  async function grantAccess() {
    const { error } = await supabase.from('purchases').insert({
      user_id: user.id,
      package_id: id,
      status: 'active',
      payment_method: payMethod,
      amount: finalPrice,
    })
    if (!error) {
      setPurchases([...purchases, { user_id: user.id, package_id: id, status: 'active' }])
    }
  }

  async function handlePix() {
    setLoading(true)
    try {
      // Try real backend
      if (BACKEND_URL) {
        const res = await fetch(`${BACKEND_URL}/api/create-pix`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ packageId: id, userId: user.id, amount: finalPrice }),
        })
        const data = await res.json()
        setPixCode(data.qr_code || data.pix_code)
        setPaymentStatus('pending')
        // Poll for payment
        pollPayment(data.payment_id)
      } else {
        // Demo PIX
        const demoCode = `00020126360014BR.GOV.BCB.PIX0114+5544999999999520400005303986540${finalPrice.toFixed(2)}5802BR5913LARISSA BEATRIZ6009SAO PAULO62070503***6304DEMO`
        setPixCode(demoCode)
        setPaymentStatus('pending')
        // Simulate payment after 5s in demo
        setTimeout(async () => {
          await grantAccess()
          setPaymentStatus('success')
          setTimeout(() => navigate(`/pacote/${id}`), 2000)
        }, 5000)
      }
    } catch (err) {
      toast.error('Erro ao gerar PIX')
    } finally {
      setLoading(false)
    }
  }

  async function pollPayment(paymentId) {
    let attempts = 0
    const interval = setInterval(async () => {
      attempts++
      if (attempts > 60) { clearInterval(interval); return }
      try {
        const res = await fetch(`${BACKEND_URL}/api/payment-status/${paymentId}`)
        const data = await res.json()
        if (data.status === 'approved') {
          clearInterval(interval)
          await grantAccess()
          setPaymentStatus('success')
          setTimeout(() => navigate(`/pacote/${id}`), 2000)
        }
      } catch {}
    }, 3000)
  }

  async function handleCard(e) {
    e.preventDefault()
    setLoading(true)
    try {
      if (BACKEND_URL && STRIPE_PK) {
        const res = await fetch(`${BACKEND_URL}/api/create-payment-intent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ packageId: id, userId: user.id, amount: finalPrice }),
        })
        const { clientSecret } = await res.json()
        const { loadStripe } = await import('@stripe/stripe-js')
        const stripe = await loadStripe(STRIPE_PK)
        const { error } = await stripe.confirmCardPayment(clientSecret, {
          payment_method: { card: { number: cardNumber, exp_month: cardExpiry.split('/')[0], exp_year: cardExpiry.split('/')[1], cvc: cardCvv }, billing_details: { name: cardName } }
        })
        if (error) throw error
      } else {
        // Demo mode
        await new Promise(r => setTimeout(r, 1500))
      }
      await grantAccess()
      setPaymentStatus('success')
      toast.success('Pagamento aprovado! 🎉')
      setTimeout(() => navigate(`/pacote/${id}`), 2000)
    } catch (err) {
      toast.error(err.message || 'Erro no pagamento')
    } finally {
      setLoading(false)
    }
  }

  function copyPix() {
    if (pixCode) {
      navigator.clipboard.writeText(pixCode)
      setPixCopied(true)
      setTimeout(() => setPixCopied(false), 2000)
      toast.success('Código PIX copiado!')
    }
  }

  function formatCard(v) {
    return v.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim().slice(0, 19)
  }
  function formatExpiry(v) {
    return v.replace(/\D/g, '').replace(/^(\d{2})/, '$1/').slice(0, 5)
  }

  if (paymentStatus === 'success') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <div className="w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center mx-auto mb-6">
            <Check className="w-10 h-10 text-emerald-400" />
          </div>
          <h2 className="font-display font-bold text-2xl text-white mb-2">Pagamento aprovado!</h2>
          <p className="text-purple-300">Seu acesso foi liberado. Redirecionando...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-lg mx-auto">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-purple-400 hover:text-white transition-colors mb-6">
          <ChevronLeft className="w-4 h-4" />Voltar
        </button>

        <h1 className="font-display font-bold text-2xl text-white mb-6">Finalizar compra</h1>

        {/* Order summary */}
        {pkg && (
          <div className="glass border border-purple-700/30 rounded-2xl p-4 mb-6 flex items-center gap-3">
            <img src={pkg.thumbnail} alt={pkg.name} className="w-16 h-12 object-cover rounded-xl" />
            <div className="flex-1">
              <div className="text-white font-semibold text-sm">{pkg.name}</div>
              <div className="text-purple-400 text-xs">{pkg.videos_count || 10} vídeos · Acesso vitalício</div>
            </div>
            <div className="text-right">
              {pkg.discount > 0 && <div className="text-purple-500 text-xs line-through">R$ {pkg.price?.toFixed(2).replace('.', ',')}</div>}
              <div className="text-white font-bold">R$ {finalPrice.toFixed(2).replace('.', ',')}</div>
            </div>
          </div>
        )}

        {/* Payment method tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setPayMethod('pix')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all ${payMethod === 'pix' ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white' : 'glass border border-purple-700/30 text-purple-300'}`}
          >
            <QrCode className="w-4 h-4" />PIX
          </button>
          <button
            onClick={() => setPayMethod('card')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all ${payMethod === 'card' ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white' : 'glass border border-purple-700/30 text-purple-300'}`}
          >
            <CreditCard className="w-4 h-4" />Cartão
          </button>
        </div>

        {/* PIX */}
        {payMethod === 'pix' && (
          <div className="glass border border-purple-700/30 rounded-2xl p-6">
            {!pixCode ? (
              <>
                <div className="text-center mb-6">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 flex items-center justify-center mx-auto mb-3">
                    <QrCode className="w-8 h-8 text-emerald-400" />
                  </div>
                  <h3 className="text-white font-bold text-lg">Pagar com PIX</h3>
                  <p className="text-purple-400 text-sm mt-1">Instantâneo • Seguro • Sem taxas</p>
                </div>
                <div className="space-y-2 mb-6 text-sm text-purple-300">
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" />Aprovação instantânea</div>
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" />Acesso liberado automaticamente</div>
                  <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" />Disponível 24h por dia</div>
                </div>
                <button
                  onClick={handlePix}
                  disabled={loading}
                  className="w-full bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><QrCode className="w-5 h-5" />Gerar QR Code PIX</>}
                </button>
              </>
            ) : (
              <div className="text-center">
                <h3 className="text-white font-bold mb-4">Escaneie o QR Code</h3>
                {/* QR Code placeholder */}
                <div className="w-48 h-48 bg-white rounded-xl mx-auto mb-4 flex items-center justify-center">
                  <div className="text-black text-xs text-center p-4">
                    <QrCode className="w-20 h-20 mx-auto mb-2" />
                    <span className="font-mono text-xs break-all">{pixCode.slice(0, 30)}...</span>
                  </div>
                </div>
                <p className="text-purple-400 text-sm mb-4">Ou copie o código abaixo:</p>
                <div className="bg-purple-900/40 rounded-xl p-3 mb-4 flex items-center gap-2">
                  <span className="text-purple-300 text-xs font-mono flex-1 truncate">{pixCode.slice(0, 40)}...</span>
                  <button onClick={copyPix} className="text-purple-400 hover:text-white transition-colors flex-shrink-0">
                    {pixCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
                <div className="flex items-center gap-2 justify-center text-purple-400 text-sm">
                  <div className="w-3 h-3 rounded-full bg-yellow-400 animate-pulse" />
                  Aguardando pagamento...
                </div>
                <p className="text-purple-500 text-xs mt-2">O acesso é liberado automaticamente após confirmação</p>
              </div>
            )}
          </div>
        )}

        {/* Card */}
        {payMethod === 'card' && (
          <form onSubmit={handleCard} className="glass border border-purple-700/30 rounded-2xl p-6 space-y-4">
            <div>
              <label className="text-purple-300 text-xs font-medium mb-1.5 block">Número do cartão</label>
              <input
                value={cardNumber}
                onChange={e => setCardNumber(formatCard(e.target.value))}
                placeholder="0000 0000 0000 0000"
                maxLength={19}
                required
                className="w-full bg-purple-900/40 border border-purple-700/40 rounded-xl px-4 py-3 text-white placeholder-purple-500 text-sm focus:outline-none focus:border-purple-400 transition-colors font-mono"
              />
            </div>
            <div>
              <label className="text-purple-300 text-xs font-medium mb-1.5 block">Nome no cartão</label>
              <input
                value={cardName}
                onChange={e => setCardName(e.target.value.toUpperCase())}
                placeholder="NOME SOBRENOME"
                required
                className="w-full bg-purple-900/40 border border-purple-700/40 rounded-xl px-4 py-3 text-white placeholder-purple-500 text-sm focus:outline-none focus:border-purple-400 transition-colors"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-purple-300 text-xs font-medium mb-1.5 block">Validade</label>
                <input
                  value={cardExpiry}
                  onChange={e => setCardExpiry(formatExpiry(e.target.value))}
                  placeholder="MM/AA"
                  maxLength={5}
                  required
                  className="w-full bg-purple-900/40 border border-purple-700/40 rounded-xl px-4 py-3 text-white placeholder-purple-500 text-sm focus:outline-none focus:border-purple-400 transition-colors font-mono"
                />
              </div>
              <div>
                <label className="text-purple-300 text-xs font-medium mb-1.5 block">CVV</label>
                <input
                  value={cardCvv}
                  onChange={e => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="000"
                  maxLength={4}
                  required
                  className="w-full bg-purple-900/40 border border-purple-700/40 rounded-xl px-4 py-3 text-white placeholder-purple-500 text-sm focus:outline-none focus:border-purple-400 transition-colors font-mono"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 hover:opacity-90 transition-all disabled:opacity-60 mt-2"
            >
              {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Zap className="w-5 h-5" />Pagar R$ {finalPrice.toFixed(2).replace('.', ',')}</>}
            </button>
          </form>
        )}

        {/* Security badges */}
        <div className="flex items-center justify-center gap-4 mt-6 text-purple-500 text-xs">
          <div className="flex items-center gap-1"><Shield className="w-3.5 h-3.5" />Pagamento seguro</div>
          <span>·</span>
          <div>SSL 256-bit</div>
          <span>·</span>
          <div>PCI DSS</div>
        </div>
      </div>
    </div>
  )
}
