import { z } from 'zod'
import { UserSchema } from './user'

export const LoginChildSchema = z.object({
  qrToken: z.string().min(1).max(4096),
})

export const LoginChildCodeSchema = z.object({
  loginCode: z.string().min(4).max(8).toUpperCase(),
})

export const LoginTeacherSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
})

export const JwtPayloadSchema = z.object({
  userId: z.string().uuid(),
  sid: z.string().optional(),
  role: z.enum(['CHILD', 'TEACHER', 'ADMIN']),
})

export type LoginChildInput = z.infer<typeof LoginChildSchema>
export type LoginTeacherInput = z.infer<typeof LoginTeacherSchema>
export type JwtPayload = z.infer<typeof JwtPayloadSchema>

export const LoginResponseSchema=z.object({user:UserSchema})
export type LoginResponse=z.infer<typeof LoginResponseSchema>
