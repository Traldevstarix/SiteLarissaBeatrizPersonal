import React from 'react'

export function CardSkeleton({ size = 'normal' }) {
  return (
    <div className={`rounded-2xl overflow-hidden glass ${size === 'large' ? 'min-w-[300px]' : 'min-w-[220px]'}`}>
      <div className={`skeleton ${size === 'large' ? 'h-48' : 'h-36'}`} />
      <div className="p-3 space-y-2">
        <div className="skeleton h-4 rounded-full w-3/4" />
        {size === 'large' && <div className="skeleton h-3 rounded-full w-full" />}
        <div className="skeleton h-3 rounded-full w-1/2" />
        <div className="flex justify-between items-center mt-2">
          <div className="skeleton h-4 rounded-full w-1/4" />
          <div className="skeleton h-7 rounded-full w-16" />
        </div>
      </div>
    </div>
  )
}

export function TextSkeleton({ lines = 3 }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className={`skeleton h-4 rounded-full ${i === lines - 1 ? 'w-2/3' : 'w-full'}`} />
      ))}
    </div>
  )
}

export default function LoadingScreen() {
  return (
    <div className="min-h-screen bg-purple-950 flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-400 to-pink-500 animate-pulse" />
        <div className="text-purple-300 font-display">Carregando...</div>
      </div>
    </div>
  )
}
