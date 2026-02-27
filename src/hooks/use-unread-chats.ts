'use client';

import { useMemo } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, limit, orderBy } from 'firebase/firestore';

/**
 * @file src/hooks/use-unread-chats.ts
 * @description SOVEREIGN UNREAD COUNTER [STERILIZED SC-460]
 * Protocol 88 Hardening: Strictly limited metadata scans to prevent resource leakage.
 * Protocol 16: Eradicated spaghetti processing.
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
      limit(20) // Protocol 88: Optimized limit for badge accuracy without overhead.
    );
  }, [firestore, user]);

  const { data: userChats } = useCollection(chatsQuery);

  return useMemo(() => {
    if (!userChats || !user?.uid) return 0;
    return userChats.reduce((acc, chat) => acc + (chat.unreadCounts?.[user.uid] || 0), 0);
  }, [userChats, user]);
}
