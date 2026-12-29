import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { AuthProvider as LiveAuthProvider } from './context/AuthContext.tsx'
import { DemoAuthProvider } from './context/DemoAuthProvider.tsx'
import { isDemoMode } from './services/demoMode.ts'
import { ProtectedRoute } from './components/auth/ProtectedRoute.tsx'
import { DashboardLayout } from './components/layout/DashboardLayout.tsx'
import { Dashboard } from './pages/Dashboard.tsx'
import { MyProducts } from './pages/MyProducts.tsx'
import { ShoppingList } from './pages/ShoppingList.tsx'
import { Login } from './pages/Login.tsx'

const AuthProvider = isDemoMode ? DemoAuthProvider : LiveAuthProvider

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Toaster position="bottom-right" richColors />
        <AuthProvider>
          <Routes>
            <Route path="/login" element={isDemoMode ? <Navigate to="/" replace /> : <Login />} />

            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <Dashboard />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/products"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <MyProducts />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route path="/routine" element={<Navigate to="/" replace />} />
            <Route
              path="/shopping-list"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <ShoppingList />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
