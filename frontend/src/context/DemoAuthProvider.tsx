import React, { type ReactNode } from 'react'
import { toast } from 'sonner'
import type { AuthContextType } from '../types/auth.ts'
import { AuthContext } from './authContextDef.ts'

const demoAuth: AuthContextType = {
  user: { id: 'demo-user', name: 'Demo User', email: 'demo@example.com' },
  token: null,
  isAuthenticated: true,
  isLoading: false,
  login: async () => ({}),
  signup: async () => ({ hasSession: true }),
  logout: async () => {
    toast.info('Accounts are turned off in this demo.')
  },
}

export const DemoAuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => (
  <AuthContext.Provider value={demoAuth}>{children}</AuthContext.Provider>
)
