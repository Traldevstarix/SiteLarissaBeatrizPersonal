import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Zap, Star, ChevronRight, Play, Flame, Trophy, Heart, ChevronLeft } from 'lucide-react'
import PackageCard from '../components/ui/PackageCard'
import { CardSkeleton } from '../components/ui/LoadingScreen'
import { supabase } from '../lib/supabase'
import { DEMO_PACKAGES, DEMO_TESTIMONIALS } from '../lib/demoData'

function HorizontalScroll({ children, title, subtitle }) {
  const ref = useRef(null)
  const scroll = (dir) => {
    ref.current?.scrollBy({ left: dir * 260, behavior: 'smooth' })
  }
  return (
    <section className="mb-10">
      <div className="px-4 mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-white text-xl">{title}</h2>
          {subtitle && <p className="text-purple-400 text-sm">{subtitle}</p>}
        </div>
        <div className="flex gap-2">
          <button onClick={() => scroll(-1)} className="w-8 h-8 rounded-full glass border border-purple-700/30 flex items-center justify-center text-purple-300 hover:text-white transition-colors">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button onClick={() => scroll(1)} className="w-8 h-8 rounded-full glass border border-purple-700/30 flex items-center justify-center text-purple-300 hover:text-white transition-colors">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div ref={ref} className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2" style={{ scrollbarWidth: 'none' }}>
        {children}
      </div>
    </section>
  )
}

