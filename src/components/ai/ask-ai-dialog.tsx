'use client';

import { useState, useRef, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, Send, Bot, User } from 'lucide-react';
import { askAi } from '@/ai/flows/ask-ai-flow';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback } from '../ui/avatar';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface AskAiDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export function AskAiDialog({ isOpen, onOpenChange }: AskAiDialogProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { toast } = useToast();

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
  }, []);
  
  useEffect(() => {
      // Scroll to bottom when messages change
      if (scrollAreaRef.current) {
        scrollAreaRef.current.scrollTo({
            top: scrollAreaRef.current.scrollHeight,
            behavior: 'smooth'
        });
      }
  }, [messages])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { id: Date.now().toString(), role: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const result = await askAi({ question: input, context: pathname });
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: result.answerText,
      };
      setMessages(prev => [...prev, assistantMessage]);

      if (audioRef.current) {
        audioRef.current.src = result.answerAudioUri;
        audioRef.current.play();
      }

    } catch (error) {
      console.error('Ask AI failed:', error);
      toast({
        variant: 'destructive',
        title: 'فشل الاتصال بالذكاء الاصطناعي',
        description: 'حدث خطأ أثناء محاولة الحصول على إجابة.',
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  useEffect(() => {
    // Reset state when dialog opens
    if (isOpen) {
      setMessages([]);
      setInput('');
      setIsLoading(false);
    } else {
        // Stop audio when dialog closes
        if(audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
        }
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg h-[70vh] flex flex-col p-0 gap-0">
        <DialogHeader className="p-4 border-b">
          <DialogTitle className="flex items-center gap-2">
            <Bot className="h-6 w-6 text-primary" />
            اسأل الذكاء الاصطناعي
          </DialogTitle>
          <DialogDescription>
            مساعدك الذكي للإجابة على استفساراتك حول النظام.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 bg-muted/20 p-4" ref={scrollAreaRef}>
          <div className="space-y-4">
            {messages.map(message => (
              <div key={message.id} className={`flex items-start gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {message.role === 'assistant' && (
                  <Avatar className="h-8 w-8">
                    <AvatarFallback><Bot /></AvatarFallback>
                  </Avatar>
                )}
                <div className={`rounded-lg px-4 py-2 max-w-[80%] ${message.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-background'}`}>
                  <p className="text-sm whitespace-pre-wrap">{message.text}</p>
                </div>
                 {message.role === 'user' && (
                  <Avatar className="h-8 w-8">
                    <AvatarFallback><User /></AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))}
            {isLoading && (
              <div className="flex items-start gap-3 justify-start">
                 <Avatar className="h-8 w-8">
                    <AvatarFallback><Bot /></AvatarFallback>
                  </Avatar>
                  <div className="rounded-lg px-4 py-2 bg-background flex items-center">
                    <Loader2 className="h-5 w-5 text-primary animate-spin" />
                  </div>
              </div>
            )}
          </div>
        </ScrollArea>
        
        <DialogFooter className="p-4 border-t bg-background">
          <form onSubmit={handleSubmit} className="flex w-full items-center space-x-2 rtl:space-x-reverse">
            <Input
              id="message-input"
              placeholder="اكتب سؤالك هنا..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isLoading}
              className="flex-1"
            />
            <Button type="submit" size="icon" disabled={isLoading || !input.trim()}>
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span className="sr-only">إرسال</span>
            </Button>
          </form>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
