import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { supabase } from '../lib/supabase'

export const useStore = create(
  persist(
    (set, get) => ({
      // Auth
      user: null,
      profile: null,
      isAdmin: false,
      loading: false,

      // Purchases
      purchases: [],

      // Cart / pending checkout
      pendingPackage: null,

      // Video Progress
      progress: {},

      // Actions
      setUser: (user) => set({ user }),
      setProfile: (profile) => set({ profile }),
      setAdmin: (isAdmin) => set({ isAdmin }),
      setLoading: (loading) => set({ loading }),
      setPendingPackage: (pkg) => set({ pendingPackage: pkg }),

      setPurchases: (purchases) => set({ purchases }),

      hasPurchased: (packageId) => {
        const { purchases, isAdmin } = get()
        if (isAdmin) return true
        return purchases.some(p => p.package_id === packageId && p.status === 'active')
      },

      updateProgress: (videoId, seconds) => {
        set(state => ({
          progress: { ...state.progress, [videoId]: seconds }
        }))
        // Sync to Supabase
        const { user } = get()
        if (user) {
          supabase.from('progress').upsert({
            user_id: user.id,
            video_id: videoId,
            watched_seconds: seconds,
          }, { onConflict: 'user_id,video_id' }).then(() => {})
        }
      },

      getProgress: (videoId) => {
        const { progress } = get()
        return progress[videoId] || 0
      },

      signOut: async () => {
        await supabase.auth.signOut()
        set({ user: null, profile: null, isAdmin: false, purchases: [], progress: {} })
      },

      loadUserData: async (userId) => {
        try {
          // Load purchases
          const { data: purchases } = await supabase
            .from('purchases')
            .select('*')
            .eq('user_id', userId)
            .eq('status', 'active')

          // Load progress
          const { data: progressData } = await supabase
            .from('progress')
            .select('*')
            .eq('user_id', userId)

          const progressMap = {}
          progressData?.forEach(p => { progressMap[p.video_id] = p.watched_seconds })

          set({
            purchases: purchases || [],
            progress: progressMap,
          })
        } catch (e) {
          console.error('Error loading user data:', e)
        }
      },
    }),
    {
      name: 'lb-personal-store',
      partialize: (state) => ({
        progress: state.progress,
      }),
    }
  )
)
