'use client';

import { useEffect, useState, useCallback } from 'react';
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
import { Loader2, Globe, Coins, ShieldCheck, Save, Clock, RefreshCw, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTranslations } from 'next-intl';
import { useUserProfile } from '@/hooks/use-user-profile';

/**
 * @page PricingSettingsPage
 * @description THE DIAMOND FINANCIAL VAULT (SC-666-OPEN)
 * [SC-666]: PIN verification REMOVED by Sovereign Order. 
 * Protocol 16: Sterilized paths. Fixed '@/tabs' error.
 * Protocol 88: Memoized saving operations.
 */
export default function PricingSettingsPage() {
  const firestore = useFirestore();
  const auth = useAuth();
  const { profile } = useUserProfile();
  const tError = useTranslations('errorDictionary');
  const tCommon = useTranslations('common');
  const { toast } = useToast();

  const [rules, setRules] = useState<PricingRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState<string | null>(null);

  // [PROTOCOL 16]: Memoized Fetching to avoid network noise
  const fetchRules = useCallback(async () => {
    if (!firestore) return;
    setLoading(true);
    try {
      const snap = await getDocs(collection(firestore, 'pricing_rules'));
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as PricingRule));
      setRules(data);
    } catch (e) {
      console.error("[Sovereign Pricing] Pulse Lost:", e);
    } finally {
      setLoading(false);
    }
  }, [firestore]);

  useEffect(() => {
    fetchRules();
  }, [fetchRules]);

  const handleUpdateField = useCallback((id: string, field: keyof PricingRule, value: any) => {
    setRules(prev => prev.map(r => r.id === id ? { ...r, [field]: value } : r));
  }, []);

  // [PROTOCOL 88]: Atomic Batch Write
  const handleSaveBatch = useCallback(async (rule: PricingRule) => {
    if (!firestore || !auth.currentUser) return;
    
    setIsSaving(rule.id);
    try {
      const batch = writeBatch(firestore);
      const ruleRef = doc(firestore, 'pricing_rules', rule.id);
      
      batch.set(ruleRef, {
        ...rule,
        updatedAt: serverTimestamp()
      }, { merge: true });

      await batch.commit();
      toast({ title: tCommon('success'), description: `تم إنفاذ موازين ${rule.countryName} بنجاح.` });
    } catch (error: any) {
      toast({ variant: 'destructive', title: tCommon('error'), description: tError(error.message || 'DEFAULT') });
    } finally {
      setIsSaving(null);
    }
  }, [firestore, auth.currentUser, tCommon, tError, toast]);

  return (
    <div className="p-2 md:p-8 space-y-8 animate-in fade-in duration-700" dir="rtl">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
            <h1 className="text-4xl font-black text-foreground flex items-center gap-3 tracking-tighter">
                <Globe className="w-10 h-10 text-primary animate-pulse" />
                البنك المركزي للقلعة
            </h1>
            <p className="text-muted-foreground text-sm mt-1 font-medium">إدارة الرسوم والزمن بسيادة مطلقة ودخول حر للمالك.</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchRules} className="gap-2 font-bold h-10 border-primary/20">
            <RefreshCw className={loading ? "animate-spin" : "h-4 w-4"} /> تحديث النبضة المالية
        </Button>
      </div>

      {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4 opacity-30">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
              <p className="font-black animate-pulse">جاري استحضار الدستور المالي...</p>
          </div>
      ) : (
          <Tabs defaultValue={rules[0]?.id} className="w-full">
              <TabsList className="bg-card border p-1 mb-8 flex flex-wrap h-auto gap-2 rounded-xl shadow-inner">
                  {rules.map(rule => (
                      <TabsTrigger key={rule.id} value={rule.id} className="font-black px-8 py-3 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all">
                          {rule.countryName}
                      </TabsTrigger>
                  ))}
              </TabsList>

              {rules.map(rule => (
                  <TabsContent key={rule.id} value={rule.id} className="animate-in slide-in-from-bottom-4 duration-500">
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                          <Card className="lg:col-span-2 border-primary/10 shadow-2xl bg-card/50 backdrop-blur-md relative overflow-hidden rounded-2xl">
                              <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
                              <CardHeader className="bg-muted/30 border-b">
                                  <CardTitle className="flex items-center gap-2 text-xl font-black">
                                      <ShieldCheck className="h-6 w-6 text-primary" />
                                      موازين قطاع {rule.countryName}
                                  </CardTitle>
                                  <CardDescription className="text-xs">التحكم الجغرافي الكامل في الرسوم والزمن لقطاع {rule.id}.</CardDescription>
                              </CardHeader>
                              <CardContent className="space-y-8 p-6">
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                      <div className="space-y-3">
                                          <Label className="text-[10px] font-black uppercase text-muted-foreground flex items-center gap-2 tracking-widest">
                                              <Coins className="h-4 w-4" /> اشتراك الناقل ({rule.currency})
                                          </Label>
                                          <Input 
                                            type="number" 
                                            value={rule.carrierSubscriptionFee} 
                                            onChange={e => handleUpdateField(rule.id, 'carrierSubscriptionFee', parseFloat(e.target.value))}
                                            className="text-2xl font-black h-16 bg-muted/20 border-primary/10 focus:border-primary transition-all"
                                          />
                                      </div>
                                      <div className="space-y-3">
                                          <Label className="text-[10px] font-black uppercase text-muted-foreground flex items-center gap-2 tracking-widest">
                                              <Coins className="h-4 w-4" /> عمولة المسافر ({rule.currency})
                                          </Label>
                                          <Input 
                                            type="number" 
                                            value={rule.travelerCommissionFee} 
                                            onChange={e => handleUpdateField(rule.id, 'travelerCommissionFee', parseFloat(e.target.value))}
                                            className="text-2xl font-black h-16 bg-muted/20 border-primary/10 focus:border-primary transition-all"
                                          />
                                      </div>
                                  </div>

                                  <div className="pt-6 border-t border-dashed border-primary/10">
                                      <div className="flex items-center justify-between p-5 bg-amber-50/5 rounded-2xl border border-amber-500/20">
                                          <div className="space-y-1">
                                              <Label className="text-sm font-black text-amber-600 flex items-center gap-2">
                                                  <Clock className="h-4 w-4" /> فترة السماح المجانية (يوم)
                                              </Label>
                                              <p className="text-[10px] text-muted-foreground leading-relaxed">يتم ختم هذا التاريخ آلياً في السحاب لكل منتسب جديد كفترة إطلاق تجريبي.</p>
                                          </div>
                                          <Input 
                                            type="number" 
                                            value={rule.trialOverrideDays} 
                                            onChange={e => handleUpdateField(rule.id, 'trialOverrideDays', parseInt(e.target.value))}
                                            className="w-32 text-center text-3xl font-black h-16 border-amber-500/30 bg-background"
                                          />
                                      </div>
                                  </div>

                                  <div className="flex items-center justify-between p-5 bg-muted/30 rounded-2xl border border-primary/5">
                                      <div className="flex items-center gap-4">
                                          <Switch checked={rule.isActive} onCheckedChange={c => handleUpdateField(rule.id, 'isActive', c)} />
                                          <div>
                                              <p className="text-sm font-bold">تفعيل السوق في {rule.countryName}</p>
                                              <p className="text-[10px] text-muted-foreground">تعطيل هذا الخيار سيجمد كافة العمليات والبحث في هذا القطاع فوراً.</p>
                                          </div>
                                      </div>
                                      <Badge variant={rule.isActive ? 'default' : 'destructive'} className="font-black px-4 py-1">
                                          {rule.isActive ? 'سوق نشط' : 'سوق مجمد'}
                                      </Badge>
                                  </div>
                              </CardContent>
                              <div className="p-6 bg-muted/10 border-t border-primary/10">
                                  <Button 
                                    onClick={() => handleSaveBatch(rule)} 
                                    disabled={isSaving === rule.id}
                                    className="w-full h-16 text-xl font-black gap-3 shadow-2xl hover:scale-[1.01] transition-transform active:scale-95"
                                  >
                                      {isSaving === rule.id ? <Loader2 className="h-6 w-6 animate-spin" /> : <Save className="h-6 w-6" />}
                                      إنفاذ الموازين المالية لـ {rule.countryName}
                                  </Button>
                              </div>
                          </Card>

                          <div className="space-y-6">
                              <Card className="border-accent/20 bg-accent/5 rounded-2xl">
                                  <CardHeader>
                                      <CardTitle className="text-sm font-black flex items-center gap-2 text-accent-foreground">
                                          <AlertTriangle className="h-4 w-4 text-amber-600" />
                                          بروتوكول الذرية المالية
                                      </CardTitle>
                                  </CardHeader>
                                  <CardContent className="text-[11px] leading-relaxed text-muted-foreground space-y-4">
                                      <p>أيها القائد، أي تعديل في هذه الغرفة سيتم توثيقه جزيئياً في سجل الرقابة.</p>
                                      <ul className="list-decimal mr-4 space-y-3 font-medium">
                                          <li>سيتم تحديث النواة السحابية للتحكم بالزمن (Trial Periods).</li>
                                          <li>ستتغير قيمة "المطلوب دفعه الآن" للمسافرين في هذا القطاع فوراً.</li>
                                          <li>سيتم تعطيل أو تفعيل البحث الجغرافي بناءً على حالة السوق.</li>
                                      </ul>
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
