import React, { useState, useEffect, useCallback, type ReactNode } from 'react'
import type { UserProfile, AuthContextType, SignupResult } from '../types/auth.ts'
import { supabase } from '../services/supabaseClient.ts'
import { AuthContext } from './authContextDef.ts'

interface SessionUserMetadata {
  name?: string
  full_name?: string
  avatar_url?: string
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  const mapSupabaseUser = (sessionUser: { id: string; email?: string; user_metadata?: SessionUserMetadata }): UserProfile => {
    const meta = sessionUser.user_metadata
    const name =
      meta?.name ||
      meta?.full_name ||
      (sessionUser.email ? sessionUser.email.split('@')[0] : 'User')

    return {
      id: sessionUser.id,
      email: sessionUser.email || '',
      name,
      pictureUrl: meta?.avatar_url || null,
    }
  }

  useEffect(() => {
    let isMounted = true

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (isMounted) {
        if (session?.user) {
          setUser(mapSupabaseUser(session.user))
          setToken(session.access_token)
        } else {
          setUser(null)
          setToken(null)
        }
        setIsLoading(false)
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (isMounted) {
        if (session?.user) {
          setUser(mapSupabaseUser(session.user))
          setToken(session.access_token)
        } else {
          setUser(null)
          setToken(null)
        }
        setIsLoading(false)
      }
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  const login = useCallback(async (email: string, password: string): Promise<{ error?: string }> => {
    setIsLoading(true)
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) {
        return { error: error.message }
      }
      if (data.session?.user) {
        setUser(mapSupabaseUser(data.session.user))
        setToken(data.session.access_token)
      }
      return {}
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Login failed. Please try again.'
      return { error: msg }
    } finally {
      setIsLoading(false)
    }
  }, [])

  const signup = useCallback(
    async (email: string, password: string, name?: string): Promise<SignupResult> => {
      setIsLoading(true)
      try {
        const trimmedEmail = email.trim()
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: {
              name: name?.trim() || trimmedEmail.split('@')[0],
            },
          },
        })
        if (error) {
          const lower = error.message.toLowerCase()
          if (lower.includes('rate limit') || lower.includes('over_email_send_rate_limit')) {
            return {
              error:
                'Supabase email rate limit reached (free tier allows ~3 verification emails/hour). To bypass this and create accounts instantly, disable "Confirm email" in Supabase Dashboard (Authentication > Providers > Email).',
            }
          }
          if (
            lower.includes('already exists') ||
            lower.includes('already registered') ||
            lower.includes('already in use')
          ) {
            return { error: 'This email is already in use. Please sign in instead.' }
          }
          return { error: error.message }
        }

        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          return {
            error: 'This email is already in use. Please sign in instead.',
          }
        }

        if (data.session?.user) {
          setUser(mapSupabaseUser(data.session.user))
          setToken(data.session.access_token)
          return { hasSession: true }
        }

        return { requiresEmailConfirmation: true }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Registration failed. Please try again.'
        return { error: msg }
      } finally {
        setIsLoading(false)
      }
    },
    []
  )

  const logout = useCallback(async () => {
    setIsLoading(true)
    try {
      await supabase.auth.signOut()
      setUser(null)
      setToken(null)
      window.location.href = '/login'
    } catch (err) {
      console.error('Logout failed:', err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const value: AuthContextType = {
    user,
    token,
    isAuthenticated: !!user,
    isLoading,
    login,
    signup,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
