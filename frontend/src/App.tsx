import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { LoginPage } from '@/features/auth/LoginPage'
import { RegisterPage } from '@/features/auth/RegisterPage'
import { PhotoMealPage } from '@/features/nutrition/PhotoMealPage'
import { RegisterMealPage } from '@/features/nutrition/RegisterMealPage'
import { PrivacyPage } from '@/features/legal/PrivacyPage'
import { OnboardingPage } from '@/features/onboarding/OnboardingPage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { ExercisePage } from '@/features/tracking/ExercisePage'
import { WeightPage } from '@/features/tracking/WeightPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { useAuthStore } from '@/stores/auth'

export function App() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/registro"
        element={isAuthenticated ? <Navigate to="/" replace /> : <RegisterPage />}
      />
      <Route path="/privacidad" element={<PrivacyPage />} />
      <Route
        path="/onboarding"
        element={
          <ProtectedRoute>
            <OnboardingPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/ajustes"
        element={
          <ProtectedRoute>
            <SettingsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/registrar"
        element={
          <ProtectedRoute>
            <RegisterMealPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/registrar/foto"
        element={
          <ProtectedRoute>
            <PhotoMealPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/peso"
        element={
          <ProtectedRoute>
            <WeightPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/ejercicio"
        element={
          <ProtectedRoute>
            <ExercisePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
