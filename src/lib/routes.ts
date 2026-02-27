'use client';

/**
 * @file src/lib/routes.ts
 * @description SOVEREIGN ROUTES DICTIONARY [SC-457]
 * Centralized Source of Truth (SSOT) for all application navigation paths.
 * Criminalizes hardcoded URLs to prevent dead links.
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
