import { MutationCache, QueryClient } from '@tanstack/react-query'

// Instancia única: la sesión la vacía al cerrar o cambiar de cuenta para que
// una persona nunca vea datos de salud en caché de la anterior.
export const queryClient: QueryClient = new QueryClient({
  // El plan depende de comidas, ejercicio, peso y perfil: cualquier registro
  // nuevo lo deja viejo, así que toda mutación exitosa lo refresca.
  mutationCache: new MutationCache({
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['profile', 'plan'] }),
  }),
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
})
