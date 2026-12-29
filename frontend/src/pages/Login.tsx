import React, { useMemo, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AlertCircle, CheckCircle2, Lock, Mail, User as UserIcon, ArrowRight, HelpCircle } from 'lucide-react'
import { useAuth } from '../context/useAuth.ts'
import { supabase } from '../services/supabaseClient.ts'

const createAuthSchema = (mode: 'signin' | 'signup') =>
  z
    .object({
      fullName: z.string(),
      email: z.string().trim().min(1, 'Please enter your email address.').email('Please enter a valid email address.'),
      password: z.string().min(1, 'Please enter your password.'),
      confirmPassword: z.string(),
    })
    .superRefine((data, ctx) => {
      if (mode === 'signup') {
        if (data.password.length < 6) {
          ctx.addIssue({
            code: 'custom',
            path: ['password'],
            message: 'Password must be at least 6 characters long.',
          })
        }
        if (data.password !== data.confirmPassword) {
          ctx.addIssue({
            code: 'custom',
            path: ['confirmPassword'],
            message: 'Passwords do not match.',
          })
        }
      }
    })

type AuthFormValues = z.infer<ReturnType<typeof createAuthSchema>>

export const Login: React.FC = () => {
  const { isAuthenticated, isLoading, login, signup } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [isResending, setIsResending] = useState(false)

  const schema = useMemo(() => createAuthSchema(mode), [mode])

  const {
    register,
    handleSubmit,
    getValues,
    resetField,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<AuthFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  })

  if (isAuthenticated && !isLoading) {
    const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/products'
    return <Navigate to={from} replace />
  }

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/products'

  const switchMode = (nextMode: 'signin' | 'signup') => {
    setMode(nextMode)
    setErrorMessage(null)
    setSuccessMessage(null)
    clearErrors()
  }

  const onValidSubmit = async (values: AuthFormValues) => {
    setErrorMessage(null)
    setSuccessMessage(null)
    const trimmedEmail = values.email.trim()

    if (mode === 'signup') {
      const res = await signup(trimmedEmail, values.password, values.fullName.trim() || undefined)
      if (res.error) {
        setErrorMessage(res.error)
      } else if (res.hasSession) {
        navigate(from, { replace: true })
      } else if (res.requiresEmailConfirmation) {
        setMode('signin')
        resetField('password')
        resetField('confirmPassword')
        setSuccessMessage(
          'Account created! A confirmation email has been sent. Please confirm your email or auto-confirm your user in Supabase Dashboard before signing in.'
        )
      }
      return
    }

    const res = await login(trimmedEmail, values.password)
    if (res.error) {
      const lower = res.error.toLowerCase()
      if (lower.includes('email not confirmed')) {
        setErrorMessage(
          'Email not confirmed. Please verify your email via the link sent to your inbox, or confirm the user in your Supabase Dashboard.'
        )
      } else if (lower.includes('invalid login credentials')) {
        setErrorMessage(
          'Invalid login credentials. Please verify your email and password, or reset your password below.'
        )
      } else if (lower.includes('rate limit') || lower.includes('over_email_send_rate_limit')) {
        setErrorMessage(
          'Email rate limit reached. Please wait a few minutes, or disable "Confirm email" under Auth > Providers > Email in your Supabase Dashboard.'
        )
      } else {
        setErrorMessage(res.error)
      }
    } else {
      navigate(from, { replace: true })
    }
  }

  const handleResendConfirmation = async () => {
    const trimmedEmail = getValues('email').trim()
    if (!trimmedEmail) {
      setErrorMessage('Please enter your email address to resend confirmation.')
      return
    }
    setIsResending(true)
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: trimmedEmail,
      })
      if (error) {
        if (error.message.toLowerCase().includes('rate limit')) {
          setErrorMessage(
            'Supabase email rate limit exceeded. Please wait a few minutes or confirm the user in your Supabase Dashboard.'
          )
        } else {
          setErrorMessage(error.message)
        }
      } else {
        setSuccessMessage('Confirmation email resent! Please check your inbox and spam folder.')
      }
    } catch {
      setErrorMessage('Failed to resend confirmation email. Please try again.')
    } finally {
      setIsResending(false)
    }
  }

  const handleForgotPassword = async () => {
    const trimmedEmail = getValues('email').trim()
    if (!trimmedEmail) {
      setErrorMessage('Please enter your email address first to reset your password.')
      return
    }
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: `${window.location.origin}/login`,
      })
      if (error) {
        setErrorMessage(error.message)
      } else {
        setSuccessMessage('Password reset link sent! Check your email inbox.')
      }
    } catch {
      setErrorMessage('Failed to send password reset email.')
    }
  }

  const isEmailUnconfirmedError = errorMessage?.toLowerCase().includes('email not confirmed')

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md space-y-6 rounded-3xl border border-border-subtle bg-white p-5 sm:p-8 shadow-[0_4px_24px_rgba(38,61,89,0.06)]">

        <div className="text-center space-y-2">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-1">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-dark-blue">
            {mode === 'signin' ? 'Welcome Back' : 'Create an Account'}
          </h1>
          <p className="text-xs text-slate-500">
            {mode === 'signin'
              ? 'Sign in with your Supabase credentials to access Consumely'
              : 'Sign up to track your inventory, stash, and consumption lifespans'}
          </p>
        </div>

        <div className="grid grid-cols-2 p-1 bg-surface rounded-xl border border-border-subtle text-xs font-semibold">
          <button
            type="button"
            onClick={() => switchMode('signin')}
            className={`py-2 rounded-lg transition-all cursor-pointer text-center ${
              mode === 'signin'
                ? 'bg-white text-dark-blue shadow-2xs'
                : 'text-slate-500 hover:text-dark-blue'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`py-2 rounded-lg transition-all cursor-pointer text-center ${
              mode === 'signup'
                ? 'bg-white text-dark-blue shadow-2xs'
                : 'text-slate-500 hover:text-dark-blue'
            }`}
          >
            Create Account
          </button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="flex flex-col gap-1.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 animate-in fade-in-50"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
              <p className="leading-snug">{errorMessage}</p>
            </div>
            {mode === 'signup' && errorMessage.toLowerCase().includes('already in use') && (
              <div className="pt-2 pl-6.5 border-t border-red-200/60 mt-1">
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="text-left font-semibold text-primary underline hover:text-primary/80 cursor-pointer"
                >
                  Switch to Sign In &rarr;
                </button>
              </div>
            )}
            {errorMessage.toLowerCase().includes('rate limit') && (
              <div className="pt-2 pl-6.5 border-t border-red-200/60 mt-1 flex flex-col gap-1.5">
                <div className="flex items-start gap-1.5 text-[11px] text-slate-600 bg-white/70 p-2 rounded-lg border border-red-100">
                  <HelpCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
                  <span>
                    <strong>How to fix:</strong> In Supabase Dashboard, go to <em>Authentication &gt; Providers &gt; Email</em> and turn <strong>OFF</strong> the <strong>&quot;Confirm email&quot;</strong> toggle. This eliminates email limits and lets you sign up immediately.
                  </span>
                </div>
              </div>
            )}
            {isEmailUnconfirmedError && (
              <div className="pt-2 pl-6.5 border-t border-red-200/60 mt-1 flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={handleResendConfirmation}
                  disabled={isResending}
                  className="text-left font-semibold text-primary underline hover:text-primary/80 cursor-pointer disabled:opacity-60"
                >
                  {isResending ? 'Resending verification email...' : 'Resend confirmation email'}
                </button>
                <div className="flex items-start gap-1.5 text-[11px] text-slate-500 bg-white/70 p-2 rounded-lg border border-red-100">
                  <HelpCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
                  <span>
                    <strong>Dev Tip:</strong> In your Supabase Dashboard, go to <em>Authentication &gt; Providers &gt; Email</em> and turn OFF <strong>&quot;Confirm email&quot;</strong> to allow instant logins without verification.
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 animate-in fade-in-50"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
            <p className="leading-snug">{successMessage}</p>
          </div>
        )}

        <form onSubmit={handleSubmit(onValidSubmit)} noValidate className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label htmlFor="fullName" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <UserIcon className="h-4 w-4" />
                </div>
                <input
                  id="fullName"
                  type="text"
                  {...register('fullName')}
                  placeholder="Jane Doe"
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all text-dark-blue bg-white"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Mail className="h-4 w-4" />
              </div>
              <input
                id="email"
                type="email"
                {...register('email')}
                placeholder="you@example.com"
                className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all text-dark-blue bg-white"
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-[11px] text-red-600 font-medium">{errors.email.message}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="password" className="block text-xs font-semibold text-slate-700">
                Password
              </label>
              {mode === 'signin' && (
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-[11px] text-primary hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Lock className="h-4 w-4" />
              </div>
              <input
                id="password"
                type="password"
                {...register('password')}
                placeholder={mode === 'signup' ? 'Min. 6 characters' : '••••••••'}
                className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all text-dark-blue bg-white"
              />
            </div>
            {errors.password && (
              <p className="mt-1 text-[11px] text-red-600 font-medium">{errors.password.message}</p>
            )}
          </div>

          {mode === 'signup' && (
            <div>
              <label htmlFor="confirmPassword" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  id="confirmPassword"
                  type="password"
                  {...register('confirmPassword')}
                  placeholder="Re-enter your password"
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all text-dark-blue bg-white"
                />
              </div>
              {errors.confirmPassword && (
                <p className="mt-1 text-[11px] text-red-600 font-medium">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || isLoading}
            className="w-full mt-2 flex items-center justify-center gap-2 rounded-xl bg-primary text-white py-2.5 text-xs font-semibold shadow-sm hover:bg-primary/95 transition-all duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-r-transparent" />
            ) : (
              <>
                <span>{mode === 'signin' ? 'Sign In' : 'Create Account'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-[11px] text-slate-400">
          Powered by Supabase Auth &amp; PostgreSQL
        </p>
      </div>
    </div>
  )
}

export default Login
