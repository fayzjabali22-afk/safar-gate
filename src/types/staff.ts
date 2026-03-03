/**
 * @file src/types/staff.ts
 * @description SOVEREIGN STAFF IDENTITY (SSOT) - PHASE 2: RADAR VISION
 * Protocol 30: Strict Typing for Backend Validation.
 * Added permissions matrix for granular authority control.
 */
import { z } from 'zod';

// [SC-560] Authority Matrix Definition (Radar Vision)
export const StaffPermissionsSchema = z.object({
  fieldControl: z.boolean().default(false).describe("إدارة الميدان: تجميد/تفعيل (ناقل/مسافر)"),
  sovereignComm: z.boolean().default(false).describe("التواصل السيادي: إرسال إشعارات رسمية"),
  liveMonitoring: z.boolean().default(false).describe("محرك النبض: مراقبة الدردشات الحية"),
  socialMedia: z.boolean().default(false).describe("الإعلام الرقمي: الرد على السوشيال ميديا"),
  treasury: z.boolean().default(false).describe("الخزينة: اعتماد شحن الأرصدة"),
  securityAdmin: z.boolean().default(false).describe("إدارة الهوية: تصفير كلمات المرور"),
});

export const StaffSchema = z.object({
  fullName: z.string().min(10, "الاسم الرباعي مطلوب (10 أحرف على الأقل)"),
  nationalId: z.string().length(10, "الرقم الوطني يجب أن يتكون من 10 خانات").regex(/^\d+$/, "أرقام فقط"),
  phoneNumber: z.string().optional(),
  email: z.string().email("البريد الإلكتروني مطلوب لإنشاء حساب الموظف"),
  // Radar Vision Integration
  permissions: StaffPermissionsSchema,
  role: z.enum(['admin', 'moderator', 'support']).default('support'),
  createdAt: z.any(), // Flexibility for Firebase serverTimestamp
  createdBy: z.string(), // Admin email
  isActive: z.boolean().default(true),
});

export type Staff = z.infer<typeof StaffSchema> & { id: string };
export type StaffPermissions = z.infer<typeof StaffPermissionsSchema>;
