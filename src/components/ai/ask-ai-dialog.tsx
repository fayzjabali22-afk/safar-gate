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
import { cn, triggerHaptic } from '@/lib/utils';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
};

/**
 * @component AskAiDialog
 * @description THE REINFORCED SOVEREIGN COMMUNICATOR (STERILIZED - V6.0 - SCR-884)
 * [SCR-884]: Time Core Calibration & Anti-Chattiness Protocol.
 * [PROTOCOL 16]: Diamond Sterilization. [PROTOCOL 88]: Zero-Waste.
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
    if (messages.length > 0) scrollToBottom();
  }, [messages, scrollToBottom]);

  // [SCR-880]: Context Synchronization - Kills old memory on path change
  useEffect(() => {
    if (isOpen) {
      setMessages([]);
      setInput('');
      setIsLoading(false);
    }
  }, [isOpen, pathname]);

  const handleSend = useCallback(async () => {
    const questionText = input.trim();
    // [SCR-884]: Anti-Chattiness Pulse Guard
    if (!questionText || isLoading) return;

    const messageId = `msg-${Date.now()}`;
    setMessages(prev => [...prev, { id: messageId, role: 'user', content: questionText }]);
    setInput('');
    setIsLoading(true);
    triggerHaptic('light');

    try {
      const { answerText } = await askAi({
        question: questionText,
        context: { 
          path: String(pathname || '/'), 
          role: String(currentRole) 
        }
      });

      let finalAnswer = answerText;

      // [ORPHAN_QUERY] Detection - Forensic Documentation
      if (answerText.includes('[ORPHAN_QUERY]')) {
          finalAnswer = answerText.replace('[ORPHAN_QUERY]', '').trim();
          try {
              if (typeof window !== 'undefined') {
                  const orphans = JSON.parse(localStorage.getItem('safar_ai_orphans') || '[]');
                  orphans.push({ 
                    question: questionText, 
                    path: pathname, 
                    role: currentRole, 
                    // [SCR-884]: Time Core Calibration - UTC ISO standard
                    timestamp: new Date().toISOString() 
                  });
                  localStorage.setItem('safar_ai_orphans', JSON.stringify(orphans.slice(-50)));
              }
          } catch (e) {
              console.warn("[Immune System]: Orphan documentation suppressed.");
          }
      }

      setMessages(prev => [...prev, { id: `ai-${messageId}`, role: 'assistant', content: finalAnswer }]);
      triggerHaptic('success');
    } catch (error: any) {
      setMessages(prev => [...prev, { id: `err-${messageId}`, role: 'assistant', content: "عذراً، واجهتُ صعوبة في الاتصال بالنواة السحابية. يرجى المحاولة بعد لحظات." }]);
      triggerHaptic('heavy');
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading, pathname, currentRole]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          className="fixed bottom-20 left-4 z-50 rounded-full h-12 w-12 shadow-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:scale-105 active:scale-95 transition-all"
          size="icon"
        >
          <Sparkles className="h-6 w-6 text-white animate-pulse" />
          <span className="sr-only">{t('openSrOnly')}</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-[400px] h-[550px] flex flex-col p-0 gap-0 overflow-hidden rounded-t-[2.5rem] border-primary/20 shadow-2xl">
        <DialogHeader className="p-4 bg-muted/50 border-b">
          <DialogTitle className="flex items-center gap-2 text-primary">
            <Bot className="h-5 w-5" />
            <span className="font-black tracking-tighter">مساعد سفريات الماسي</span>
            {isMaster && <Badge className="bg-primary/10 text-primary border-primary/20 text-[8px] font-black uppercase">Master</Badge>}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
          <div className="space-y-4">
            {messages.length === 0 && (
              <div className="text-center text-sm text-muted-foreground mt-10 space-y-3 animate-in fade-in">
                <div className="bg-primary/10 p-3 rounded-full w-fit mx-auto border border-primary/20">
                    <Bot className="h-8 w-8 text-primary" />
                </div>
                <p className="font-black text-foreground">👋 مرحباً بك في القلعة!</p>
                <p className="text-[10px] font-bold px-6 text-center">
                  {currentRole === 'carrier' ? "أنا مرشدك الرحيم، كيف أساعدك في إدارة أسطولك اليوم؟" : 
                   currentRole === 'agent' ? "أهلاً بك أيها الوكيل الاستراتيجي، ماذا نحتاج لإنجازه الآن؟" :
                   currentRole === 'owner' ? "بانتظار أوامرك سيدي القائد المرجع الأعلى." : "أهلاً بك، كيف أساعدك في حجز رحلتك الدولية القادمة؟"}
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
                  "p-3 rounded-2xl text-[13px] max-w-[85%] shadow-sm font-medium leading-relaxed",
                  m.role === 'user' ? "bg-primary text-primary-foreground rounded-br-none" : "bg-muted text-foreground rounded-bl-none"
                )}>
                  {m.content}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-2 animate-pulse">
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center border border-primary/10"><Bot className="h-4 w-4 text-primary" /></div>
                <div className="p-3 rounded-2xl bg-muted text-[11px] font-black flex items-center gap-2">
                  <Loader2 className="h-3 w-3 animate-spin" /> جاري مراجعة الدستور...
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
              placeholder="اكتب استفسارك هنا..."
              className="flex-1 h-12 bg-muted/20 border-primary/10 rounded-2xl font-bold text-xs"
              disabled={isLoading}
            />
            <Button type="submit" size="icon" className="h-12 w-12 rounded-2xl shadow-lg" disabled={!input.trim() || isLoading}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
