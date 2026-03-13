'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { useUserProfile } from '@/hooks/use-user-profile';
import { askAi } from '@/ai/flows/ask-ai-flow';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Bot, Send, User, Loader2, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
};

/**
 * @component AskAiDialog
 * @description THE REINFORCED SOVEREIGN COMMUNICATOR (STERILIZED - V3.5 - SCR-871-FIX)
 * [SCR-871]: Fixed Communication Error by enforcing Context Injection in handleSend.
 * Protocol 16: Sterilized. Protocol 88: Zero-Waste.
 */
export function AskAiDialog() {
  const t = useTranslations('askAi');
  const pathname = usePathname();
  const { profile, isMaster } = useUserProfile();

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // [PROTOCOL 88]: Stabilize Role Detection
  const currentRole = useMemo(() => isMaster ? 'owner' : (profile?.role || 'visitor'), [isMaster, profile?.role]);

  const scrollToBottom = useCallback(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Reset conversation on close
  useEffect(() => {
    if (!isOpen) {
      setMessages([]);
      setInput('');
      setIsLoading(false);
    }
  }, [isOpen]);

  // [PROTOCOL 16]: REINFORCED Action Handler (Context Injected)
  const handleSend = useCallback(async () => {
    if (!input.trim() || isLoading) return;

    const userQuestion = input.trim();
    const messageId = `msg-${Date.now()}`;

    setMessages(prev => [...prev, { id: messageId, role: 'user', content: userQuestion }]);
    setInput('');
    setIsLoading(true);

    try {
      // [SSOT-FIX]: Injected necessary Context to satisfy backend Zod schema
      const { answerText } = await askAi({
        question: userQuestion,
        context: { 
          path: pathname || '/', 
          role: currentRole 
        }
      });

      setMessages(prev => [...prev, { id: `ai-${messageId}`, role: 'assistant', content: answerText }]);
    } catch (error) {
      console.error("[AI Communication Collapse]:", error);
      setMessages(prev => [...prev, { id: `err-${messageId}`, role: 'assistant', content: "عذراً، حدث اضطراب في الاتصال بالنواة السحابية. يرجى المحاولة لاحقاً." }]);
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading, pathname, currentRole]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          className="fixed bottom-20 left-4 z-50 rounded-full h-12 w-12 shadow-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:scale-105 transition-transform"
          size="icon"
        >
          <Sparkles className="h-6 w-6 text-white animate-pulse" />
          <span className="sr-only">{t('openSrOnly')}</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-[400px] h-[500px] flex flex-col p-0 gap-0 overflow-hidden rounded-t-[2rem]">
        <DialogHeader className="p-4 bg-muted/50 border-b">
          <DialogTitle className="flex items-center gap-2 text-primary">
            <Bot className="h-5 w-5" />
            <span className="font-black tracking-tighter">مساعد سفريات</span>
            {isMaster && <Badge className="bg-primary/10 text-primary border-primary/20 text-[8px] font-black uppercase">Master</Badge>}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
          <div className="space-y-4">
            {messages.length === 0 && (
              <div className="text-center text-sm text-muted-foreground mt-10 space-y-2 animate-in fade-in">
                <p className="font-black text-foreground">👋 مرحباً بك في القلعة!</p>
                <p className="text-xs font-bold">
                  {currentRole === 'carrier' ? "أنا مستشارك التقني، كيف أساعدك في إدارة رحلاتك؟" : 
                   currentRole === 'agent' ? "أهلاً بك أيها الوكيل، كيف يمكنني دعم عملياتك الميدانية؟" :
                   currentRole === 'owner' ? "بانتظار أوامرك التحليلية سيدي القائد المرجع." : "أهلاً بك، كيف يمكنني مساعدتك في حجز رحلتك القادمة؟"}
                </p>
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "flex gap-2 animate-in fade-in slide-in-from-bottom-1 duration-300",
                  m.role === 'user' ? "flex-row-reverse" : "flex-row"
                )}
              >
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center shrink-0 border border-primary/10 shadow-sm",
                  m.role === 'user' ? "bg-primary text-primary-foreground" : "bg-muted"
                )}>
                  {m.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4 text-primary" />}
                </div>
                <div className={cn(
                  "p-3 rounded-2xl text-sm max-w-[80%] shadow-sm font-medium",
                  m.role === 'user' ? "bg-primary text-primary-foreground rounded-br-none" : "bg-muted text-foreground rounded-bl-none"
                )}>
                  {m.content}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-2 animate-pulse">
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center border border-primary/10"><Bot className="h-4 w-4 text-primary" /></div>
                <div className="p-3 rounded-2xl bg-muted text-xs font-black flex items-center gap-2">
                  <Loader2 className="h-3 w-3 animate-spin" /> جاري التفكير...
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        <div className="p-4 border-t bg-background">
          <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اكتب سؤالك هنا..."
              className="flex-1 h-11 bg-muted/20 border-primary/10 rounded-xl font-bold text-xs"
              disabled={isLoading}
            />
            <Button type="submit" size="icon" className="h-11 w-11 rounded-xl shadow-lg" disabled={!input.trim() || isLoading}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
