'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Bot } from 'lucide-react';
import { AskAiDialog } from './ask-ai-dialog';
import { useUser } from '@/firebase';

export function AskAiTrigger() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { user, isUserLoading } = useUser();

  // Do not render the button if the user is not logged in.
  if (isUserLoading || !user) {
    return null;
  }
  
  return (
    <>
      <div className="fixed bottom-4 left-4 z-50">
        <Button
          size="icon"
          className="h-14 w-14 rounded-full shadow-2xl bg-primary hover:bg-primary/80"
          onClick={() => setIsDialogOpen(true)}
        >
          <Bot className="h-7 w-7 text-primary-foreground" />
          <span className="sr-only">اسأل الذكاء الاصطناعي</span>
        </Button>
      </div>
      <AskAiDialog isOpen={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </>
  );
}
