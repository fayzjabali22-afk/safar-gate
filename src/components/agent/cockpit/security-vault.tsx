
'use client';

import { useState } from 'react';
import { useUser } from '@/firebase';
import { sendPasswordResetEmail, getAuth } from 'firebase/auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Shield, Mail, Phone, KeyRound, Loader2, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

/**
 * @component SecurityVault
 * @description THE REINFORCED SECURITY VAULT (SCR-858)
 * Ensures agent identity verification and secure password lifecycle.
 * Protocol 30: Delegation of reset logic to Firebase Auth Core.
 */
export function SecurityVault() {
  const { user } = useUser();
  const [isResetting, setIsResetting] = useState(false);
  const { toast } = useToast();

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    setIsResetting(true);
    try {
      await sendPasswordResetEmail(getAuth(), user.email);
      toast({ 
        title: 'تم إرسال الرابط السيادي ✅', 
        description: 'راجع بريدك الإلكتروني لإعادة تعيين مفتاح الدخول بأمان.' 
      });
    } catch (error) {
      console.error("[Security Vault] Reset rupture:", error);
      toast({ variant: 'destructive', title: 'فشل الإرسال', description: 'حدث خلل أمني، يرجى المحاولة لاحقاً.' });
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <Card className="border-primary/10 shadow-2xl rounded-[2.5rem] bg-card overflow-hidden">
        <CardHeader className="bg-primary/5 border-b border-primary/10 pb-4">
            <CardTitle className="text-sm font-black text-primary flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" /> الهوية والتحصين السيادي
            </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
            <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-muted/10 rounded-2xl border border-primary/5">
                    <div className="flex items-center gap-3">
                        <div className="bg-primary/10 p-2 rounded-lg"><Mail className="h-4 w-4 text-primary" /></div>
                        <div className="text-right">
                            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">البريد المعتمد</p>
                            <p className="text-xs font-bold font-mono text-foreground">{user?.email || 'N/A'}</p>
                        </div>
                    </div>
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 opacity-50" />
                </div>
                
                <div className="flex items-center justify-between p-4 bg-muted/10 rounded-2xl border border-primary/5">
                    <div className="flex items-center gap-3">
                        <div className="bg-primary/10 p-2 rounded-lg"><Phone className="h-4 w-4 text-primary" /></div>
                        <div className="text-right">
                            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">رقم الاتصال الميداني</p>
                            <p className="text-xs font-bold text-foreground">{user?.phoneNumber || 'غير مربوط'}</p>
                        </div>
                    </div>
                    <span className="text-[8px] font-black text-muted-foreground opacity-40 italic">Audit Locked</span>
                </div>
            </div>

            <Button 
                onClick={handlePasswordReset} 
                disabled={isResetting || !user?.email}
                className="w-full h-14 rounded-2xl bg-background border-2 border-primary/20 text-primary hover:bg-primary/10 font-black gap-2 transition-all shadow-lg active:scale-95"
            >
                {isResetting ? <Loader2 className="h-5 w-5 animate-spin" /> : <><KeyRound className="h-5 w-5" /> طلب إعادة تعيين كلمة المرور</>}
            </Button>
        </CardContent>
    </Card>
  );
}
