'use client';

import { useUserProfile } from '@/hooks/use-user-profile';
import { useUser } from '@/firebase';
import { useUnreadChats } from '@/hooks/use-unread-chats';
import { useCarrierInbox } from '@/hooks/use-carrier-inbox';
import { 
  LayoutDashboard, 
  Map, 
  List, 
  MessageSquare, 
  Archive, 
  ListChecks, 
  Route
} from 'lucide-react';

/**
 * @file src/hooks/use-carrier-navigation.ts
 * @description SOVEREIGN NAVIGATION ENGINE [STERILIZED CMD-329]
 * Centralized SSOT for all carrier navigation links and counters.
 * This engine powers the Sidebar, Mobile Menu, and Bottom Nav.
 */
export function useCarrierNavigation() {
  const { user } = useUser();
  const { profile } = useUserProfile(user?.uid);
  const unreadChatsCount = useUnreadChats();
  const { bookings } = useCarrierInbox();
  
  const pendingBookingsCount = bookings?.length || 0;
  const hasActiveTrip = !!profile?.currentActiveTripId;

  const navLinks = [
    {
      href: "/carrier",
      label: "القيادة",
      icon: LayoutDashboard,
      exact: true,
      count: 0,
      mobile: true,
      highlight: hasActiveTrip
    },
    {
      href: "/carrier/opportunities",
      label: "السوق",
      icon: Map,
      exact: false,
      count: 0,
      mobile: true,
    },
    {
      href: "/carrier/bookings",
      label: "الطلبات",
      icon: List,
      exact: false,
      count: pendingBookingsCount,
      mobile: true,
    },
    {
      href: "/carrier/chats",
      label: "الرسائل",
      icon: MessageSquare,
      exact: false,
      count: unreadChatsCount,
      mobile: true,
    },
    {
      href: "/carrier/trips",
      label: "رحلاتي",
      icon: Route,
      exact: false,
      count: 0,
      mobile: false,
    },
    {
      href: "/carrier/archive",
      label: "الأرشيف",
      icon: Archive,
      exact: true,
      count: 0,
      mobile: false,
    },
    {
      href: "/carrier/conditions",
      label: "الشروط الدائمة",
      icon: ListChecks,
      exact: true,
      count: 0,
      mobile: false,
    },
  ];

  return { navLinks, unreadChatsCount, profile };
}
