import { useEffect, useState, useCallback } from 'react'
import type { User } from 'firebase/auth'
import {
  subscribeToAuth,
  signInWithGoogle,
  signOutUser,
  isGoogleUser,
  syncSsoSession,
  restoreSsoSession,
} from '@/services/firebaseService'

export function usePartyAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true)
  const [authError, setAuthError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let attemptedSsoRestore = false

    const unsub = subscribeToAuth((nextUser) => {
      if (cancelled) return

      if (nextUser && isGoogleUser(nextUser)) {
        void syncSsoSession(nextUser)
        setUser(nextUser)
        setIsAuthLoading(false)
        return
      }

      if (!nextUser && !attemptedSsoRestore) {
        attemptedSsoRestore = true
        void restoreSsoSession().then((restored) => {
          if (cancelled) return
          if (!restored) {
            setUser(null)
            setIsAuthLoading(false)
          }
        })
        return
      }

      setUser(nextUser)
      setIsAuthLoading(false)
    })

    return () => {
      cancelled = true
      unsub()
    }
  }, [])

  const signIn = useCallback(async (): Promise<User | null> => {
    try {
      setAuthError(null)
      return await signInWithGoogle()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed'
      setAuthError(msg)
      return null
    }
  }, [])

  const logOut = useCallback(async () => {
    try {
      setAuthError(null)
      await signOutUser()
    } catch {
      // ignore
    }
  }, [])

  return {
    user,
    isAuthenticated: isGoogleUser(user),
    isAuthLoading,
    authError,
    signIn,
    logOut,
  }
}