export default function Home() {
  const [packages, setPackages] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTestimonial, setActiveTestimonial] = useState(0)

  useEffect(() => {
    loadPackages()
    const t = setInterval(() => setActiveTestimonial(p => (p + 1) % DEMO_TESTIMONIALS.length), 4000)
    return () => clearInterval(t)
  }, [])

  async function loadPackages() {
    try {
      const { data, error } = await supabase.from('packages').select('*').order('created_at', { ascending: false })
      if (data && data.length > 0) {
        setPackages(data)
      } else {
        setPackages(DEMO_PACKAGES)
      }
    } catch {
      setPackages(DEMO_PACKAGES)
    } finally {
      setLoading(false)
    }
  }

  const featured = packages.filter(p => p.tag === 'Destaque' || p.category === 'ritbox' || p.tag === 'Mais Vendido').slice(0, 3)
  const promo = packages.filter(p => (p.discount || 0) > 0)
  const bestsellers = [...packages].sort((a, b) => (b.reviews_count || 0) - (a.reviews_count || 0)).slice(0, 4)

  return (
    <div className="min-h-screen">
      {/* HERO */}
      <section className="relative min-h-[85vh] flex items-center overflow-hidden">
        {/* Background mesh */}
        <div className="absolute inset-0 bg-mesh-purple opacity-60" />
        <div className="absolute inset-0" style={{
          background: 'radial-gradient(ellipse at 20% 50%, rgba(123,44,191,0.3) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(255,0,110,0.2) 0%, transparent 50%)'
        }} />
        {/* Animated circles */}
        <div className="absolute top-20 right-10 w-64 h-64 rounded-full bg-purple-600/10 blur-3xl animate-pulse-slow" />
        <div className="absolute bottom-20 left-10 w-48 h-48 rounded-full bg-pink-500/10 blur-3xl animate-float" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 py-24 grid md:grid-cols-2 gap-12 items-center w-full">
          <div className="text-center md:text-left">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 glass border border-purple-500/30 text-purple-200 text-xs font-semibold px-3 py-1.5 rounded-full mb-6">
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              +1.200 alunas transformadas
            </div>

            <h1 className="font-display font-extrabold text-4xl sm:text-5xl md:text-6xl leading-tight text-white mb-4">
              Treine com<br />
              <span className="text-gradient">energia,</span><br />
              no seu ritmo.
            </h1>

            <p className="text-purple-200 text-base sm:text-lg mb-8 max-w-md mx-auto md:mx-0">
              Vídeos de Ritbox, Jump, Danças e muito mais. Treine em casa, quando quiser, do seu jeito. 💜
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center md:justify-start">
              <Link to="/cadastro" className="bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold px-8 py-4 rounded-2xl text-base sm:text-lg hover:opacity-90 transition-all hover:scale-105 glow-purple inline-flex items-center justify-center gap-2">
                <Zap className="w-5 h-5" />
                Começar agora
              </Link>
              <a href="#pacotes" className="glass border border-purple-500/40 text-purple-200 font-semibold px-8 py-4 rounded-2xl text-base inline-flex items-center justify-center gap-2 hover:border-purple-400 transition-colors">
                <Play className="w-4 h-4" />
                Ver pacotes
              </a>
            </div>

            {/* Trust indicators */}
            <div className="flex items-center gap-6 mt-8 justify-center md:justify-start">
              <div className="text-center">
                <div className="font-display font-bold text-white text-xl">65+</div>
                <div className="text-purple-400 text-xs">Vídeos</div>
              </div>
              <div className="w-px h-8 bg-purple-700" />
              <div className="text-center">
                <div className="font-display font-bold text-white text-xl">4.9★</div>
                <div className="text-purple-400 text-xs">Avaliação</div>
              </div>
              <div className="w-px h-8 bg-purple-700" />
              <div className="text-center">
                <div className="font-display font-bold text-white text-xl">1.2k+</div>
                <div className="text-purple-400 text-xs">Alunas</div>
              </div>
            </div>
          </div>

          {/* Hero visual */}
          <div className="hidden md:flex justify-center relative">
            <div className="relative">
              <div className="w-72 h-96 rounded-3xl overflow-hidden glow-purple">
                <img
                  src="https://images.unsplash.com/photo-1518611012118-696072aa579a?w=600&q=80"
                  alt="Larissa Beatriz treino"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-purple-950/60 to-transparent" />
              </div>
              {/* Floating cards */}
              <div className="absolute -left-16 top-12 glass border border-purple-500/30 rounded-2xl p-3 flex items-center gap-2 animate-float">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center">
                  <Flame className="w-4 h-4 text-white" />
                </div>
                <div>
                  <div className="text-white text-xs font-semibold">Ritbox</div>
                  <div className="text-purple-400 text-xs">15 min</div>
                </div>
              </div>
              <div className="absolute -right-12 bottom-20 glass border border-pink-500/30 rounded-2xl p-3 flex items-center gap-2" style={{ animationDelay: '2s' }}>
                <Trophy className="w-5 h-5 text-yellow-400" />
                <div>
                  <div className="text-white text-xs font-semibold">+500 kcal</div>
                  <div className="text-purple-400 text-xs">por aula</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories strip */}
      <section className="py-6 border-y border-purple-800/30 bg-purple-900/10">
        <div className="flex gap-4 overflow-x-auto px-4 scrollbar-hide" style={{ scrollbarWidth: 'none' }}>
          {[
            { icon: '🥊', label: 'Ritbox' },
            { icon: '🎵', label: 'Ritmos' },
            { icon: '⚡', label: 'Jump' },
            { icon: '💃', label: 'Danças' },
            { icon: '🔥', label: 'Dinâmicos' },
          ].map(cat => (
            <div key={cat.label} className="flex-shrink-0 flex flex-col items-center gap-1 glass rounded-2xl px-5 py-3 border border-purple-700/20 hover:border-purple-500/40 cursor-pointer transition-all hover:-translate-y-0.5">
              <span className="text-2xl">{cat.icon}</span>
              <span className="text-purple-200 text-xs font-medium whitespace-nowrap">{cat.label}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="py-8" id="pacotes">
        {/* Highlights */}
        <HorizontalScroll title="🔥 Destaques" subtitle="Os pacotes mais amados">
          {loading
            ? Array(4).fill(0).map((_, i) => <CardSkeleton key={i} size="large" />)
            : (featured.length > 0 ? featured : packages).map(pkg => <PackageCard key={pkg.id} pkg={pkg} size="large" />)
          }
        </HorizontalScroll>

        {/* Promos */}
        {(loading || promo.length > 0) && (
          <HorizontalScroll title="🏷️ Promoções" subtitle="Aproveite os descontos">
            {loading
              ? Array(3).fill(0).map((_, i) => <CardSkeleton key={i} />)
              : promo.map(pkg => <PackageCard key={pkg.id} pkg={pkg} />)
            }
          </HorizontalScroll>
        )}

        {/* Bestsellers */}
        <HorizontalScroll title="⭐ Mais Vendidos" subtitle="Escolha das nossas alunas">
          {loading
            ? Array(4).fill(0).map((_, i) => <CardSkeleton key={i} />)
            : bestsellers.map(pkg => <PackageCard key={pkg.id} pkg={pkg} />)
          }
        </HorizontalScroll>
      </div>

      {/* Testimonials */}
      <section className="py-12 px-4 bg-purple-900/10 border-t border-purple-800/20">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="font-display font-bold text-2xl text-white mb-2">O que dizem nossas alunas 💜</h2>
          <p className="text-purple-400 text-sm mb-8">Resultados reais de mulheres reais</p>

          <div className="glass border border-purple-700/30 rounded-3xl p-6 transition-all duration-500">
            <div className="flex items-center gap-3 mb-4">
              <img
                src={DEMO_TESTIMONIALS[activeTestimonial].avatar}
                alt={DEMO_TESTIMONIALS[activeTestimonial].name}
                className="w-12 h-12 rounded-full border-2 border-purple-500"
              />
              <div className="text-left">
                <div className="text-white font-semibold text-sm">{DEMO_TESTIMONIALS[activeTestimonial].name}</div>
                <div className="text-purple-400 text-xs">{DEMO_TESTIMONIALS[activeTestimonial].package}</div>
              </div>
              <div className="ml-auto flex">
                {Array(5).fill(0).map((_, i) => (
                  <Star key={i} className="w-4 h-4 text-yellow-400" fill="#facc15" />
                ))}
              </div>
            </div>
            <p className="text-purple-200 text-sm leading-relaxed">"{DEMO_TESTIMONIALS[activeTestimonial].text}"</p>
          </div>

          <div className="flex justify-center gap-2 mt-4">
            {DEMO_TESTIMONIALS.map((_, i) => (
              <button
                key={i}
                onClick={() => setActiveTestimonial(i)}
                className={`h-1.5 rounded-full transition-all ${i === activeTestimonial ? 'w-6 bg-purple-400' : 'w-1.5 bg-purple-700'}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 px-4 text-center relative overflow-hidden">
        <div className="absolute inset-0" style={{
          background: 'radial-gradient(ellipse at 50% 50%, rgba(123,44,191,0.2) 0%, transparent 70%)'
        }} />
        <div className="relative z-10 max-w-lg mx-auto">
          <Heart className="w-10 h-10 text-pink-400 mx-auto mb-4 animate-pulse" />
          <h2 className="font-display font-extrabold text-3xl text-white mb-3">
            Pronta para <span className="text-gradient">transformar</span> seu corpo?
          </h2>
          <p className="text-purple-300 mb-8">Junte-se a mais de 1.200 mulheres que já mudaram sua vida com nossas aulas.</p>
          <Link to="/cadastro" className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold px-10 py-4 rounded-2xl text-lg hover:opacity-90 transition-all hover:scale-105 glow-purple">
            <Zap className="w-5 h-5" />
            Quero começar agora!
          </Link>
          <p className="text-purple-500 text-xs mt-4">✓ Acesso imediato após pagamento ✓ Suporte dedicado</p>
        </div>
      </section>
    </div>
  )
}
