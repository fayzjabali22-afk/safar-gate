/**
 * @file src/types/staff.ts
 * @description SOVEREIGN STAFF IDENTITY (SSOT)
 * Protocol 30: Strict Typing for Backend Validation.
 * Sterilized: Corrected createdAt type for Firebase compatibility.
 */
import { z } from 'zod';

export const StaffSchema = z.object({
  fullName: z.string().min(10, "الاسم الرباعي مطلوب (10 أحرف على الأقل)"),
  nationalId: z.string().length(10, "الرقم الوطني يجب أن يتكون من 10 خانات").regex(/^\d+$/, "أرقام فقط"),
  phoneNumber: z.string().optional(),
  role: z.enum(['admin', 'moderator', 'support']).default('support'),
  createdAt: z.any(), // Protocol 88: Flexibility for serverTimestamp objects
  createdBy: z.string(), // Admin email
  isActive: z.boolean().default(true),
});

export type Staff = z.infer<typeof StaffSchema> & { id: string };
