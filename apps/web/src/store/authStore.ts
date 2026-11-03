import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AuthUser } from '../lib/api.ts'
interface AuthState {
  user: AuthUser|null
  setAuth: (user:AuthUser,legacyToken?:unknown)=>void
  clearAuth: ()=>void
}
export const useAuthStore=create<AuthState>()(persist(set=>({
  user:null,setAuth:user=>set({user}),clearAuth:()=>set({user:null}),
}),{name:'leseflux-auth',version:2,migrate:()=>({user:null}),partialize:state=>({user:state.user})}))
