import React from 'react'
import { Link } from 'react-router-dom'
import { Star, Play, Clock, Zap } from 'lucide-react'

const TAG_STYLES = {
  gold: 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30',
  pink: 'bg-pink-500/20 text-pink-300 border border-pink-500/30',
  purple: 'bg-purple-500/20 text-purple-300 border border-purple-500/30',
  green: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
}

export default function PackageCard({ pkg, size = 'normal' }) {
  const finalPrice = pkg.discount
    ? pkg.price * (1 - pkg.discount / 100)
    : pkg.price

  const isLarge = size === 'large'

  return (
    <Link
      to={`/pacote/${pkg.id}`}
      className={`group relative block rounded-2xl overflow-hidden glass border border-purple-700/20 hover:border-purple-500/40 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-purple-900/30 ${isLarge ? 'min-w-[300px]' : 'min-w-[220px]'}`}
    >
      {/* Thumbnail */}
      <div className={`relative overflow-hidden ${isLarge ? 'h-48' : 'h-36'}`}>
        <img
          src={pkg.thumbnail}
          alt={pkg.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-purple-950 via-transparent to-transparent" />

        {/* Play button */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30">
            <Play className="w-5 h-5 text-white ml-0.5" fill="white" />
          </div>
        </div>

        {/* Tag */}
        {pkg.tag && (
          <div className={`absolute top-2 left-2 text-xs font-semibold px-2 py-0.5 rounded-full ${TAG_STYLES[pkg.tag_color] || TAG_STYLES.purple}`}>
            {pkg.tag}
          </div>
        )}

        {/* Discount badge */}
        {pkg.discount > 0 && (
          <div className="absolute top-2 right-2 bg-pink-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
            -{pkg.discount}%
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-3">
        <h3 className={`font-display font-bold text-white mb-1 line-clamp-1 ${isLarge ? 'text-base' : 'text-sm'}`}>
          {pkg.name}
        </h3>

        {isLarge && (
          <p className="text-purple-300 text-xs mb-2 line-clamp-2">{pkg.description}</p>
        )}

        <div className="flex items-center gap-2 mb-2">
          <div className="flex items-center gap-0.5">
            <Star className="w-3 h-3 text-yellow-400" fill="#facc15" />
            <span className="text-yellow-300 text-xs font-medium">{pkg.rating}</span>
          </div>
          <span className="text-purple-400 text-xs">({pkg.reviews_count})</span>
          <span className="text-purple-500">·</span>
          <Clock className="w-3 h-3 text-purple-400" />
          <span className="text-purple-400 text-xs">{pkg.videos_count} vídeos</span>
        </div>

        <div className="flex items-center justify-between">
          <div>
            {pkg.discount > 0 && (
              <span className="text-purple-500 text-xs line-through mr-1">
                R$ {pkg.price.toFixed(2).replace('.', ',')}
              </span>
            )}
            <span className="text-white font-bold text-sm">
              R$ {finalPrice.toFixed(2).replace('.', ',')}
            </span>
          </div>
          <div className="bg-gradient-to-r from-purple-600 to-pink-500 text-white text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-1 group-hover:scale-105 transition-transform">
            <Zap className="w-3 h-3" />
            Ver
          </div>
        </div>
      </div>
    </Link>
  )
}
