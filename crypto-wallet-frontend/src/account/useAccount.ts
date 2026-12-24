import { create } from 'zustand'
import { api } from './api'

export interface User {
  fullName: string
  email: string
  isEmailVerified: boolean
}

/** `undefined` until the server has said whether there is a session, then the user or null. */
export const useAccount = create<{ user?: User | null }>(() => ({}))

const keep = ({ user }: { user: User }) => useAccount.setState({ user })

export const checkSession = () =>
  api<{ user: User }>('/auth/check').then(keep, () => useAccount.setState({ user: null }))
export const signIn = (form: object) => api<{ user: User }>('/auth/login', form).then(keep)
export const signUp = (form: object) => api<{ user: User }>('/auth/register', form).then(keep)
export const saveProfile = (form: object) => api<{ user: User }>('/auth/update-profile', form, 'PUT').then(keep)
export const verifyEmail = (code: string) => api<{ user: User }>('/auth/verify-email', { code }).then(keep)
export const signOut = () =>
  api('/auth/logout', undefined, 'POST').finally(() => useAccount.setState({ user: null }))
