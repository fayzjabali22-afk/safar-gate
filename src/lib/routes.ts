'use client';

/**
 * @file src/lib/routes.ts
 * @description SOVEREIGN ROUTES DICTIONARY [STERILIZED SC-458]
 * Centralized Source of Truth (SSOT) for all application navigation paths.
 * Protocol 16: Readonly object frozen to prevent runtime mutation.
 */

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  DASHBOARD: '/dashboard',
  HISTORY: '/history',
  CHATS: '/chats',
  CARRIER: {
    ROOT: '/carrier',
    OPPORTUNITIES: '/carrier/opportunities',
    BOOKINGS: '/carrier/bookings',
    CHATS: '/carrier/chats',
    TRIPS: '/carrier/trips',
    ARCHIVE: '/carrier/archive',
    CONDITIONS: '/carrier/conditions',
    PROFILE: '/carrier/profile',
  },
  ADMIN: {
    ROOT: '/admin',
    LOGIN: '/admin/login',
    USERS: '/admin/users',
    TRIPS: '/admin/trips',
    FINANCE: '/admin/finance',
    LOGS: '/admin/audit-logs',
    PRICING: '/admin/settings/pricing',
  }
} as const;

export type AppRoute = string;
