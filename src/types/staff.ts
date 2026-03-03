/**
 * @file src/types/staff.ts
 * @description SOVEREIGN STAFF IDENTITY (SSOT)
 * Protocol 30: Strict Typing for Backend Validation.
 */
import { z } from 'zod';

// 1. تعريف الهوية الصارمة (Schema)
export const StaffSchema = z.object({
  fullName: z.string().min(10, "الاسم الرباعي مطلوب (10 أحرف على الأقل)"),
  nationalId: z.string().length(10, "الرقم الوطني يجب أن يتكون من 10 خانات").regex(/^\d+$/, "أرقام فقط"),
  phoneNumber: z.string().optional(), // اختياري حسب الأمر السيادي
  role: z.enum(['admin', 'moderator', 'support']).default('support'),
  createdAt: z.any(), // Firestore Timestamp
  createdBy: z.string(), // البريد الإلكتروني للمدير الذي قام بالإضافة
  isActive: z.boolean().default(true),
});

// 2. تصدير النوع للاستخدام العام
export type Staff = z.infer<typeof StaffSchema> & { id: string };
