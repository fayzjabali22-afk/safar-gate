// 'use client';

// import { useState } from 'react';
// import { AppLayout } from '@/components/app-layout';
// import { useUserProfile } from '@/hooks/use-user-profile';
// import { useDelegatePulse } from '@/hooks/use-delegate-pulse';
// import { DelegateStats } from '@/components/delegate/delegate-stats';
// import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
// import { Button } from '@/components/ui/button';
// import { Input } from '@/components/ui/input';
// import { Badge } from '@/components/ui/badge';
// import { Skeleton } from '@/components/ui/skeleton';
// import {
//   Award, Copy, Share2, Users, History,
//   ArrowRight, ShieldCheck, Zap, Loader2, Link as LinkIcon
// } from 'lucide-react';
// import { useToast } from '@/hooks/use-toast';
// import { formatDate } from '@/lib/formatters';
// import { useLocale } from 'next-intl';
// import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
// import { Label } from 'recharts';
// import { useAgentArchive } from '@/hooks/use-agent-archive';

// /**
//  * @page DelegateDashboard
//  * @description THE DELEGATE COMMAND CENTER (SC-700)
//  * [SC-700]: Implementing the Sovereign Affiliate Dashboard.
//  * Protocol 43: Autonomous operational island.
//  */
// export default function DelegateDashboard() {
//   const { profile, user, isLoading: isProfileLoading } = useUserProfile();
//   // const { delegateProfile, commissions, referrals, isLoading: isDataLoading } = useDelegatePulse();
//   const { recent, archive, counts, isLoading: isDataLoading } = useAgentArchive();
//   const { toast } = useToast();
//   const locale = useLocale();
//   const [isCopying, setIsCopying] = useState(false);

//   const referralCode = delegateProfile?.referralCode || 'NOT_ASSIGNED';
//   const referralLink = typeof window !== 'undefined' ? `${window.location.origin}/login?ref=${referralCode}` : '';

//   const handleCopyLink = () => {
//     setIsCopying(true);
//     navigator.clipboard.writeText(referralLink);
//     toast({ title: "تم نسخ الرابط السيادي ✅", description: "يمكنك الآن نشره لجمع الإحالات." });
//     setTimeout(() => setIsCopying(false), 1000);
//   };

//   const isLoading = isProfileLoading || isDataLoading;

//   if (isLoading) {
//     return (
//       <AppLayout profile={profile} user={user}>
//         <div className="space-y-6 animate-pulse">
//           <Skeleton className="h-12 w-1/3 rounded-xl" />
//           <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
//             {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
//           </div>
//           <Skeleton className="h-64 w-full rounded-2xl" />
//         </div>
//       </AppLayout>
//     );
//   }

//   // Guard: If not a delegate, show onboarding or access denied
//   if (!profile?.isDelegate) {
//     return (
//       <AppLayout profile={profile} user={user}>
//         <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 space-y-6 animate-in fade-in zoom-in">
//           <div className="p-6 bg-primary/10 rounded-full border border-primary/20">
//             <Award className="h-20 w-20 text-primary" />
//           </div>
//           <div className="max-w-md space-y-3">
//             <h2 className="text-3xl font-black">بوابة المندوبين السياديين</h2>
//             <p className="text-muted-foreground font-bold">
//               عذراً، هذا القسم مخصص لشركاء النجاح المعتمدين لدى القلعة. يمكنك التقدم بطلب انضمام عبر التواصل مع الإدارة.
//             </p>
//           </div>
//           <Button variant="outline" className="gap-2" onClick={() => window.location.href = '/'}>
//             <ArrowRight className="h-4 w-4" /> العودة للرئيسية
//           </Button>
//         </div>
//       </AppLayout>
//     );
//   }

//   const stats = {
//     totalEarnings: commissions.filter(c => c.status === 'PAID').reduce((acc, c) => acc + c.amount, 0),
//     pendingEarnings: commissions.filter(c => c.status === 'EARNED').reduce((acc, c) => acc + c.amount, 0),
//     referralCount: referrals.length,
//     conversionRate: referrals.length > 0 ? `${Math.round((commissions.length / referrals.length) * 100)}%` : '0%'
//   };

//   return (
//     <AppLayout profile={profile} user={user}>
//       <div className="space-y-8 animate-in fade-in duration-700" dir="rtl">

