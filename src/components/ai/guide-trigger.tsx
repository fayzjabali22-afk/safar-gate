'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Bot } from 'lucide-react';
import { GuideDialog } from './guide-dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export function GuideTrigger() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="fixed bottom-6 left-6 z-50">
              <Button
                size="icon"
                className="h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-110"
                onClick={() => setIsDialogOpen(true)}
              >
                <Bot className="h-7 w-7" />
              </Button>
            </div>
          </TooltipTrigger>
          <TooltipContent side="right" className="bg-primary text-primary-foreground">
            <p>المرشد الذكي</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <GuideDialog isOpen={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </>
  );
}
