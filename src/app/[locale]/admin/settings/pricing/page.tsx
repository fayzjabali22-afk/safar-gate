
'use client';

import { useEffect, useState, useCallback } from 'react';
import { useFirestore, useAuth } from '@/firebase';
import { collection, getDocs, doc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { PricingRule } from '@/lib/data';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Loader2, Plus, Edit2, Globe, Coins, ShieldCheck, Save, Clock, Lock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTranslations } from 'next-intl';

/**
 * @page PricingSettingsPage
 * @description THE REINFORCED FINANCIAL VAULT (SC-640 - GEO-TRIAL)
 * [SC-640]: Integrated PIN-protected state and trial duration controls.
 */
export default function PricingSettingsPage() {
  const firestore = useFirestore();
  const auth = useAuth();
  const tError = useTranslations('errorDictionary');
  const tCommon = useTranslations('common');
  const [rules, setRules] = useState<PricingRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<PricingRule | null>(null);
  const [isPinVerified, setIsPinVerified] = useState(false);
  const [pin, setPin] = useState('');
  const { toast } = useToast();

  const [formData, setFormData] = useState<Partial<PricingRule>>({
    id: 'JO', countryName: 'الأردن', currency: 'JOD',
    travelerBookingFee: 0.5, travelerDiscount: 0.5,
    carrierSeatPrice: 0.1, carrierMonthlySub: 50, 
    trialDurationDays: 90, isActive: true
  });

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
    // Protocol 30: Basic PIN barrier for session protection
    if (pin === '2026') {
        setIsPinVerified(true);
        toast({ title: "تم تأمين الجلسة ✅" });
    } else {
        toast({ variant: "destructive", title: "رمز غير صحيح" });
    }
  };

  const handleSave = async () => {
    if (!firestore || !formData.id || !auth.currentUser) return;
    if (!isPinVerified) {
        toast({ variant: "destructive", title: "إجراء محظور", description: "يرجى إدخال رمز العبور أولاً." });
        return;
    }
    
    const adminId = auth.currentUser.uid;
    const adminEmail = auth.currentUser.email || 'Unknown Admin';
    const oldRule = rules.find(r => r.id === formData.id);

    try {
      const batch = writeBatch(firestore);
      const ruleRef = doc(firestore, 'pricing_rules', formData.id);
      const logRef = doc(collection(firestore, 'admin_logs'));
      
      batch.set(ruleRef, {
        ...formData,
        updatedAt: serverTimestamp()
      }, { merge: true });

      batch.set(logRef, {
          action: 'PRICING_UPDATE',
          targetUserId: formData.id,
          adminId: adminId,
          adminEmail: adminEmail,
          timestamp: serverTimestamp(),
          reason: `تعديل الدستور المالي: ${formData.countryName || formData.id}`,
          snapshot: {
              old: oldRule || null,
              new: formData,
          },
          freezeType: 'financial'
      });

      await batch.commit();
      
      toast({ title: tCommon('success') });
      setIsDialogOpen(false);
      fetchRules();
    } catch (error: any) {
      toast({ 
          variant: 'destructive', 
          title: tCommon('error'), 
          description: tError(error.message || 'DEFAULT') 
      });
    }
  };

  const openEdit = (rule: PricingRule) => {
    setEditingRule(rule);
    setFormData(rule);
    setIsDialogOpen(true);
  };

  const openNew = () => {
    setEditingRule(null);
    setFormData({
        id: '', countryName: '', currency: '',
        travelerBookingFee: 0, travelerDiscount: 0,
        carrierSeatPrice: 0, carrierMonthlySub: 0,
        trialDurationDays: 90, isActive: true
    });
    setIsDialogOpen(true);
  };

  if (!isPinVerified) {
      return (
          <div className="flex items-center justify-center min-h-[60vh] p-4">
              <Card className="w-full max-w-sm border-primary/20 shadow-2xl">
                  <CardHeader className="text-center">
                      <Lock className="h-12 w-12 text-primary mx-auto mb-2 animate-pulse" />
                      <CardTitle>المنطقة المالية المحصنة</CardTitle>
                      <CardDescription>يرجى إدخال رمز العبور السيادي للمتابعة.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                      <Input 
                        type="password" 
                        placeholder="****" 
                        className="text-center text-2xl font-black tracking-widest h-14"
                        value={pin}
                        onChange={e => setPin(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleVerifyPin()}
                      />
                      <Button onClick={handleVerifyPin} className="w-full h-12 font-bold">فك التشفير</Button>
                  </CardContent>
              </Card>
          </div>
      );
  }

  return (
    <div className="p-2 md:p-8 bg-background min-h-screen w-full" dir="rtl">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
            <h1 className="text-3xl font-black text-foreground flex items-center gap-3">
                <Globe className="w-8 h-8 text-primary animate-pulse" />
                الشبكة المالية الدولية
            </h1>
            <p className="text-muted-foreground text-sm mt-1">غرفة التحكم في الدستور المالي للجغرافيا السيادية.</p>
        </div>
        <Button onClick={openNew} className="font-bold gap-2 shadow-lg">
            <Plus className="h-4 w-4" /> إضافة قطاع جغرافي جديد
        </Button>
      </div>

      <Card className="border-primary/10 shadow-xl overflow-hidden bg-card/50 backdrop-blur-md">
        <CardHeader className="bg-muted/30 border-b">
            <CardTitle className="text-lg flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" />
                دستور التسعير والرسوم
            </CardTitle>
            <CardDescription>التحكم المركزي في العوائد والمحفزات لكل دولة [SC-640].</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
            <Table>
                <TableHeader className="bg-muted/10">
                    <TableRow>
                        <TableHead>الدولة (ISO)</TableHead>
                        <TableHead>العملة</TableHead>
                        <TableHead>الاشتراك (شهري)</TableHead>
                        <TableHead>العمولة (تذكرة)</TableHead>
                        <TableHead>المجانية (يوم)</TableHead>
                        <TableHead className="text-center">الحالة</TableHead>
                        <TableHead className="text-center">إجراء</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {loading ? (
                        <TableRow><TableCell colSpan={7} className="text-center py-12"><Loader2 className="h-8 w-8 animate-spin mx-auto opacity-20" /></TableCell></TableRow>
                    ) : rules.map((rule) => (
                        <TableRow key={rule.id} className="hover:bg-muted/50 transition-colors">
                            <TableCell className="font-black">{rule.countryName} <Badge variant="outline" className="font-mono text-[10px] ml-1">{rule.id}</Badge></TableCell>
                            <TableCell className="font-bold text-xs">{rule.currency}</TableCell>
                            <TableCell className="font-bold text-primary">{rule.carrierMonthlySub} {rule.currency}</TableCell>
                            <TableCell className="font-bold text-amber-600">{rule.travelerBookingFee} {rule.currency}</TableCell>
                            <TableCell className="font-mono text-sm">{rule.trialDurationDays || 90} يوم</TableCell>
                            <TableCell className="text-center">
                                <Badge variant={rule.isActive ? 'default' : 'destructive'} className="h-5">
                                    {rule.isActive ? 'نشط' : 'معطل'}
                                </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                                <Button variant="ghost" size="icon" onClick={() => openEdit(rule)} className="h-8 w-8 text-primary hover:bg-primary/10">
                                    <Edit2 className="h-4 w-4" />
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[600px] border-primary/20 shadow-2xl" dir="rtl">
            <DialogHeader className="text-right">
                <DialogTitle className="flex items-center gap-2 text-xl font-black">
                    <Coins className="h-6 w-6 text-primary" />
                    {editingRule ? `تعديل السياسة: ${editingRule.countryName}` : 'إضافة دولة جديدة'}
                </DialogTitle>
            </DialogHeader>
            <div className="grid gap-6 py-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label className="text-xs">رمز الدولة (ISO)</Label>
                        <Input value={formData.id} onChange={e => setFormData({...formData, id: e.target.value.toUpperCase()})} placeholder="JO" disabled={!!editingRule} className="font-mono font-bold" />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-xs">اسم الدولة</Label>
                        <Input value={formData.countryName} onChange={e => setFormData({...formData, countryName: e.target.value})} placeholder="الأردن" />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-xs">العملة السيادية</Label>
                        <Input value={formData.currency} onChange={e => setFormData({...formData, currency: e.target.value})} placeholder="JOD" className="font-bold" />
                    </div>
                    <div className="flex items-center gap-2 pt-8">
                        <Switch checked={formData.isActive} onCheckedChange={c => setFormData({...formData, isActive: c})} />
                        <Label className="font-bold">تفعيل النطاق الجغرافي</Label>
                    </div>
                </div>

                <div className="border-t border-dashed pt-4 grid grid-cols-2 gap-4">
                    <h3 className="col-span-2 font-black text-xs text-primary uppercase tracking-widest flex items-center gap-2"><Globe className="h-3 w-3" /> سياسة الأسعار والزمن</h3>
                    <div className="space-y-2">
                        <Label className="text-[10px]">اشتراك الناقل الشهري ({formData.currency})</Label>
                        <Input type="number" value={formData.carrierMonthlySub} onChange={e => setFormData({...formData, carrierMonthlySub: parseFloat(e.target.value)})} className="bg-muted/30 font-bold" />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-[10px]">عمولة المسافر لكل حجز ({formData.currency})</Label>
                        <Input type="number" value={formData.travelerBookingFee} onChange={e => setFormData({...formData, travelerBookingFee: parseFloat(e.target.value)})} className="bg-muted/30 font-bold" />
                    </div>
                    <div className="space-y-2 col-span-2">
                        <Label className="text-[10px] text-amber-600 font-bold flex items-center gap-1"><Clock className="h-3 w-3" /> مدة الفترة المجانية الافتراضية (يوم)</Label>
                        <Input 
                            type="number" 
                            value={formData.trialDurationDays} 
                            onChange={e => setFormData({...formData, trialDurationDays: parseInt(e.target.value)})} 
                            className="bg-amber-50/5 border-amber-500/20 text-center text-lg font-black"
                        />
                        <p className="text-[9px] text-muted-foreground italic">تُطبق آلياً على كافة المنتسبين الجدد من هذه الدولة.</p>
                    </div>
                </div>
            </div>
            <DialogFooter>
                <Button onClick={handleSave} className="w-full font-black text-lg h-12 gap-2 shadow-lg bg-primary hover:bg-primary/90">
                    <Save className="h-5 w-5" /> إنفاذ التعديلات السيادية
                </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
