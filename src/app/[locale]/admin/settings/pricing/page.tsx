
'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useFirestore, useAuth } from '@/firebase';
import { collection, getDocs, doc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { PricingRule } from '@/lib/data';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Loader2, Globe, Coins, ShieldCheck, Save, Clock, Lock, RefreshCw, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTranslations } from 'next-intl';
import { COUNTRY_CODE_MAP } from '@/lib/constants';

/**
 * @page PricingSettingsPage
 * @description THE REINFORCED FINANCIAL VAULT (SC-640 - ABSOLUTE FREEDOM)
 * [SC-640]: Implemented Tabs-based Sovereign Control Room with PIN protection.
 */
export default function PricingSettingsPage() {
  const firestore = useFirestore();
  const auth = useAuth();
  const tError = useTranslations('errorDictionary');
  const tCommon = useTranslations('common');
  const [rules, setRules] = useState<PricingRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPinVerified, setIsPinVerified] = useState(false);
  const [pin, setPin] = useState('');
  const [isSaving, setIsSaving] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchRules = useCallback(async () => {
    if (!firestore) return;
    setLoading(true);
    try {
      const snap = await getDocs(collection(firestore, 'pricing_rules'));
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as PricingRule));
      setRules(data);
    } catch (e) {
      console.error("Pricing Registry Pulse Lost:", e);
    } finally {
      setLoading(false);
    }
  }, [firestore]);

  useEffect(() => {
    if (firestore) fetchRules();
  }, [firestore, fetchRules]);

  const handleVerifyPin = () => {
    // Protocol 30: Sovereign PIN access
    if (pin === '2026') {
        setIsPinVerified(true);
        toast({ title: "تم تأمين الجلسة السيادية ✅" });
    } else {
        toast({ variant: "destructive", title: "رمز العبور غير صحيح" });
    }
  };

  const handleUpdateField = (id: string, field: keyof PricingRule, value: any) => {
    setRules(prev => prev.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  const handleSaveBatch = async (rule: PricingRule) => {
    if (!firestore || !auth.currentUser) return;
    
    setIsSaving(rule.id);
    const adminId = auth.currentUser.uid;
    const adminEmail = auth.currentUser.email || 'Unknown Admin';

    try {
      // Protocol 88: Atomic Save with Ledger Logging
      const batch = writeBatch(firestore);
      const ruleRef = doc(firestore, 'pricing_rules', rule.id);
      const logRef = doc(collection(firestore, 'admin_logs'));
      
      batch.set(ruleRef, {
        ...rule,
        updatedAt: serverTimestamp()
      }, { merge: true });

      batch.set(logRef, {
          action: 'PRICING_UPDATE',
          targetUserId: rule.id,
          adminId: adminId,
          adminEmail: adminEmail,
          timestamp: serverTimestamp(),
          reason: `تعديل الدستور المالي: ${rule.countryName} (حرية التسعير المطلقة)`,
          snapshot: {
              old: rules.find(r => r.id === rule.id) || null,
              new: rule,
          },
          freezeType: 'financial'
      });

      await batch.commit();
      
      toast({ title: tCommon('success'), description: `تم إنفاذ موازين ${rule.countryName} بنجاح.` });
    } catch (error: any) {
      toast({ 
          variant: 'destructive', 
          title: tCommon('error'), 
          description: tError(error.message || 'DEFAULT') 
      });
    } finally {
      setIsSaving(null);
    }
  };

  if (!isPinVerified) {
      return (
          <div className="flex items-center justify-center min-h-[60vh] p-4">
              <Card className="w-full max-w-sm border-primary/20 shadow-2xl animate-in zoom-in duration-300">
                  <CardHeader className="text-center">
                      <Lock className="h-12 w-12 text-primary mx-auto mb-2 animate-pulse" />
                      <CardTitle className="text-2xl font-black">غرفة السيادة المالية</CardTitle>
                      <CardDescription>أدخل رمز العبور السيادي لتعديل موازين القلعة.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                      <Input 
                        type="password" 
                        placeholder="****" 
                        className="text-center text-3xl font-black tracking-[0.5em] h-16 border-2 focus:ring-primary"
                        value={pin}
                        onChange={e => setPin(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleVerifyPin()}
                      />
                      <Button onClick={handleVerifyPin} className="w-full h-12 font-bold text-lg shadow-lg">فك التشفير السيادي</Button>
                  </CardContent>
              </Card>
          </div>
      );
  }

  return (
    <div className="p-2 md:p-8 space-y-8 animate-in fade-in duration-700" dir="rtl">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
            <h1 className="text-4xl font-black text-foreground flex items-center gap-3 tracking-tighter">
                <Globe className="w-10 h-10 text-primary animate-pulse" />
                البنك المركزي للقلعة
            </h1>
            <p className="text-muted-foreground text-sm mt-1 font-medium">إدارة الاشتراكات والعمولات وفترات السماح بحرية سيادية مطلقة [SC-640].</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchRules} className="gap-2 font-bold">
            <RefreshCw className={loading ? "animate-spin" : ""} /> تحديث النبضة
        </Button>
      </div>

      {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 opacity-30">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
              <p className="font-black">جاري استحضار الدستور المالي...</p>
          </div>
      ) : (
          <Tabs defaultValue={rules[0]?.id} className="w-full">
              <TabsList className="bg-muted/50 p-1 mb-8 flex flex-wrap h-auto gap-2 border">
                  {rules.map(rule => (
                      <TabsTrigger key={rule.id} value={rule.id} className="font-black px-6 py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                          {rule.countryName}
                      </TabsTrigger>
                  ))}
              </TabsList>

              {rules.map(rule => (
                  <TabsContent key={rule.id} value={rule.id} className="animate-in slide-in-from-bottom-4">
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                          {/* 1. Global Settings Card */}
                          <Card className="lg:col-span-2 border-primary/10 shadow-xl bg-card/50 backdrop-blur-md relative overflow-hidden">
                              <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
                              <CardHeader>
                                  <CardTitle className="flex items-center gap-2 text-xl font-black">
                                      <ShieldCheck className="h-6 w-6 text-primary" />
                                      موازين {rule.countryName}
                                  </CardTitle>
                                  <CardDescription>التحكم الجغرافي الكامل في الرسوم والزمن لقطاع {rule.id}.</CardDescription>
                              </CardHeader>
                              <CardContent className="space-y-8">
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                      <div className="space-y-3">
                                          <Label className="text-xs font-black uppercase text-muted-foreground flex items-center gap-2">
                                              <Coins className="h-4 w-4" /> اشتراك الناقل ({rule.currency})
                                          </Label>
                                          <Input 
                                            type="number" 
                                            value={rule.carrierSubscriptionFee} 
                                            onChange={e => handleUpdateField(rule.id, 'carrierSubscriptionFee', parseFloat(e.target.value))}
                                            className="text-2xl font-black h-14 bg-muted/20 border-primary/20"
                                          />
                                          <p className="text-[10px] text-muted-foreground">الرسوم الشهرية التي تُخصم من محفظة القائد.</p>
                                      </div>
                                      <div className="space-y-3">
                                          <Label className="text-xs font-black uppercase text-muted-foreground flex items-center gap-2">
                                              <Coins className="h-4 w-4" /> عمولة المسافر ({rule.currency})
                                          </Label>
                                          <Input 
                                            type="number" 
                                            value={rule.travelerCommissionFee} 
                                            onChange={e => handleUpdateField(rule.id, 'travelerCommissionFee', parseFloat(e.target.value))}
                                            className="text-2xl font-black h-14 bg-muted/20 border-primary/20"
                                          />
                                          <p className="text-[10px] text-muted-foreground">رسوم الوساطة الثابتة لكل تذكرة يتم تأكيدها.</p>
                                      </div>
                                  </div>

                                  <div className="pt-6 border-t border-dashed">
                                      <div className="flex items-center justify-between p-4 bg-amber-50/5 rounded-xl border border-amber-500/20">
                                          <div className="space-y-1">
                                              <Label className="text-sm font-black text-amber-600 flex items-center gap-2">
                                                  <Clock className="h-4 w-4" /> فترة السماح المجانية (يوم)
                                              </Label>
                                              <p className="text-[10px] text-muted-foreground">يتم ختم هذا التاريخ آلياً في السحاب لكل منتسب جديد من {rule.countryName}.</p>
                                          </div>
                                          <Input 
                                            type="number" 
                                            value={rule.trialOverrideDays} 
                                            onChange={e => handleUpdateField(rule.id, 'trialOverrideDays', parseInt(e.target.value))}
                                            className="w-32 text-center text-3xl font-black h-16 border-amber-500/30"
                                          />
                                      </div>
                                  </div>

                                  <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl">
                                      <div className="flex items-center gap-3">
                                          <Switch checked={rule.isActive} onCheckedChange={c => handleUpdateField(rule.id, 'isActive', c)} />
                                          <div>
                                              <p className="text-sm font-bold">تفعيل السوق في {rule.countryName}</p>
                                              <p className="text-[10px] text-muted-foreground">تعطيل هذا الخيار سيجمد كافة عمليات البحث والحجز في هذا القطاع.</p>
                                          </div>
                                      </div>
                                      <Badge variant={rule.isActive ? 'default' : 'destructive'} className="font-black">
                                          {rule.isActive ? 'سوق نشط' : 'سوق مجمد'}
                                      </Badge>
                                  </div>
                              </CardContent>
                              <div className="p-6 bg-muted/10 border-t">
                                  <Button 
                                    onClick={() => handleSaveBatch(rule)} 
                                    disabled={isSaving === rule.id}
                                    className="w-full h-14 text-xl font-black gap-3 shadow-xl hover:scale-[1.01] transition-transform"
                                  >
                                      {isSaving === rule.id ? <Loader2 className="h-6 w-6 animate-spin" /> : <Save className="h-6 w-6" />}
                                      إنفاذ الموازين المالية لـ {rule.countryName}
                                  </Button>
                              </div>
                          </Card>

                          {/* 2. Intelligence Side Card */}
                          <div className="space-y-6">
                              <Card className="border-accent/20 bg-accent/5">
                                  <CardHeader>
                                      <CardTitle className="text-sm font-black flex items-center gap-2">
                                          <AlertTriangle className="h-4 w-4 text-amber-600" />
                                          بروتوكول الذرية
                                      </CardTitle>
                                  </CardHeader>
                                  <CardContent className="text-xs leading-relaxed text-muted-foreground">
                                      أيها القائد، أي تعديل هنا سيقوم فوراً بـ:
                                      <ul className="list-decimal mr-4 mt-2 space-y-2 font-medium">
                                          <li>تحديث النواة السحابية للتحكم بالزمن.</li>
                                          <li>تغيير قيمة "المطلوب دفعه الآن" للمسافرين.</li>
                                          <li>توثيق لقطة جنائية (Snapshot) بالقيم القديمة والجديدة في سجل الرقابة.</li>
                                      </ul>
                                  </CardContent>
                              </Card>
                              
                              <Card className="border-primary/10">
                                  <CardHeader>
                                      <CardTitle className="text-sm font-black uppercase tracking-widest">معلومات القطاع</CardTitle>
                                  </CardHeader>
                                  <CardContent className="space-y-4">
                                      <div className="flex justify-between text-xs">
                                          <span className="opacity-60">رمز الدولة:</span>
                                          <span className="font-mono font-bold text-primary">{rule.id}</span>
                                      </div>
                                      <div className="flex justify-between text-xs">
                                          <span className="opacity-60">العملة السيادية:</span>
                                          <span className="font-bold">{rule.currency}</span>
                                      </div>
                                      <div className="flex justify-between text-xs border-t pt-2 mt-2">
                                          <span className="opacity-60">آخر تحديث:</span>
                                          <span className="font-mono text-[10px]">{rule.updatedAt?.toDate?.()?.toLocaleString('ar-EG') || '---'}</span>
                                      </div>
                                  </CardContent>
                              </Card>
                          </div>
                      </div>
                  </TabsContent>
              ))}
          </Tabs>
      )}
    </div>
  );
}
