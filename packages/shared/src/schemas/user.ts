import { z } from 'zod'

export const UserRoleSchema = z.enum(['CHILD', 'TEACHER', 'ADMIN'])

export const UserSchema = z.object({
  id: z.string().uuid(),
  role: UserRoleSchema,
  displayName: z.string(),
  email: z.string().email().optional().nullable(),
  birthYear: z.number().int().optional().nullable(),
  classId: z.string().uuid().optional().nullable(),
})

export const CreateStudentSchema = z.object({
  displayName: z.string().min(1).max(50),
  classId: z.string().uuid().optional(),
  birthYear: z.number().int().min(2010).max(2025).optional(),
  parentalConsentDate: z.string().datetime(),
  /** Optional: Inhalt eines bereits vorhandenen QR-Codes (z. B. Anton-Ausweis).
   *  Wird gehasht gespeichert. Nicht gesetzt → eigener QR wird generiert. */
  existingQrToken: z.string().min(1).max(4096).optional(),
})

export const CreateTeacherSchema = z.object({
  displayName: z.string().min(1).max(100),
  email: z.string().email(),
  password: z
    .string()
    .min(8).max(128)
    .regex(/[a-zA-Z]/, 'Mindestens ein Buchstabe erforderlich')
    .regex(/[0-9]/, 'Mindestens eine Zahl erforderlich'),
})

export type UserRole = z.infer<typeof UserRoleSchema>
export type User = z.infer<typeof UserSchema>
export type CreateStudentInput = z.infer<typeof CreateStudentSchema>
export type CreateTeacherInput = z.infer<typeof CreateTeacherSchema>


export const ImportAntonSchema = z.object({
  defaultClassId: z.string().uuid().optional(),
  parentalConsentDate: z.string().datetime(),
  rows: z.array(z.object({
    vorname: z.string().trim().min(1).max(50),
    nachname: z.string().max(100).optional().default(''),
    klasse: z.string().trim().max(80).optional().default(''),
    antonCode: z.string().trim().min(1).max(4096),
    schuljahr: z.string().max(20).optional(),
  })).min(1).max(500),
})
export type ImportAntonInput = z.input<typeof ImportAntonSchema>