//         <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-6">
//           <div>
//             <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
//               <Award className="h-8 w-8 text-primary animate-bounce" />
//               مركز قيادة المندوب
//             </h1>
//             <p className="text-muted-foreground text-sm mt-1">إدارة الإحالات، تتبع العمولات، والنمو الميداني [SC-700].</p>
//           </div>
//           <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 px-4 py-1 font-black uppercase tracking-widest shadow-inner">
//             {delegateProfile?.status || 'ACTIVE'} DELEGATE
//           </Badge>
//         </header>

//         {/* 🔗 REFERRAL ARTERY */}
//         <Card className="border-2 border-primary/20 bg-primary/5 shadow-inner overflow-hidden relative">
//           <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none"><LinkIcon className="h-32 w-32" /></div>
//           <CardContent className="p-6 md:p-8 space-y-6">
//             <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
//               <div className="flex-1 space-y-3">
//                 <Label className="text-xs font-black uppercase text-primary tracking-widest flex items-center gap-2">
//                   <Zap className="h-4 w-4" /> ختم الإحالة السيادي الخاص بك
//                 </Label>
//                 <div className="flex gap-2">
//                   <Input
//                     value={referralLink}
//                     readOnly
//                     className="font-mono text-xs bg-background h-12 shadow-sm border-primary/20 ltr text-left"
//                   />
//                   <Button
//                     onClick={handleCopyLink}
//                     className="h-12 w-14 group"
//                     variant="default"
//                     disabled={isCopying}
//                   >
//                     {isCopying ? <Loader2 className="h-5 w-5 animate-spin" /> : <Copy className="h-5 w-5 group-hover:scale-110 transition-transform" />}
//                   </Button>
//                 </div>
//                 <p className="text-[10px] text-muted-foreground font-bold">
//                   * شارك هذا الرابط مع الناقلين والمسافرين. ستحصل على عمولة تلقائية عند اكتمال أول رحلة لهم.
//                 </p>
//               </div>
//               <div className="shrink-0">
//                 <Button variant="outline" className="h-12 gap-2 font-bold border-primary/20">
//                   <Share2 className="h-4 w-4" /> مشاركة الكود: <span className="font-black text-primary">{referralCode}</span>
//                 </Button>
//               </div>
//             </div>
//           </CardContent>
//         </Card>

//         {/* 📊 METRICS PULSE */}
//         <DelegateStats stats={stats} currency={delegateProfile?.currency || 'JOD'} />

//         <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
//           {/* 👥 RECENT REFERRALS */}
//           <Card className="shadow-lg border-primary/10 overflow-hidden bg-card/50 backdrop-blur-md">
//             <CardHeader className="bg-muted/30 border-b pb-4">
//               <CardTitle className="text-lg font-black flex items-center gap-2">
//                 <Users className="h-5 w-5 text-emerald-500" /> الإحالات الميدانية الأخيرة
//               </CardTitle>
//               <CardDescription className="text-xs">تتبع حالة الجنود الجدد في الميدان.</CardDescription>
//             </CardHeader>
//             <CardContent className="p-0">
//               <Table>
//                 <TableHeader className="bg-muted/10">
//                   <TableRow>
//                     <TableHead className="text-right">المستخدم</TableHead>
//                     <TableHead className="text-center">الحالة</TableHead>
//                     <TableHead className="text-left">التاريخ</TableHead>
//                   </TableRow>
//                 </TableHeader>
//                 <TableBody>
//                   {referrals.length === 0 ? (
//                     <TableRow><TableCell colSpan={3} className="text-center py-12 text-muted-foreground opacity-50 italic">لم يتم رصد إحالات بعد.</TableCell></TableRow>
//                   ) : (
//                     referrals.map((ref) => (
//                       <TableRow key={ref.id} className="hover:bg-primary/5 transition-colors">
//                         <TableCell className="font-bold text-sm">مستخدم #{ref.referredUserId.slice(-4).toUpperCase()}</TableCell>
//                         <TableCell className="text-center">
//                           <Badge variant="outline" className={cn(
//                             "text-[9px] font-black uppercase",
//                             ref.status === 'CONVERTED' ? "bg-green-50 text-green-700 border-green-200" : "bg-orange-50 text-orange-700 border-orange-200"
//                           )}>
//                             {ref.status}
//                           </Badge>
//                         </TableCell>
//                         <TableCell className="text-left font-mono text-[10px] text-muted-foreground">
//                           {formatDate(ref.referredAt, 'dd/MM/yyyy', locale)}
//                         </TableCell>
//                       </TableRow>
//                     ))
//                   )}
//                 </TableBody>
//               </Table>
//             </CardContent>
//           </Card>

