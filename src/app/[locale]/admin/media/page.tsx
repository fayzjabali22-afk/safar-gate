'use client';

import { useMemo, useState, useCallback } from 'react';
import { useFirestore, useCollection, useUser, updateDocumentNonBlocking } from '@/firebase';
import { collection, query, doc, serverTimestamp } from 'firebase/firestore';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Globe, Share2, Users, ShieldCheck, ExternalLink, 
  Settings2, UserCheck, Loader2, Save, MessageSquare, 
  Activity, AlertTriangle, Facebook, Instagram, Twitter
} from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

/**
 * @page SovereignMediaHub
 * @description THE REINFORCED MEDIA DELEGATION CENTER (SC-806)
 * [SC-806]: Implemented Delegation Logic. Owner assigns, Staff operates.
 * Protocol 30: Backend-enforced authority.
 */

const PLATFORM_ICONS: Record<string, any> = {
  facebook: Facebook,
  instagram: Instagram,
  twitter: Twitter,
  x: Globe,
  whatsapp: MessageSquare,
};

export default function MediaReachPage() {
  const firestore = useFirestore();
  const { profile } = useUserProfile();
  const { toast } = useToast();
  const [isUpdating, setIsUpdating] = useState<string | null>(null);

  const isOwner = profile?.role === 'owner';

  // 🛰️ ARTERIAL PULSE: Fetch all platforms and staff
  const hubQuery = useMemo(() => firestore ? collection(firestore, 'social_media_hub') : null, [firestore]);
  const staffQuery = useMemo(() => firestore ? collection(firestore, 'staff_registry') : null, [firestore]);

  const { data: platforms, isLoading: loadingHub } = useCollection(hubQuery);
  const { data: staffList, isLoading: loadingStaff } = useCollection(staffQuery);

  const handleUpdatePlatform = useCallback(async (platformId: string, updates: any) => {
    if (!firestore) return;
    setIsUpdating(platformId);
    try {
      const pRef = doc(firestore, 'social_media_hub', platformId);
      await updateDocumentNonBlocking(pRef, { ...updates, updatedAt: serverTimestamp() });
      toast({ title: "تم تحديث الأصول الرقمية ✅" });
    } catch (e) {
      toast({ variant: 'destructive', title: "فشل التحديث", description: "ليس لديك صلاحية تعديل هذه المنصة." });
    } finally {
      setIsUpdating(null);
    }
  }, [firestore, toast]);

  if (loadingHub) return <div className="flex h-[60vh] items-center justify-center opacity-30"><Loader2 className="h-12 w-12 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-700" dir="rtl">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
            <Share2 className="h-8 w-8 text-blue-600 animate-pulse" />
            وكالة الإعلام والانتشار السيادي
          </h1>
          <p className="text-muted-foreground text-sm mt-1">إدارة الأصول الرقمية، تفويض المهام، ورصد الصدى الميداني [SC-806].</p>
        </div>
        <div className="bg-blue-50 px-4 py-2 rounded-xl border border-blue-100 flex items-center gap-2 shadow-inner">
          <ShieldCheck className="h-5 w-5 text-blue-600" />
          <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Sovereign Media Agency v1.0</span>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {platforms?.map((platform: any) => {
          const Icon = PLATFORM_ICONS[platform.id] || Globe;
          const isAssignedToMe = platform.assignedStaffId === profile?.id;
          const canOperate = isOwner || isAssignedToMe;

          return (
            <Card key={platform.id} className={cn(
              "relative overflow-hidden transition-all duration-300 border-2",
              isAssignedToMe ? "border-primary bg-primary/5 shadow-lg" : "border-muted bg-card/50"
            )}>
              <div className={cn("absolute top-0 left-0 w-full h-1", isAssignedToMe ? "bg-primary" : "bg-muted")} />
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div className="bg-muted p-2 rounded-lg">
                    <Icon className="h-6 w-6 text-foreground" />
                  </div>
                  <Badge variant={platform.status === 'active' ? 'default' : 'outline'} className="text-[8px] font-black uppercase">
                    {platform.status || 'inactive'}
                  </Badge>
                </div>
                <CardTitle className="text-lg font-black mt-2">{platform.name}</CardTitle>
                <CardDescription className="text-[10px] font-bold">
                  {platform.assignedStaffName ? `المسؤول: ${platform.assignedStaffName}` : "لم يتم التعيين"}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4 pt-4">
                {isOwner && (
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase">تفويض المسؤولية</Label>
                    <Select 
                      defaultValue={platform.assignedStaffId} 
                      onValueChange={(val) => {
                        const staff = staffList?.find((s: any) => s.id === val);
                        handleUpdatePlatform(platform.id, { 
                          assignedStaffId: val, 
                          assignedStaffName: staff?.fullName || 'Unknown' 
                        });
                      }}
                    >
                      <SelectTrigger className="h-9 text-xs font-bold bg-background">
                        <SelectValue placeholder="اختر موظفاً..." />
                      </SelectTrigger>
                      <SelectContent>
                        {staffList?.map((s: any) => (
                          <SelectItem key={s.id} value={s.id}>{s.fullName}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-[10px] font-black opacity-50">رابط آخر منشور</Label>
                    <div className="flex gap-2">
                      <Input 
                        placeholder="https://..." 
                        defaultValue={platform.lastPostUrl}
                        readOnly={!canOperate}
                        className="h-8 text-[10px] font-mono bg-muted/20"
                        id={`url-${platform.id}`}
                      />
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => window.open(platform.platformUrl, '_blank')}>
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] font-black opacity-50">ملاحظات التشغيل</Label>
                    <Input 
                      placeholder="حالة الحملة..." 
                      defaultValue={platform.notes}
                      readOnly={!canOperate}
                      className="h-8 text-xs font-medium"
                      id={`notes-${platform.id}`}
                    />
                  </div>
                </div>
              </CardContent>

              {canOperate && (
                <CardFooter className="bg-muted/10 border-t p-3">
                  <Button 
                    className="w-full h-10 font-black text-xs gap-2" 
                    disabled={isUpdating === platform.id}
                    onClick={() => {
                      const url = (document.getElementById(`url-${platform.id}`) as HTMLInputElement)?.value;
                      const notes = (document.getElementById(`notes-${platform.id}`) as HTMLInputElement)?.value;
                      handleUpdatePlatform(platform.id, { lastPostUrl: url, notes });
                    }}
                  >
                    {isUpdating === platform.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    حفظ التحديثات الميدانية
                  </Button>
                </CardFooter>
              )}
            </Card>
          );
        })}
      </div>

      <div className="p-6 bg-slate-900 text-white rounded-3xl relative overflow-hidden shadow-2xl border border-blue-500/20">
        <div className="absolute top-0 left-0 w-full h-1 bg-blue-500 animate-pulse" />
        <div className="flex items-center gap-4">
          <div className="bg-blue-500/20 p-3 rounded-full border border-blue-500/30"><Activity className="h-8 w-8 text-blue-500" /></div>
          <div>
            <h4 className="text-lg font-black italic text-blue-500 uppercase tracking-tighter">Sovereign Social Reach Radar</h4>
            <p className="text-xs text-slate-400 leading-relaxed max-w-2xl font-medium">
              أيها القائد، تمَّ إنفاذ هندسة الولاية الرقمية. الموظف (حمزة) لا يستطيع تعديل إلا المنصات التي قمتَ بتفويضها له، بينما تملك أنت الرؤية الشاملة لكافة الأصول الرقمية الموثقة [SC-806].
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}