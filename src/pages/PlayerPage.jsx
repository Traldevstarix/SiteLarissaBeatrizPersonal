import React, { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useStore } from '../store/useStore'
import { DEMO_PACKAGES, DEMO_VIDEOS } from '../lib/demoData'
import Hls from 'hls.js'
import {
  Play, Pause, Volume2, VolumeX, Maximize, Minimize,
  ChevronLeft, ChevronRight, SkipBack, SkipForward,
  Settings, List, X, Check
} from 'lucide-react'

export default function PlayerPage() {
  const { packageId, videoId } = useParams()
  const navigate = useNavigate()
  const { hasPurchased, updateProgress, getProgress } = useStore()
  const videoRef = useRef(null)
  const hlsRef = useRef(null)
  const progressBarRef = useRef(null)
  const hideControlsTimer = useRef(null)

  const [videos, setVideos] = useState([])
  const [currentVideo, setCurrentVideo] = useState(null)
  const [pkg, setPkg] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(1)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [fullscreen, setFullscreen] = useState(false)
  const [showControls, setShowControls] = useState(true)
  const [showPlaylist, setShowPlaylist] = useState(false)
  const [loading, setLoading] = useState(true)
  const [quality, setQuality] = useState('auto')

  const purchased = hasPurchased(packageId)

  useEffect(() => {
    if (!purchased) { navigate(`/pacote/${packageId}`); return }
    loadData()
  }, [packageId, videoId])

  async function loadData() {
    try {
      const { data: pkgData } = await supabase.from('packages').select('*').eq('id', packageId).single()
      const { data: vidsData } = await supabase.from('videos').select('*').eq('package_id', packageId).order('order')
      const { data: vidData } = await supabase.from('videos').select('*').eq('id', videoId).single()
      setPkg(pkgData || DEMO_PACKAGES.find(p => p.id === packageId) || DEMO_PACKAGES[0])
      setVideos(vidsData || DEMO_VIDEOS)
      setCurrentVideo(vidData || DEMO_VIDEOS.find(v => v.id === videoId) || DEMO_VIDEOS[0])
    } catch {
      setPkg(DEMO_PACKAGES.find(p => p.id === packageId) || DEMO_PACKAGES[0])
      setVideos(DEMO_VIDEOS)
      setCurrentVideo(DEMO_VIDEOS.find(v => v.id === videoId) || DEMO_VIDEOS[0])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!currentVideo?.url || !videoRef.current) return
    const video = videoRef.current
    const savedTime = getProgress(currentVideo.id)

    // Destroy previous HLS instance
    if (hlsRef.current) { hlsRef.current.destroy(); hlsRef.current = null }

    const isHLS = currentVideo.url.includes('.m3u8')
    if (isHLS && Hls.isSupported()) {
      const hls = new Hls({ autoStartLoad: true, startLevel: -1 })
      hls.loadSource(currentVideo.url)
      hls.attachMedia(video)
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (savedTime > 0) video.currentTime = savedTime
        video.play().catch(() => {})
      })
      hlsRef.current = hls
    } else {
      video.src = currentVideo.url
      video.load()
      video.addEventListener('loadeddata', () => {
        if (savedTime > 0) video.currentTime = savedTime
        video.play().catch(() => {})
      }, { once: true })
    }

    // Demo video fallback
    if (!currentVideo.url) {
      video.src = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
      video.load()
    }
  }, [currentVideo])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const onTimeUpdate = () => {
      setCurrentTime(video.currentTime)
      if (Math.floor(video.currentTime) % 5 === 0 && currentVideo) {
        updateProgress(currentVideo.id, Math.floor(video.currentTime))
      }
    }
    const onDurationChange = () => setDuration(video.duration)
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    const onEnded = () => { setPlaying(false); autoplayNext() }
    const onWaiting = () => setLoading(true)
    const onCanPlay = () => setLoading(false)

    video.addEventListener('timeupdate', onTimeUpdate)
    video.addEventListener('durationchange', onDurationChange)
    video.addEventListener('play', onPlay)
    video.addEventListener('pause', onPause)
    video.addEventListener('ended', onEnded)
    video.addEventListener('waiting', onWaiting)
    video.addEventListener('canplay', onCanPlay)

    return () => {
      video.removeEventListener('timeupdate', onTimeUpdate)
      video.removeEventListener('durationchange', onDurationChange)
      video.removeEventListener('play', onPlay)
      video.removeEventListener('pause', onPause)
      video.removeEventListener('ended', onEnded)
      video.removeEventListener('waiting', onWaiting)
      video.removeEventListener('canplay', onCanPlay)
    }
  }, [currentVideo])

  function autoplayNext() {
    const idx = videos.findIndex(v => v.id === currentVideo?.id)
    if (idx < videos.length - 1) {
      const next = videos[idx + 1]
      navigate(`/assistir/${packageId}/${next.id}`)
    }
  }

  function togglePlay() {
    const video = videoRef.current
    if (!video) return
    playing ? video.pause() : video.play()
  }

  function seek(e) {
    const video = videoRef.current
    if (!video || !progressBarRef.current) return
    const rect = progressBarRef.current.getBoundingClientRect()
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    video.currentTime = pct * duration
  }

  function toggleMute() {
    const video = videoRef.current
    if (!video) return
    video.muted = !muted
    setMuted(!muted)
  }

  function changeVolume(e) {
    const v = parseFloat(e.target.value)
    setVolume(v)
    if (videoRef.current) { videoRef.current.volume = v; videoRef.current.muted = v === 0 }
    setMuted(v === 0)
  }

  function skip(sec) {
    const video = videoRef.current
    if (!video) return
    video.currentTime = Math.max(0, Math.min(duration, video.currentTime + sec))
  }

  function toggleFullscreen() {
    const el = document.getElementById('player-container')
    if (!document.fullscreenElement) {
      el?.requestFullscreen()
      setFullscreen(true)
    } else {
      document.exitFullscreen()
      setFullscreen(false)
    }
  }

  function handleMouseMove() {
    setShowControls(true)
    clearTimeout(hideControlsTimer.current)
    hideControlsTimer.current = setTimeout(() => { if (playing) setShowControls(false) }, 3000)
  }

  function formatTime(s) {
    if (!s || isNaN(s)) return '0:00'
    const m = Math.floor(s / 60)
    const sec = Math.floor(s % 60)
    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  const currentIdx = videos.findIndex(v => v.id === currentVideo?.id)
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0

  return (
    <div className="min-h-screen bg-black flex flex-col">
      {/* Top bar */}
      <div className={`flex items-center gap-3 px-4 py-3 bg-gradient-to-b from-black/80 to-transparent absolute top-0 left-0 right-0 z-20 transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0'}`}>
        <button onClick={() => navigate(`/pacote/${packageId}`)} className="text-white/80 hover:text-white transition-colors">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div className="flex-1 min-w-0">
          <div className="text-white font-semibold text-sm truncate">{currentVideo?.title}</div>
          <div className="text-white/50 text-xs truncate">{pkg?.name}</div>
        </div>
        <button onClick={() => setShowPlaylist(!showPlaylist)} className="text-white/80 hover:text-white transition-colors">
          <List className="w-5 h-5" />
        </button>
      </div>

      {/* Player */}
      <div
        id="player-container"
        className="relative flex-1 bg-black flex items-center justify-center"
        onMouseMove={handleMouseMove}
        onTouchStart={handleMouseMove}
        onClick={togglePlay}
      >
        {/* Demo notice if no real URL */}
        {!currentVideo?.url && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 bg-purple-900/80 text-purple-200 text-xs px-3 py-1.5 rounded-full border border-purple-600/40">
            Demo — Conecte o Supabase para vídeos reais
          </div>
        )}

        <video
          ref={videoRef}
          className="w-full max-h-screen object-contain"
          playsInline
          preload="auto"
          poster={pkg?.thumbnail}
        >
          <source src="https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4" type="video/mp4" />
        </video>

        {/* Buffering spinner */}
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-12 h-12 border-3 border-white/20 border-t-white rounded-full animate-spin" />
          </div>
        )}

        {/* Center play/pause indicator */}
        <div className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0'}`}>
          {!playing && (
            <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30">
              <Play className="w-7 h-7 text-white ml-1" fill="white" />
            </div>
          )}
        </div>

        {/* Controls overlay */}
        <div
          className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent pt-16 pb-4 px-4 transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0'}`}
          onClick={e => e.stopPropagation()}
        >
          {/* Progress bar */}
          <div
            ref={progressBarRef}
            className="relative h-1 bg-white/20 rounded-full cursor-pointer mb-3 group hover:h-2 transition-all"
            onClick={seek}
          >
            <div
              className="absolute left-0 top-0 h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"
              style={{ width: `${progress}%` }}
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity"
              style={{ left: `${progress}%` }}
            />
          </div>

          <div className="flex items-center gap-3">
            {/* Prev */}
            <button
              onClick={() => currentIdx > 0 && navigate(`/assistir/${packageId}/${videos[currentIdx - 1].id}`)}
              disabled={currentIdx === 0}
              className="text-white/70 hover:text-white transition-colors disabled:opacity-30"
            >
              <SkipBack className="w-5 h-5" />
            </button>

            {/* -10s */}
            <button onClick={() => skip(-10)} className="text-white/70 hover:text-white transition-colors">
              <SkipBack className="w-4 h-4" />
            </button>

            {/* Play/Pause */}
            <button onClick={togglePlay} className="w-10 h-10 rounded-full bg-white flex items-center justify-center">
              {playing
                ? <Pause className="w-5 h-5 text-black" fill="black" />
                : <Play className="w-5 h-5 text-black ml-0.5" fill="black" />
              }
            </button>

            {/* +10s */}
            <button onClick={() => skip(10)} className="text-white/70 hover:text-white transition-colors">
              <SkipForward className="w-4 h-4" />
            </button>

            {/* Next */}
            <button
              onClick={() => currentIdx < videos.length - 1 && navigate(`/assistir/${packageId}/${videos[currentIdx + 1].id}`)}
              disabled={currentIdx === videos.length - 1}
              className="text-white/70 hover:text-white transition-colors disabled:opacity-30"
            >
              <SkipForward className="w-5 h-5" />
            </button>

            {/* Time */}
            <span className="text-white/70 text-xs ml-1">{formatTime(currentTime)} / {formatTime(duration)}</span>

            <div className="flex-1" />

            {/* Volume */}
            <button onClick={toggleMute} className="text-white/70 hover:text-white transition-colors">
              {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
            <input
              type="range" min="0" max="1" step="0.05" value={muted ? 0 : volume}
              onChange={changeVolume}
              className="hidden sm:block w-16 accent-purple-400"
            />

            {/* Fullscreen */}
            <button onClick={toggleFullscreen} className="text-white/70 hover:text-white transition-colors">
              {fullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Playlist sidebar */}
      {showPlaylist && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/60 backdrop-blur-sm" onClick={() => setShowPlaylist(false)} />
          <div className="w-72 bg-purple-950 border-l border-purple-800/40 flex flex-col">
            <div className="flex items-center justify-between px-4 py-4 border-b border-purple-800/30">
              <h3 className="font-display font-bold text-white text-sm">{pkg?.name}</h3>
              <button onClick={() => setShowPlaylist(false)} className="text-purple-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-2">
              {videos.map((video, idx) => {
                const isCurrent = video.id === currentVideo?.id
                return (
                  <button
                    key={video.id}
                    onClick={() => { navigate(`/assistir/${packageId}/${video.id}`); setShowPlaylist(false) }}
                    className={`w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-purple-800/30 transition-colors ${isCurrent ? 'bg-purple-800/20 border-l-2 border-purple-400' : ''}`}
                  >
                    <div className={`w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold ${isCurrent ? 'bg-purple-500 text-white' : 'bg-purple-900 text-purple-400'}`}>
                      {isCurrent ? <Play className="w-3 h-3" fill="currentColor" /> : idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={`text-xs font-medium truncate ${isCurrent ? 'text-white' : 'text-purple-300'}`}>{video.title}</div>
                      {video.duration && <div className="text-purple-500 text-xs">{video.duration}</div>}
                    </div>
                    {isCurrent && <Check className="w-4 h-4 text-purple-400 flex-shrink-0" />}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
