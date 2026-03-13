'use client';

import { useAgentArchive } from './use-agent-archive';
import { useUserProfile } from './use-user-profile';

/**
 * @hook useDelegatePulse
 * @description THE DEPRECATED ARTERY (ERADICATED BY SCR-868)
 * Now a passive wrapper around useAgentArchive to ensure zero network chatter.
 * Protocol 88: No separate Firestore listeners.
 */
export function useDelegatePulse() {
  const { profile } = useUserProfile();
  const { counts, isLoading } = useAgentArchive();

  return {
    metrics: {
      target: profile?.agentTarget || 50,
      current: counts.success, 
      bonus: profile?.agentBonus || 0,
      currency: profile?.currency || 'JOD'
    },
    isLoading
  };
}
