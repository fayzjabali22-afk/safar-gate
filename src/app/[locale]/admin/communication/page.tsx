
'use client';

import { useState } from 'react';
import { useFirestore, useUser } from '@/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { MessageSquare, Send, ShieldCheck, Loader2, Megaphone } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

/**
 * @page SovereignCommPage
 * @description THE BROADCAST HUB (SC-710)
 * [SC-710]: Implementing High-Impact Delivery for Official Alerts.
 */
export default function SovereignCommPage() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const [isSending, setIsSending] = useState(false);

  const [formData, setFormData] = useState({
    userId: '',
    title: '',
    message: '',
    type: 'SOVEREIGN'
  });

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore || !user) return;

    if (!formData.userId || !formData.title || !formData.message) {
      toast({ variant: 'destructive', title: 'بيانات ناقصة', description: 'يرجى تحديد المعرف والعنوان والنص.' });
      return;
    }

    setIsSending(true);
    try {
      // Logic: Inject official record into the target user's notifications sub-collection
      const notifRef = collection(firestore, 'users', formData.userId, 'notifications');
      await addDoc(notifRef, {
        title: formData.title,
        message: formData.message,
        type: 'SOVEREIGN',
        isRead: false,
        isSovereign: true,
        priority: 'urgent',
        createdAt: serverTimestamp(),
        senderId: user.uid
      });

      toast({ title: 'تم بث البلاغ بنجاح ✅', description: 'سيظهر البلاغ بختم ذهبي عند المستخدم.' });
      setFormData({ ...formData, title: '', message: '' });
    } catch (error) {
      toast({ variant: 'destructive', title: 'فشل الإرسال', description: 'تأكد من المعرف الرقمي للمستخدم.' });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in zoom-in-95 duration-500" dir="rtl">
      <header className="border-b pb-6">
        <h1 className="text-3xl font-black tracking-tight flex items-center gap-3 text-slate-900">
          <MessageSquare className="h-8 w-8 text-primary" />
          التواصل السيادي (Broadcaster)
        </h1>
        <p className="text-muted-foreground text-sm mt-1">بث الأوامر والبلاغات الرسمية بختم القلعة الماسي [SC-710].</p>
      </header>

      <Card className="border-2 border-primary/20 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
        <CardHeader className="bg-muted/30 border-b">
          <CardTitle className="text-lg font-black flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-primary" />
            تأسيس بلاغ رسمي
          </CardTitle>
          <CardDescription>سيتم وسم هذا البلاغ برتبة "سيادي" وسيظهر في قمة جرس المستخدم.</CardDescription>
        </CardHeader>
        <form onSubmit={handleBroadcast}>
          <CardContent className="space-y-6 pt-6">
            <div className="space-y-2">
              <Label className="text-xs font-black uppercase text-muted-foreground tracking-widest">معرف المستخدم (UID)</Label>
              <Input 
                placeholder="أدخل المعرف الرقمي للهدف..." 
                value={formData.userId}
                onChange={e => setFormData({...formData, userId: e.target.value})}
                className="font-mono bg-muted/20 border-primary/10"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-black uppercase text-muted-foreground tracking-widest">عنوان البلاغ</Label>
              <Input 
                placeholder="مثال: تنبيه بخصوص الالتزام بالتسعيرة" 
                value={formData.title}
                onChange={e => setFormData({...formData, title: e.target.value})}
                className="font-bold bg-muted/20 border-primary/10"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-black uppercase text-muted-foreground tracking-widest">نص البلاغ السيادي</Label>
              <Textarea 
                placeholder="اكتب التعليمات الرسمية هنا..." 
                value={formData.message}
                onChange={e => setFormData({...formData, message: e.target.value})}
                className="h-32 bg-muted/20 border-primary/10 resize-none font-medium"
              />
            </div>
          </CardContent>
          <CardFooter className="bg-muted/10 border-t p-6">
            <Button type="submit" className="w-full h-14 text-xl font-black gap-2 shadow-lg" disabled={isSending}>
              {isSending ? <Loader2 className="h-6 w-6 animate-spin" /> : <><Send className="h-6 w-6" /> بث البلاغ بختم القلعة</>}
            </Button>
          </CardFooter>
        </form>
      </Card>

      <div className="p-4 bg-primary/5 rounded-xl border border-primary/10 flex items-center gap-3">
        <ShieldCheck className="h-5 w-5 text-primary" />
        <p className="text-[10px] text-muted-foreground leading-relaxed">
          هذا الإجراء يتطلب ختم <strong>sovereignComm</strong>. كافة البلاغات المرسلة تُحفظ للأبد في سجل الرقابة لأغراض التدقيق والمحاسبة.
        </p>
      </div>
    </div>
  );
}
