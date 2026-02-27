'use client';

import { useMemo } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, limit, orderBy } from 'firebase/firestore';

/**
 * @file src/hooks/use-unread-chats.ts
 * @description SOVEREIGN HOOK (PROTOCOL 88)
 * Protocol 88 Hardening: Enforced limit(50) on chat metadata listeners to prevent massive data overhead.
 */
export function useUnreadChats() {
  const { user } = useUser();
  const firestore = useFirestore();

  const chatsQuery = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return query(
      collection(firestore, 'chats'),
      where('participants', 'array-contains', user.uid),
      orderBy('lastMessageTimestamp', 'desc'),
      limit(50) // Protocol 88: Preventing infinite history overhead for badge counts.
    );
  }, [firestore, user]);

  const { data: userChats } = useCollection(chatsQuery);

  const unreadCount = useMemo(() => {
    if (!userChats || !user?.uid) return 0;
    return userChats.reduce((acc, chat) => {
      return acc + (chat.unreadCounts?.[user.uid] || 0);
    }, 0);
  }, [userChats, user]);

  return unreadCount;
}
