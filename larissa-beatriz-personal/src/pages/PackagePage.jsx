import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useStore } from '../store/useStore'
import { DEMO_PACKAGES, DEMO_VIDEOS } from '../lib/demoData'
import { Star, Play, Lock, Clock, Zap, ChevronLeft, MessageCircle } from 'lucide-react'
import toast from 'react-hot-toast'

export default function PackagePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, hasPurchased } = useStore()
  const [pkg, setPkg] = useState(null)
  const [videos, setVideos] = useState([])
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [newComment, setNewComment] = useState('')
  const [rating, setRating] = useState(5)
  const [submittingComment, setSubmittingComment] = useState(false)

  const purchased = hasPurchased(id)
  const finalPrice = pkg ? (pkg.discount ? pkg.price * (1 - pkg.discount / 100) : pkg.price) : 0

  useEffect(() => {
    loadData()
  }, [id])

  async function loadData() {
    setLoading(true)
    try {
      const { data: pkgData } = await supabase.from('packages').select('*').eq('id', id).single()
      const { data: videosData } = await supabase.from('videos').select('*').eq('package_id', id).order('order')
      const { data: commentsData } = await supabase
        .from('comments')
        .select('*, profiles(name)')
        .eq('package_id', id)
        .order('created_at', { ascending: false })

      setPkg(pkgData || DEMO_PACKAGES.find(p => p.id === id) || DEMO_PACKAGES[0])
      setVideos(videosData || DEMO_VIDEOS)
      setComments(commentsData || [])
    } catch {
      setPkg(DEMO_PACKAGES.find(p => p.id === id) || DEMO_PACKAGES[0])
      setVideos(DEMO_VIDEOS)
    } finally {
      setLoading(false)
    }
  }

  async function submitComment(e) {
    e.preventDefault()
    if (!user) { toast.error('Faça login para comentar'); return }
    if (!purchased) { toast.error('Compre o pacote para comentar'); return }
    setSubmittingComment(true)
    try {
      const { error } = await supabase.from('comments').insert({
        user_id: user.id,
        package_id: id,
        text: newComment,
        rating,
      })
      if (error) throw error
      toast.success('Avaliação enviada! 💜')
      setNewComment('')
      loadData()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSubmittingComment(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!pkg) return <div className="text-center py-20 text-purple-400">Pacote não encontrado</div>

  return (
    <div className="min-h-screen pb-20">
      {/* Header image */}
      <div className="relative h-64 sm:h-80 overflow-hidden">
        <img src={pkg.thumbnail} alt={pkg.name} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-purple-950 via-purple-950/40 to-transparent" />
        <button onClick={() => navigate(-1)} className="absolute top-4 left-4 glass border border-purple-700/30 rounded-full p-2 text-white hover:bg-purple-700/30 transition-colors">
          <ChevronLeft className="w-5 h-5" />
        </button>
      </div>

      <div className="max-w-2xl mx-auto px-4 -mt-16 relative z-10">
        {/* Package info */}
        <div className="glass border border-purple-700/30 rounded-3xl p-6 mb-6">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h1 className="font-display font-bold text-2xl text-white">{pkg.name}</h1>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex">
                  {Array(5).fill(0).map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-yellow-400" fill="#facc15" />
                  ))}
                </div>
                <span className="text-purple-400 text-sm">({pkg.reviews_count || comments.length} avaliações)</span>
              </div>
            </div>
            <div className="text-right">
              {pkg.discount > 0 && (
                <div className="text-purple-500 text-sm line-through">R$ {pkg.price?.toFixed(2).replace('.', ',')}</div>
              )}
              <div className="text-white font-bold text-2xl">R$ {finalPrice.toFixed(2).replace('.', ',')}</div>
              {pkg.discount > 0 && (
                <div className="bg-pink-500/20 text-pink-300 text-xs font-semibold px-2 py-0.5 rounded-full border border-pink-500/30 inline-block">
                  -{pkg.discount}% OFF
                </div>
              )}
            </div>
          </div>

          <p className="text-purple-300 text-sm leading-relaxed mb-4">{pkg.description}</p>

          <div className="flex items-center gap-4 text-sm text-purple-400 mb-6">
            <div className="flex items-center gap-1"><Play className="w-4 h-4" />{videos.length} vídeos</div>
            <div className="flex items-center gap-1"><Clock className="w-4 h-4" />Acesso vitalício</div>
          </div>

          {purchased ? (
            <Link
              to={`/assistir/${id}/${videos[0]?.id || 'v1'}`}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:opacity-90 transition-all glow-purple text-base"
            >
              <Play className="w-5 h-5" fill="white" />
              Assistir agora
            </Link>
          ) : (
            <div className="space-y-3">
              <Link
                to={user ? `/checkout/${id}` : '/login'}
                className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:opacity-90 transition-all glow-purple text-base"
              >
                <Zap className="w-5 h-5" />
                Comprar agora — R$ {finalPrice.toFixed(2).replace('.', ',')}
              </Link>
              <p className="text-center text-purple-500 text-xs">✓ Pagamento seguro ✓ Acesso imediato ✓ Suporte dedicado</p>
            </div>
          )}
        </div>

        {/* Video list */}
        <div className="glass border border-purple-700/30 rounded-3xl p-6 mb-6">
          <h2 className="font-display font-bold text-lg text-white mb-4 flex items-center gap-2">
            <Play className="w-5 h-5 text-purple-400" />
            Conteúdo do pacote
          </h2>
          <div className="space-y-2">
            {videos.map((video, index) => {
              const canWatch = purchased || video.preview
              return (
                <div
                  key={video.id}
                  onClick={() => canWatch && navigate(`/assistir/${id}/${video.id}`)}
                  className={`flex items-center gap-3 p-3 rounded-xl transition-all ${canWatch ? 'hover:bg-purple-800/30 cursor-pointer' : 'opacity-60 cursor-not-allowed'}`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${canWatch ? 'bg-purple-600/40' : 'bg-purple-900/40'}`}>
                    {canWatch ? (
                      <Play className="w-3.5 h-3.5 text-purple-300" fill="currentColor" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-purple-500" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-white font-medium truncate">{video.title}</div>
                    {video.duration && <div className="text-xs text-purple-400">{video.duration}</div>}
                  </div>
                  <div className="flex items-center gap-2">
                    {video.preview && !purchased && (
                      <span className="bg-emerald-500/20 text-emerald-300 text-xs px-2 py-0.5 rounded-full border border-emerald-500/30">
                        Preview
                      </span>
                    )}
                    <span className="text-purple-500 text-xs">#{String(index + 1).padStart(2, '0')}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Comments */}
        <div className="glass border border-purple-700/30 rounded-3xl p-6">
          <h2 className="font-display font-bold text-lg text-white mb-4 flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-purple-400" />
            Avaliações ({comments.length})
          </h2>

          {purchased && (
            <form onSubmit={submitComment} className="mb-6">
              <div className="flex gap-2 mb-3">
                {Array(5).fill(0).map((_, i) => (
                  <button key={i} type="button" onClick={() => setRating(i + 1)}>
                    <Star className={`w-6 h-6 ${i < rating ? 'text-yellow-400' : 'text-purple-700'}`} fill={i < rating ? '#facc15' : 'transparent'} />
                  </button>
                ))}
              </div>
              <textarea
                value={newComment}
                onChange={e => setNewComment(e.target.value)}
                placeholder="Conte sua experiência..."
                required
                rows={3}
                className="w-full bg-purple-900/40 border border-purple-700/40 rounded-xl px-4 py-3 text-white placeholder-purple-500 text-sm focus:outline-none focus:border-purple-400 transition-colors resize-none mb-3"
              />
              <button
                type="submit"
                disabled={submittingComment}
                className="bg-gradient-to-r from-purple-600 to-pink-500 text-white font-semibold px-6 py-2.5 rounded-xl text-sm hover:opacity-90 transition-opacity disabled:opacity-60"
              >
                {submittingComment ? 'Enviando...' : 'Enviar avaliação'}
              </button>
            </form>
          )}

          <div className="space-y-4">
            {comments.length === 0 && (
              <p className="text-purple-500 text-sm text-center py-4">Seja a primeira a avaliar! 💜</p>
            )}
            {comments.map(comment => (
              <div key={comment.id} className="border-b border-purple-800/30 pb-4 last:border-0 last:pb-0">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xs font-bold">
                    {comment.profiles?.name?.[0] || 'A'}
                  </div>
                  <div>
                    <div className="text-white text-sm font-medium">{comment.profiles?.name || 'Aluna'}</div>
                    <div className="flex">
                      {Array(comment.rating || 5).fill(0).map((_, i) => (
                        <Star key={i} className="w-3 h-3 text-yellow-400" fill="#facc15" />
                      ))}
                    </div>
                  </div>
                </div>
                <p className="text-purple-300 text-sm">{comment.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
