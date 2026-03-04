
'use client';

import { useEffect, useState } from 'react';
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
import { Loader2, Plus, Edit2, Globe, Coins, ShieldCheck, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTranslations } from 'next-intl';

/**
 * @page PricingSettingsPage
 * @description THE REINFORCED FINANCIAL VAULT (DIAMOND INTEGRITY - SC-637)
 * [SC-637]: Enforced Atomic Snapshotting via writeBatch. No ghost pricing updates.
 * Protocol 12: Every financial shift documents Old vs New state.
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
  const { toast } = useToast();

  const [formData, setFormData] = useState<Partial<PricingRule>>({
    id: 'JO', countryName: 'الأردن', currency: 'JOD',
    travelerBookingFee: 0.5, travelerDiscount: 0.5,
    carrierSeatPrice: 0.1, carrierMonthlySub: 50, isActive: true
  });

  const fetchRules = async () => {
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
  };

  useEffect(() => {
    if (firestore) fetchRules();
  }, [firestore]);

  const handleSave = async () => {
    if (!firestore || !formData.id || !auth.currentUser) return;
    
    const adminId = auth.currentUser.uid;
    const adminEmail = auth.currentUser.email || 'Unknown Admin';
    const oldRule = rules.find(r => r.id === formData.id);

    try {
      const batch = writeBatch(firestore);
      const ruleRef = doc(firestore, 'pricing_rules', formData.id);
      const logRef = doc(collection(firestore, 'admin_logs'));
      
      // 1. ATOMIC: Sovereign Financial Update
      batch.set(ruleRef, {
        ...formData,
        updatedAt: serverTimestamp()
      }, { merge: true });

      // 2. ATOMIC: [SC-637] Criminal Registry Snapshot
      batch.set(logRef, {
          action: 'PRICING_UPDATE',
          targetUserId: formData.id,
          adminId: adminId,
          adminEmail: adminEmail,
          timestamp: serverTimestamp(),
          reason: `تعديل السياسة المالية: ${formData.countryName || formData.id}`,
          snapshot: {
              old: oldRule || null,
              new: formData,
              adminEmail: adminEmail,
          },
          freezeType: 'financial'
      });

      await batch.commit();
      
      toast({ title: tCommon('success') });
      setIsDialogOpen(false);
      fetchRules();
    } catch (error: any) {
      console.error(error);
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
        carrierSeatPrice: 0, carrierMonthlySub: 0, isActive: true
    });
    setIsDialogOpen(true);
  };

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
        <Button onClick={openNew} className="font-bold gap-2">
            <Plus className="h-4 w-4" /> إضافة قطاع جغرافي جديد
        </Button>
      </div>

      <Card className="border-primary/10 shadow-xl overflow-hidden">
        <CardHeader className="bg-muted/30 border-b">
            <CardTitle className="text-lg flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" />
                دستور التسعير والرسوم
            </CardTitle>
            <CardDescription>التحكم المركزي في العوائد والمحفزات لكل دولة.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
            <Table>
                <TableHeader className="bg-muted/10">
                    <TableRow>
                        <TableHead>الدولة (ISO)</TableHead>
                        <TableHead>العملة</TableHead>
                        <TableHead>المسافر (الرسوم/الخصم)</TableHead>
                        <TableHead>الناقل (الرحلة/الاشتراك)</TableHead>
                        <TableHead className="text-center">الحالة</TableHead>
                        <TableHead className="text-center">إجراء</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {loading ? (
                        <TableRow><TableCell colSpan={6} className="text-center py-12"><Loader2 className="h-8 w-8 animate-spin mx-auto opacity-20" /></TableCell></TableRow>
                    ) : rules.map((rule) => (
                        <TableRow key={rule.id} className="hover:bg-muted/50 transition-colors">
                            <TableCell className="font-black">{rule.countryName} <Badge variant="outline" className="font-mono text-[10px] ml-1">{rule.id}</Badge></TableCell>
                            <TableCell className="font-bold text-xs">{rule.currency}</TableCell>
                            <TableCell>
                                <div className="flex flex-col text-[10px] gap-0.5">
                                    <span className="text-muted-foreground">الرسوم: {rule.travelerBookingFee}</span>
                                    <span className="text-green-600 font-bold">الخصم: {rule.travelerDiscount}-</span>
                                    <span className="font-black text-foreground border-t pt-0.5 mt-0.5">الصافي: {(rule.travelerBookingFee - rule.travelerDiscount).toFixed(2)}</span>
                                </div>
                            </TableCell>
                            <TableCell>
                                <div className="flex flex-col gap-1">
                                    <Badge variant="secondary" className="w-fit text-[9px] font-bold">المقعد: {rule.carrierSeatPrice} {rule.currency}</Badge>
                                    <Badge variant="outline" className="w-fit text-[9px] font-bold">الشهر: {rule.carrierMonthlySub} {rule.currency}</Badge>
                                </div>
                            </TableCell>
                            <TableCell className="text-center">
                                <Badge variant={rule.isActive ? 'default' : 'destructive'} className="h-5">
                                    {rule.isActive ? 'نشط' : 'معطل'}
                                </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                                <Button variant="ghost" size="icon" onClick={() => openEdit(rule)} className="h-8 w-8 text-primary">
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
        <DialogContent className="sm:max-w-[600px]" dir="rtl">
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
                    <h3 className="col-span-2 font-black text-xs text-primary uppercase tracking-widest flex items-center gap-2"><Globe className="h-3 w-3" /> سياسة المسافر</h3>
                    <div className="space-y-2">
                        <Label className="text-[10px]">رسوم الحجز ({formData.currency})</Label>
                        <Input type="number" step="0.1" value={formData.travelerBookingFee} onChange={e => setFormData({...formData, travelerBookingFee: parseFloat(e.target.value)})} className="bg-muted/30" />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-[10px]">قيمة الخصم "المجاني" ({formData.currency})</Label>
                        <Input type="number" step="0.1" className="text-green-600 font-black bg-green-50/10 border-green-500/20" value={formData.travelerDiscount} onChange={e => setFormData({...formData, travelerDiscount: parseFloat(e.target.value)})} />
                    </div>
                </div>

                <div className="border-t border-dashed pt-4 grid grid-cols-2 gap-4">
                    <h3 className="col-span-2 font-black text-xs text-primary uppercase tracking-widest flex items-center gap-2"><Coins className="h-3 w-3" /> سياسة الناقل</h3>
                    <div className="space-y-2">
                        <Label className="text-[10px]">سعر نقطة المقعد ({formData.currency})</Label>
                        <Input type="number" step="0.1" value={formData.carrierSeatPrice} onChange={e => setFormData({...formData, carrierSeatPrice: parseFloat(e.target.value)})} className="bg-muted/30" />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-[10px]">الاشتراك الشهري المفتوح ({formData.currency})</Label>
                        <Input type="number" step="1" value={formData.carrierMonthlySub} onChange={e => setFormData({...formData, carrierMonthlySub: parseFloat(e.target.value)})} className="bg-muted/30" />
                    </div>
                </div>
            </div>
            <DialogFooter>
                <Button onClick={handleSave} className="w-full font-black text-lg h-12 gap-2 shadow-lg">
                    <Save className="h-5 w-5" /> إنفاذ التعديلات السيادية
                </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
