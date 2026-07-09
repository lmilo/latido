import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Profile, ProfileDraft } from './types'

export async function getProfile(): Promise<Profile> {
  const { data } = await api.get<Profile>('/profile/')
  return data
}

export async function updateProfile(draft: ProfileDraft): Promise<Profile> {
  const { data } = await api.patch<Profile>('/profile/', draft)
  return data
}

export function useProfile() {
  return useQuery({ queryKey: ['profile'], queryFn: getProfile })
}
