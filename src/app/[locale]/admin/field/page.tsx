'use client';

import { useAdminUsers } from '@/hooks/use-admin-users';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Shield, ShieldAlert, Users, Gavel, Search, Globe, Filter, User, Ban, Unlock, Fingerprint, Bus, Car } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useRouter } from 'next/navigation';
import React, { useCallback } from 'react';
import { useActiveMarkets } from '@/hooks/use-active-markets';

/**
 * @page FieldCommandPage
 * @description THE REINFORCED CYBER-RADAR (DIAMOND STERILIZED - SC-715)
 * [SC-715]: Injected Vehicle Category filter & Cyber-Green Styling.
 * Protocol 16: Diamond Sterilization. Protocol 88: Resource Protection.
 */

// Pure Helper (Outside render scope)
const getStatusBadge = (user: any) => {
  if (user.isDeactivated) return <Badge variant="destructive" className="animate-pulse font-black">محظور أمنياً</Badge>;
  if (user.isFinancialFrozen) return <Badge className="bg-orange-500 text-white font-black">مجمد مالياً</Badge>;
  return <Badge variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50 font-black">نشط وصالح</Badge>;
};

export default function FieldCommandPage() {
  const router = useRouter();
  const { users, loading, filters, updateFilter, toggleUserFreeze } = useAdminUsers();
  const { activeMarkets, getMarketName, isLoading: isLoadingMarkets } = useActiveMarkets();

  const handleInspect = useCallback((userId: string) => {
    router.push(`/admin/users/${userId}`);
  }, [router]);

  return (
    <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-700 p-2 md:p-4" dir="rtl">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3 text-emerald-500">
            <Shield className="h-8 w-8 text-emerald-500 animate-pulse" />
            إدارة الميدان والعدالة
          </h1>
          <p className="text-muted-foreground text-sm mt-1 font-bold italic">غرفة العمليات التكتيكية لإنفاذ الدستور وتقييد المتلاعبين [Cyber-Green Mode].</p>
        </div>
        <div className="bg-emerald-500/10 px-4 py-2 rounded-xl border border-emerald-500/20 flex items-center gap-2 shadow-inner">
          <ShieldAlert className="h-5 w-5 text-emerald-500" />
          <span className="text-xs font-black text-emerald-500 uppercase tracking-widest">Sovereign Active Radar</span>
        </div>
      </header>

      {/* 🔍 THE RADAR CONTROLS (Multi-Dimensional Filter) */}
      <Card className="border-emerald-500/20 bg-emerald-500/5 shadow-sm overflow-visible">
        <CardContent className="p-4 flex flex-wrap gap-4 items-center">
          <div className="flex items-center gap-2 text-emerald-600 font-black px-2 border-l border-emerald-500/20 shrink-0">
            <Filter className="h-5 w-5" /> الرادار
          </div>
          
          <div className="flex-1 min-w-[200px] relative w-full">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500/50" />
            <Input 
              placeholder="ابحث عن اسم، هاتف، أو بريد إلكتروني..." 
              value={filters.query}
              onChange={(e) => updateFilter('q', e.target.value)}
              className="pr-10 h-12 font-bold bg-background border-emerald-500/10 focus:ring-emerald-500/30" 
            />
          </div>

          <Select value={filters.role} onValueChange={(v) => updateFilter('role', v)}>
            <SelectTrigger className="w-full md:w-[140px] h-12 font-bold bg-background border-emerald-500/10">
              <div className="flex items-center gap-2"><User className="h-4 w-4 text-emerald-500" /><SelectValue placeholder="التصنيف" /></div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الجمهور</SelectItem>
              <SelectItem value="carrier" className="font-bold text-blue-600">الناقلون</SelectItem>
              <SelectItem value="traveler" className="font-bold">المسافرون</SelectItem>
            </SelectContent>
          </Select>

          {/* [SC-715] VEHICLE CATEGORY FILTER (Bus vs Small) */}
          <Select value={filters.category} onValueChange={(v) => updateFilter('vcat', v)}>
            <SelectTrigger className="w-full md:w-[160px] h-12 font-bold bg-background border-emerald-500/20">
              <div className="flex items-center gap-2">
                {filters.category === 'bus' ? <Bus className="h-4 w-4 text-emerald-600" /> : <Car className="h-4 w-4 text-emerald-600" />}
                <SelectValue placeholder="فئة العتاد" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل المركبات</SelectItem>
              <SelectItem value="small" className="font-bold">🚗 مركبات صغيرة</SelectItem>
              <SelectItem value="bus" className="font-bold">🚌 حافلات (باصات)</SelectItem>
            </SelectContent>
          </Select>

          {/* [SSOT] Active Markets only */}
          <Select value={filters.country} onValueChange={(v) => updateFilter('country', v)} disabled={isLoadingMarkets}>
            <SelectTrigger className="w-full md:w-[160px] h-12 font-bold bg-background border-emerald-500/10">
              <div className="flex items-center gap-2">
                <Globe className={cn("h-4 w-4 text-emerald-500", isLoadingMarkets && "animate-spin")} />
                <SelectValue placeholder="الدولة" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="font-black">🌍 كافة الدول</SelectItem>
              {activeMarkets.map((market) => (
                <SelectItem key={market.id} value={market.id} className="font-bold">{market.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filters.status} onValueChange={(v) => updateFilter('status', v)}>
            <SelectTrigger className="w-full md:w-[140px] h-12 font-bold bg-background border-emerald-500/10">
              <SelectValue placeholder="الحالة" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الحالات</SelectItem>
              <SelectItem value="active" className="text-emerald-600 font-bold">🟢 نشط</SelectItem>
              <SelectItem value="frozen" className="text-destructive font-bold">🔴 عقوبة</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* 🚀 TARGET ACQUISITION GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          [...Array(6)].map((_, i) => <Skeleton key={i} className="h-48 w-full rounded-2xl bg-emerald-500/5" />)
        ) : users.length === 0 ? (
          <div className="col-span-full py-20 text-center opacity-30 border-2 border-dashed rounded-3xl border-emerald-500/20 bg-emerald-500/5">
            <Users className="h-16 w-16 mx-auto mb-4 text-emerald-500" />
            <p className="text-xl font-black italic">الرادار لم يرصد أي أهداف تطابق الفلترة الحالية.</p>
          </div>
        ) : (
          users.map(user => (
            <Card key={user.id} className={cn(
              "group overflow-hidden border-2 transition-all hover:shadow-xl",
              user.isDeactivated ? "border-destructive/30 bg-destructive/5" : "border-emerald-500/10 bg-card hover:border-emerald-500/30 shadow-sm"
            )}>
              <CardHeader className="p-4 pb-2 border-b bg-muted/30">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12 border-2 border-background shadow-md">
                      <AvatarImage src={user.photoURL || ""} alt={user.firstName} />
                      <AvatarFallback className="bg-emerald-500/10 text-emerald-600 font-black">{user.firstName?.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                      <span className="font-black text-sm">{user.firstName} {user.lastName}</span>
                      <div className="flex items-center gap-1">
                        <Badge variant="outline" className="w-fit text-[8px] h-4 font-mono uppercase tracking-widest bg-background">{user.role}</Badge>
                        {user.role === 'carrier' && (
                            <Badge variant="secondary" className="h-4 text-[8px] bg-emerald-500/10 text-emerald-700 border-emerald-500/20 font-black">
                                {user.vehicleCategory === 'bus' ? '🚌 BUS' : '🚗 SMALL'}
                            </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  {getStatusBadge(user)}
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <div className="grid grid-cols-2 gap-2 text-[10px] font-bold text-muted-foreground">
                  <div className="flex items-center gap-1.5 p-2 bg-emerald-500/5 rounded-lg border border-emerald-500/10">
                    <Globe className="h-3 w-3 text-emerald-500" /> 
                    {getMarketName(user.operatingCountry || '')}
                  </div>
                  <div className="flex items-center gap-1.5 p-2 bg-emerald-500/5 rounded-lg border border-emerald-500/10 cursor-pointer hover:bg-emerald-500/10" onClick={() => navigator.clipboard.writeText(user.id)}>
                    <Fingerprint className="h-3 w-3 text-emerald-500" /> {user.id.slice(0,10)}...
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <Button 
                    variant="default" 
                    size="sm" 
                    className="flex-1 font-black gap-2 bg-slate-900 hover:bg-emerald-900 transition-colors"
                    onClick={() => handleInspect(user.id)}
                  >
                    <Gavel className="h-4 w-4" /> التحقيق
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className={cn("flex-1 font-black gap-2", user.isDeactivated ? "text-emerald-600 border-emerald-600/20 hover:bg-emerald-50" : "text-destructive border-destructive/20 hover:bg-destructive/5")}
                    onClick={() => toggleUserFreeze('security_freeze', user.id, !!user.isDeactivated)}
                  >
                    {user.isDeactivated ? <Unlock className="h-4 w-4" /> : <Ban className="h-4 w-4" />}
                    {user.isDeactivated ? "رفع الحظر" : "حظر أمني"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <div className="p-6 bg-slate-900 text-white rounded-3xl relative overflow-hidden shadow-2xl border border-emerald-500/20">
        <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500 animate-pulse" />
        <div className="flex items-center gap-4">
          <div className="bg-emerald-500/20 p-3 rounded-full border border-emerald-500/30"><Gavel className="h-8 w-8 text-emerald-500" /></div>
          <div>
            <h4 className="text-lg font-black italic text-emerald-500 uppercase tracking-tighter">Cyber-Justice Protocol Enabled</h4>
            <p className="text-xs text-slate-400 leading-relaxed max-w-2xl font-medium">
              أيها القائد، تمَّ تحديث الرادار الميداني لدعم جرد الأسطول اللوجستي دولياً. كافة القرارات المتخذة هنا يتم توثيقها جزيئياً في "السجل القانوني" تحت فلتر الميدان لضمان نزاهة القلعة [Protocol 20].
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