//           {/* 💰 COMMISSIONS HISTORY */}
//           <Card className="shadow-lg border-primary/10 overflow-hidden bg-card/50 backdrop-blur-md">
//             <CardHeader className="bg-muted/30 border-b pb-4">
//               <CardTitle className="text-lg font-black flex items-center gap-2">
//                 <History className="h-5 w-5 text-blue-500" /> سجل العمولات المعتمدة
//               </CardTitle>
//               <CardDescription className="text-xs">كشف مالي بالتدفقات النقدية للإحالات الناجحة.</CardDescription>
//             </CardHeader>
//             <CardContent className="p-0">
//               <Table>
//                 <TableHeader className="bg-muted/10">
//                   <TableRow>
//                     <TableHead className="text-right">المرجع</TableHead>
//                     <TableHead className="text-center">القيمة</TableHead>
//                     <TableHead className="text-left">الحالة</TableHead>
//                   </TableRow>
//                 </TableHeader>
//                 <TableBody>
//                   {commissions.length === 0 ? (
//                     <TableRow><TableCell colSpan={3} className="text-center py-12 text-muted-foreground opacity-50 italic">لا توجد عمولات مسجلة.</TableCell></TableRow>
//                   ) : (
//                     commissions.map((comm) => (
//                       <TableRow key={comm.id} className="hover:bg-primary/5 transition-colors">
//                         <TableCell className="font-bold text-xs">إحالة #{comm.referralId.slice(-4).toUpperCase()}</TableCell>
//                         <TableCell className="text-center font-black text-primary">
//                           {comm.amount.toFixed(2)} {delegateProfile?.currency}
//                         </TableCell>
//                         <TableCell className="text-left">
//                           <Badge variant="secondary" className="text-[8px] font-bold h-5">
//                             {comm.status}
//                           </Badge>
//                         </TableCell>
//                       </TableRow>
//                     ))
//                   )}
//                 </TableBody>
//               </Table>
//             </CardContent>
//           </Card>
//         </div>

//         <div className="p-4 bg-muted/20 rounded-2xl border-2 border-dashed border-primary/10 flex items-center gap-4">
//           <ShieldCheck className="h-6 w-6 text-primary/40" />
//           <p className="text-[10px] text-muted-foreground leading-relaxed font-medium">
//             <strong>ميثاق المندوب السيادي [SC-700]:</strong> يتم احتساب العمولات آلياً عند اكتمال أول رحلة مدفوعة للمستخدم المحال. تخضع كافة العمولات للمراجعة الجنائية قبل صرفها لضمان نزاهة القلعة.
//           </p>
//         </div>

//       </div>
//     </AppLayout>
//   );
// }

'use client';

import { useState } from 'react';
import { AppLayout } from '@/components/app-layout';
import { useUserProfile } from '@/hooks/use-user-profile';
import { useAgentArchive } from '@/hooks/use-agent-archive';
import { DelegateStats } from '@/components/delegate/delegate-stats';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Award, Copy, Share2, Users, History,
  ArrowRight, ShieldCheck, Zap, Loader2, Link as LinkIcon
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatDate } from '@/lib/formatters';
import { useLocale } from 'next-intl';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

/**
 * @page DelegateDashboard
 * @description THE DELEGATE COMMAND CENTER (SC-700)
 * [SC-700]: Implementing the Sovereign Affiliate Dashboard.
 * [SC-868]: Migrated from useDelegatePulse → useAgentArchive (Protocol 88).
 * Protocol 43: Autonomous operational island.
 */
