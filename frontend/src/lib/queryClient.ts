import { QueryClient } from '@tanstack/react-query'

// Instancia única: la sesión la vacía al cerrar o cambiar de cuenta para que
// una persona nunca vea datos de salud en caché de la anterior.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
})
