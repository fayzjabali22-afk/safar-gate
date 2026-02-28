'use client';

import { AskAiDialog } from './ask-ai-dialog';
import { useUser } from '../../firebase/provider';

/**
 * @component AskAiTrigger
 * @description THE INTELLIGENT SENSOR (BYPASS BARREL - SC-486)
 * Direct import from provider to ensure auth stability without loops.
 */
export function AskAiTrigger() {
  const { user, isUserLoading } = useUser();

  if (isUserLoading || !user) {
    return null;
  }
  
  return <AskAiDialog />;
}