export default function DelegateDashboard() {
  const { profile, user, isLoading: isProfileLoading } = useUserProfile();
  const { recent, archive, counts, isLoading: isDataLoading } = useAgentArchive();
  const { toast } = useToast();
  const locale = useLocale();
  const [isCopying, setIsCopying] = useState(false);

  // const referralCode = profile?.referralCode || 'NOT_ASSIGNED';
  const referralCode = profile?.referredByCode || profile?.id?.slice(-6).toUpperCase() || 'NOT_ASSIGNED';

  const referralLink = typeof window !== 'undefined' ? `${window.location.origin}/login?ref=${referralCode}` : '';

  const handleCopyLink = () => {
    setIsCopying(true);
    navigator.clipboard.writeText(referralLink);
    toast({ title: "تم نسخ الرابط السيادي ✅", description: "يمكنك الآن نشره لجمع الإحالات." });
    setTimeout(() => setIsCopying(false), 1000);
  };

  const isLoading = isProfileLoading || isDataLoading;

  if (isLoading) {
    return (
      <AppLayout profile={profile} user={user}>
        <div className="space-y-6 animate-pulse">
          <Skeleton className="h-12 w-1/3 rounded-xl" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
          </div>
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </AppLayout>
    );
  }

  if (!profile?.isDelegate) {
    return (
      <AppLayout profile={profile} user={user}>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 space-y-6 animate-in fade-in zoom-in">
          <div className="p-6 bg-primary/10 rounded-full border border-primary/20">
            <Award className="h-20 w-20 text-primary" />
          </div>
          <div className="max-w-md space-y-3">
            <h2 className="text-3xl font-black">بوابة المندوبين السياديين</h2>
            <p className="text-muted-foreground font-bold">
              عذراً، هذا القسم مخصص لشركاء النجاح المعتمدين لدى القلعة. يمكنك التقدم بطلب انضمام عبر التواصل مع الإدارة.
            </p>
          </div>
          <Button variant="outline" className="gap-2" onClick={() => window.location.href = '/'}>
            <ArrowRight className="h-4 w-4" /> العودة للرئيسية
          </Button>
        </div>
      </AppLayout>
    );
  }

  // Derive stats from trips archive
  const stats = {
    totalEarnings: archive.filter(t => t.status === 'Completed').reduce((acc, t) => acc + (t.agentCommission || 0), 0),
    pendingEarnings: archive.filter(t => t.status === 'Confirmed').reduce((acc, t) => acc + (t.agentCommission || 0), 0),
    referralCount: counts.success + counts.failed,
    conversionRate: (counts.success + counts.failed) > 0
      ? `${Math.round((counts.success / (counts.success + counts.failed)) * 100)}%`
      : '0%'
  };

  return (
    <AppLayout profile={profile} user={user}>
      <div className="space-y-8 animate-in fade-in duration-700" dir="rtl">

        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-6">
          <div>
            <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
              <Award className="h-8 w-8 text-primary animate-bounce" />
              مركز قيادة المندوب
            </h1>
            <p className="text-muted-foreground text-sm mt-1">إدارة الإحالات، تتبع العمولات، والنمو الميداني [SC-700].</p>
          </div>
          <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 px-4 py-1 font-black uppercase tracking-widest shadow-inner">
            ACTIVE DELEGATE
          </Badge>
        </header>

        {/* 🔗 REFERRAL ARTERY */}
        <Card className="border-2 border-primary/20 bg-primary/5 shadow-inner overflow-hidden relative">
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none"><LinkIcon className="h-32 w-32" /></div>
          <CardContent className="p-6 md:p-8 space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
              <div className="flex-1 space-y-3">
                <Label className="text-xs font-black uppercase text-primary tracking-widest flex items-center gap-2">
                  <Zap className="h-4 w-4" /> ختم الإحالة السيادي الخاص بك
                </Label>
                <div className="flex gap-2">
                  <Input
                    value={referralLink}
                    readOnly
                    className="font-mono text-xs bg-background h-12 shadow-sm border-primary/20 ltr text-left"
                  />
                  <Button onClick={handleCopyLink} className="h-12 w-14 group" variant="default" disabled={isCopying}>
                    {isCopying ? <Loader2 className="h-5 w-5 animate-spin" /> : <Copy className="h-5 w-5 group-hover:scale-110 transition-transform" />}
                  </Button>
                </div>
                <p className="text-[10px] text-muted-foreground font-bold">
                  * شارك هذا الرابط مع الناقلين والمسافرين. ستحصل على عمولة تلقائية عند اكتمال أول رحلة لهم.
                </p>
              </div>
              <div className="shrink-0">
                <Button variant="outline" className="h-12 gap-2 font-bold border-primary/20">
                  <Share2 className="h-4 w-4" /> مشاركة الكود: <span className="font-black text-primary">{referralCode}</span>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 📊 METRICS PULSE */}
        <DelegateStats stats={stats} currency={profile?.currency || 'JOD'} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 🚗 RECENT TRIPS */}
          <Card className="shadow-lg border-primary/10 overflow-hidden bg-card/50 backdrop-blur-md">
            <CardHeader className="bg-muted/30 border-b pb-4">
              <CardTitle className="text-lg font-black flex items-center gap-2">
                <Users className="h-5 w-5 text-emerald-500" /> الرحلات الأخيرة
              </CardTitle>
              <CardDescription className="text-xs">آخر 5 رحلات مسجلة في الأرشيف.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-muted/10">
                  <TableRow>
                    <TableHead className="text-right">الرحلة</TableHead>
                    <TableHead className="text-center">الحالة</TableHead>
                    <TableHead className="text-left">التاريخ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recent.length === 0 ? (
                    <TableRow><TableCell colSpan={3} className="text-center py-12 text-muted-foreground opacity-50 italic">لم يتم رصد رحلات بعد.</TableCell></TableRow>
                  ) : (
                    recent.map((trip) => (
                      <TableRow key={trip.id} className="hover:bg-primary/5 transition-colors">
                        <TableCell className="font-bold text-sm">رحلة #{trip.id.slice(-4).toUpperCase()}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className={cn(
                            "text-[9px] font-black uppercase",
                            trip.status === 'Completed' ? "bg-green-50 text-green-700 border-green-200" :
                              trip.status === 'Confirmed' ? "bg-blue-50 text-blue-700 border-blue-200" :
                                "bg-orange-50 text-orange-700 border-orange-200"
                          )}>
                            {trip.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-left font-mono text-[10px] text-muted-foreground">
                          {formatDate(trip.createdAt, 'dd/MM/yyyy', locale)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* 💰 ARCHIVE HISTORY */}
          <Card className="shadow-lg border-primary/10 overflow-hidden bg-card/50 backdrop-blur-md">
            <CardHeader className="bg-muted/30 border-b pb-4">
              <CardTitle className="text-lg font-black flex items-center gap-2">
                <History className="h-5 w-5 text-blue-500" /> أرشيف الرحلات الكامل
              </CardTitle>
              <CardDescription className="text-xs">كشف كامل بجميع الرحلات المسجلة.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-muted/10">
                  <TableRow>
                    <TableHead className="text-right">المرجع</TableHead>
                    <TableHead className="text-center">العمولة</TableHead>
                    <TableHead className="text-left">الحالة</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {archive.length === 0 ? (
                    <TableRow><TableCell colSpan={3} className="text-center py-12 text-muted-foreground opacity-50 italic">لا توجد رحلات مسجلة.</TableCell></TableRow>
                  ) : (
                    archive.slice(0, 10).map((trip) => (
                      <TableRow key={trip.id} className="hover:bg-primary/5 transition-colors">
                        <TableCell className="font-bold text-xs">رحلة #{trip.id.slice(-4).toUpperCase()}</TableCell>
                        <TableCell className="text-center font-black text-primary">
                          {(trip.agentCommission || 0).toFixed(2)} {profile?.currency || 'JOD'}
                        </TableCell>
                        <TableCell className="text-left">
                          <Badge variant="secondary" className="text-[8px] font-bold h-5">
                            {trip.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <div className="p-4 bg-muted/20 rounded-2xl border-2 border-dashed border-primary/10 flex items-center gap-4">
          <ShieldCheck className="h-6 w-6 text-primary/40" />
          <p className="text-[10px] text-muted-foreground leading-relaxed font-medium">
            <strong>ميثاق المندوب السيادي [SC-700]:</strong> يتم احتساب العمولات آلياً عند اكتمال أول رحلة مدفوعة للمستخدم المحال. تخضع كافة العمولات للمراجعة الجنائية قبل صرفها لضمان نزاهة القلعة.
          </p>
        </div>

      </div>
    </AppLayout>
  );
}