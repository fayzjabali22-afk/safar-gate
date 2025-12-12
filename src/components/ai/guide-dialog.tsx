
'use client';

import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { getRelevantGuide, type Guide, type GuideStep } from '@/ai/guide-engine';
import { useToast } from '@/hooks/use-toast';
import { textToSpeech } from '@/ai/flows/text-to-speech-flow';
import { Button } from '@/components/ui/button';
import { Bot, Loader2, Volume2, StepForward, X, Play, Pause } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';


interface GuideDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

// ** NEW: InteractiveTour Component **
function InteractiveTour({ guide, onTourEnd }: { guide: Guide; onTourEnd: () => void }) {
  const { toast } = useToast();
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [highlightedElement, setHighlightedElement] = useState<HTMLElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const activeStep = guide.steps[activeStepIndex];

  // --- Audio Handling ---
  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;
    const handleAudioEnd = () => setIsSpeaking(false);
    audio.addEventListener('ended', handleAudioEnd);
    return () => {
      audio.removeEventListener('ended', handleAudioEnd);
      audio.pause();
    };
  }, []);
  
  const playStepAudio = async (step: GuideStep) => {
    setIsSpeaking(true);
    try {
        const { audioDataUri } = await textToSpeech({ text: step.text });
        if (audioRef.current) {
            audioRef.current.src = audioDataUri;
            audioRef.current.play();
        }
    } catch (error) {
        console.error('Text-to-speech failed:', error);
        toast({
            variant: 'destructive',
            title: 'فشل تشغيل الصوت',
        });
        setIsSpeaking(false);
    }
  };
  
  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsSpeaking(false);
    }
  };


  // --- Step Logic & Highlighting ---
  useEffect(() => {
    stopAudio();
    const currentSelector = guide.steps[activeStepIndex]?.selector;
    if (currentSelector) {
      const element = document.querySelector(currentSelector) as HTMLElement;
      setHighlightedElement(element);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        playStepAudio(guide.steps[activeStepIndex]);
      }
    } else {
      setHighlightedElement(null);
    }
    
    // Cleanup function for when the component unmounts or step changes
    return () => {
       stopAudio();
    };

  }, [activeStepIndex, guide.steps]);

  const goToNextStep = () => {
    if (activeStepIndex < guide.steps.length - 1) {
      setActiveStepIndex(prev => prev + 1);
    } else {
      onTourEnd(); // End of tour
    }
  };
  
  // FIX: Use useEffect to handle side-effects like ending the tour
  // when an element is not found, preventing state updates during render.
  useEffect(() => {
      if (!highlightedElement) {
          if (activeStepIndex < guide.steps.length - 1) {
              const timer = setTimeout(goToNextStep, 50); // Try next step after a short delay
              return () => clearTimeout(timer);
          } else {
              onTourEnd();
          }
      }
  }, [highlightedElement, activeStepIndex, guide.steps.length, onTourEnd]);

  if (!highlightedElement) {
      return null;
  }

  return (
    <Popover open={true}>
      <PopoverTrigger asChild>
         <div 
            className="fixed inset-0 bg-black/50 z-[100] transition-opacity duration-300"
            style={{ 
              clipPath: `path('${getHighlightPath(highlightedElement)}')`
            }}
            onClick={onTourEnd}
          />
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="center"
        className="z-[101] w-80 shadow-2xl border-primary"
        style={getPopoverPosition(highlightedElement)}
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <div className="space-y-3">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2">
                <Bot className="h-5 w-5 text-primary" />
                <h4 className="font-semibold">{guide.title}</h4>
            </div>
            <div className="text-xs font-bold text-muted-foreground">
                {activeStepIndex + 1}/{guide.steps.length}
            </div>
          </div>
          <p className="text-sm leading-relaxed">{activeStep.text}</p>
          <div className="flex justify-between items-center pt-2">
             <Button variant="ghost" size="icon" onClick={() => isSpeaking ? stopAudio() : playStepAudio(activeStep)}>
                {isSpeaking ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
             </Button>
             <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={onTourEnd}>
                    <X className="ml-1 h-4 w-4" /> إنهاء الجولة
                </Button>
                <Button size="sm" onClick={goToNextStep}>
                    <StepForward className="ml-1 h-4 w-4" /> 
                    {activeStepIndex === guide.steps.length - 1 ? 'فهمت' : 'التالي'}
                </Button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// --- Helper functions for positioning ---
function getHighlightPath(element: HTMLElement) {
    const rect = element.getBoundingClientRect();
    const invertedRect = `M0,0 H${window.innerWidth} V${window.innerHeight} H0z 
                           M${rect.left - 4},${rect.top - 4} 
                           h${rect.width + 8} 
                           v${rect.height + 8} 
                           h-${rect.width + 8}z`;
    return invertedRect;
}

function getPopoverPosition(element: HTMLElement): React.CSSProperties {
    const rect = element.getBoundingClientRect();
    const popoverHeight = 150; // Estimated height of popover
    
    // Prefer to show below the element
    if (rect.bottom + popoverHeight < window.innerHeight) {
        return {
            top: `${rect.bottom + 10}px`,
            left: `${rect.left + rect.width / 2}px`,
            transform: 'translateX(-50%)',
        };
    }
    // Otherwise, show above
    return {
        top: `${rect.top - popoverHeight - 10}px`,
        left: `${rect.left + rect.width / 2}px`,
        transform: 'translateX(-50%)',
    };
}


// --- Main Dialog Component ---
export function GuideDialog({ isOpen, onOpenChange }: GuideDialogProps) {
  const pathname = usePathname();
  const [guide, setGuide] = useState<Guide | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [tourActive, setTourActive] = useState(false);

  const startTour = () => {
    setIsLoading(true);
    onOpenChange(false); // Close the initial dialog
    
    setTimeout(() => {
        let context = pathname.split('/').filter(Boolean).pop() || 'dashboard';
        
        // Refined admin context detection
        if (pathname.startsWith('/admin')) {
             context = 'admin'; // default admin
             if(pathname === '/admin') context = 'admin_dashboard';
             if (pathname.includes('/users')) context = 'admin_users';
             if (pathname.includes('/trips')) context = 'admin_trips';
        }
        // Refined carrier context detection
        else if (pathname.startsWith('/carrier')) {
            context = pathname.split('/').pop() || 'carrier';
            if(context === 'carrier') context = 'carrier_dashboard'; // Map base /carrier to dashboard
        }

        const relevantGuide = getRelevantGuide(context);
        setGuide(relevantGuide);
        setIsLoading(false);
        if (relevantGuide) {
            setTourActive(true);
        }
    }, 300);
  };
  
  const handleTourEnd = () => {
      setTourActive(false);
      setGuide(null);
  }

  // Effect to close tour if main dialog is forced closed
  useEffect(() => {
      if (!isOpen) {
          handleTourEnd();
      }
  }, [isOpen]);


  return (
    <>
      <Dialog open={isOpen && !tourActive} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bot className="h-6 w-6 text-primary" />
              المرشد السياقي الذكي
            </DialogTitle>
            <DialogDescription>
              هل تود بدء جولة إرشادية تفاعلية في هذه الشاشة؟
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 text-center">
            <p className="text-sm text-muted-foreground">
                سيقوم المرشد بتسليط الضوء على العناصر المهمة وشرحها لك خطوة بخطوة.
            </p>
          </div>
           <DialogFooter>
                <Button variant="ghost" onClick={() => onOpenChange(false)}>ليس الآن</Button>
                <Button onClick={startTour} disabled={isLoading}>
                    {isLoading ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Play className="ml-2 h-4 w-4" />}
                    ابدأ الجولة
                </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {tourActive && guide && <InteractiveTour guide={guide} onTourEnd={handleTourEnd} />}
    </>
  );
}
