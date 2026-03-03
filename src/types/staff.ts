
import { z } from 'zod';

export const StaffPermissionsSchema = z.object({
  fieldControl: z.boolean().default(false),
  sovereignComm: z.boolean().default(false),
  liveMonitoring: z.boolean().default(false),
  socialMedia: z.boolean().default(false),
  treasury: z.boolean().default(false),
  securityAdmin: z.boolean().default(false),
});

export const StaffSchema = z.object({
  fullName: z.string().min(10),
  nationalId: z.string().length(10).regex(/^\d+$/),
  phoneNumber: z.string().optional(),
  email: z.string().email(),
  permissions: StaffPermissionsSchema,
  role: z.enum(['admin', 'moderator', 'support']).default('support'),
  createdAt: z.any(),
  createdBy: z.string(),
  isActive: z.boolean().default(true),
});

export type Staff = z.infer<typeof StaffSchema> & { id: string };
export type StaffPermissions = z.infer<typeof StaffPermissionsSchema>;
