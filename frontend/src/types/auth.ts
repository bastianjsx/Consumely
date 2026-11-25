export interface UserProfile {
  id: string
  email: string
  name: string
  pictureUrl?: string | null
}

export interface SignupResult {
  error?: string
  hasSession?: boolean
  requiresEmailConfirmation?: boolean
}

export interface AuthContextType {
  user: UserProfile | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<{ error?: string }>
  signup: (email: string, password: string, name?: string) => Promise<SignupResult>
  logout: () => Promise<void>
}
