import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/useAuth.ts'
import { Sparkles } from 'lucide-react'

export interface ProtectedRouteProps {
  children?: React.ReactNode
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-background px-4">
        <div className="text-center space-y-4">
          <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-dark-blue text-accent shadow-lg">
            <Sparkles className="h-7 w-7 animate-pulse" />
          </div>
          <div>
            <h3 className="text-base font-bold text-dark-blue">Consumely</h3>
            <p className="text-xs text-slate-500 mt-0.5">Verifying secure session...</p>
          </div>
          <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-r-transparent" />
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return children ? <>{children}</> : null
}
