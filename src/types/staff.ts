import { z } from 'zod';

/**
 * @file src/types/staff.ts
 * @description SOVEREIGN STAFF IDENTITY (SSOT) - PHASE 3 UPDATED
 * Protocol 30: Strict Typing for Backend Validation and Hard Welding.
 */

export const StaffPermissionsSchema = z.object({
  fieldControl: z.boolean().default(false),
  sovereignComm: z.boolean().default(false),
  liveMonitoring: z.boolean().default(false),
  socialMedia: z.boolean().default(false),
  treasury: z.boolean().default(false),
  securityAdmin: z.boolean().default(false),
});

export const StaffSchema = z.object({
  fullName: z.string().min(10, "الاسم الرباعي مطلوب (10 أحرف على الأقل)"),
  nationalId: z.string().length(10, "الرقم الوطني يجب أن يتكون من 10 خانات").regex(/^\d+$/, "أرقام فقط"),
  phoneNumber: z.string().optional(),
  email: z.string().email(),
  // Authority Matrix
  permissions: StaffPermissionsSchema,
  role: z.enum(['admin', 'moderator', 'support']).default('support'),
  createdAt: z.any(),
  createdBy: z.string(),
  isActive: z.boolean().default(true),
  // [SC-560-PHASE-3] Hard Welding Fields
  tempPassword: z.string().optional(),
  isFirstLogin: z.boolean().default(true),
  trustedDeviceId: z.string().optional(),
  lastLoginAt: z.any().optional(),
});

export type Staff = z.infer<typeof StaffSchema> & { id: string };
export type StaffPermissions = z.infer<typeof StaffPermissionsSchema>;
