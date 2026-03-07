import { z } from 'zod';
import { Shield, MessageSquare, Activity, Share2, Banknote, Lock, KeyRound, ShieldCheck } from 'lucide-react';

/**
 * @file src/types/staff.ts
 * @description SOVEREIGN STAFF IDENTITY (SSOT) - HR CORE EXPANSION [SC-698-STERILIZED]
 * Protocol 30 & 88: Unified Matrix, Strict Typing, Financial & Operational Genome.
 * [SC-698]: Injected financeAnalytics permission.
 */

// مصفوفة الصلاحيات الموحدة (مصدر الحقيقة الوحيد للواجهات)
export const PERMISSION_MATRIX = [
  { id: 'fieldControl', label: 'إدارة الميدان', desc: 'تجميد/تفعيل (ناقل/مسافر)', icon: Shield },
  { id: 'sovereignComm', label: 'التواصل السيادي', desc: 'إرسال إشعارات رسمية', icon: MessageSquare },
  { id: 'liveMonitoring', label: 'محرك النبض', desc: 'مراقبة الدردشات الحية', icon: Activity },
  { id: 'socialMedia', label: 'الإعلام الرقمي', desc: 'الرد على السوشيال ميديا', icon: Share2 },
  { id: 'treasury', label: 'الخزينة', desc: 'اعتماد شحن الأرصدة', icon: Banknote },
  { id: 'securityAdmin', label: 'إدارة الهوية', desc: 'تصفير كلمات المرور', icon: Lock },
  { id: 'financeVault', label: 'الخزنة الماسية', desc: 'صلاحية صرف الأموال واعتماد السلف (PIN)', icon: ShieldCheck },
  { id: 'financeAnalytics', label: 'الرادار المالي', desc: 'صلاحية الاستعلام والفلترة المتقدمة لسجلات دفتر الأستاذ', icon: Activity },
] as const;

export const StaffPermissionsSchema = z.object({
  fieldControl: z.boolean().default(false),
  sovereignComm: z.boolean().default(false),
  liveMonitoring: z.boolean().default(false),
  socialMedia: z.boolean().default(false),
  treasury: z.boolean().default(false),
  securityAdmin: z.boolean().default(false),
  financeVault: z.boolean().default(false),
  financeAnalytics: z.boolean().default(false),
});

export const StaffSchema = z.object({
  fullName: z.string().min(10, "الاسم الرباعي مطلوب (10 أحرف على الأقل)"),
  nationalId: z.string().length(10, "الرقم الوطني يجب أن يتكون من 10 خانات").regex(/^\d+$/, "أرقام فقط"),
  phoneNumber: z.string().optional(),
  email: z.string().email(),
  permissions: StaffPermissionsSchema,
  
  // [SC-643] Sovereign Role Expansion
  role: z.enum(['admin', 'moderator', 'support', 'operations_manager', 'developer']).default('support'),
  
  // [SC-643] Operational & Financial Genome
  workType: z.enum(['office', 'remote', 'hybrid']).default('office'),
  paymentSystem: z.enum(['monthly', 'hourly', 'commission']).default('monthly'),
  baseSalary: z.coerce.number().min(0).optional(),
  hourlyRate: z.coerce.number().min(0).optional(),
  currency: z.string().default('JOD'),
  startDate: z.any().optional(),

  createdAt: z.any(),
  createdBy: z.string(),
  isActive: z.boolean().default(true),
  tempPassword: z.string().optional(),
  authUid: z.string().optional(), 
  isFirstLogin: z.boolean().default(true),
  trustedDeviceId: z.string().optional(),
  lastLoginAt: z.any().optional(),
});

export type Staff = z.infer<typeof StaffSchema> & { id: string };
export type StaffPermissions = z.infer<typeof StaffPermissionsSchema>;
