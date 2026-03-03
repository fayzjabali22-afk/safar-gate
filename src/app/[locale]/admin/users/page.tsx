'use client';

import { useState, useMemo } from 'react';
import { UserRowActions } from '@/components/admin/users/user-row-actions';
import type { UserProfile } from '@/lib/data';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Users, 
  Car, 
  User as UserIcon, 
  Search, 
  AlertCircle,
  ShieldCheck,
  ShieldAlert,
  Banknote,
  Info,
  ExternalLink
} from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAdminUsers } from '@/hooks/use-admin-users';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

/**
 * @page AdminUsersIntelligence
 * @description THE REINFORCED INTELLIGENCE CENTER (SC-568-ISOLATION)
 * [SC-568]: Audience Isolation enforced. Staff are strictly excluded from this view.
 * Protocol 16: Sterilized and decoupled from Staff logic.
 * CSS Freeze: 100% compliant.
 */
export default function AdminUsersPage() {
  const router = useRouter();
  const {
    users,
    loading,
    fetchUsers,
    toggleUserFreeze,
    setFilterCountry,
    setFilterStatus,
    filters
  } = useAdminUsers();

  const [activeTab, setActiveTab] = useState('all');

  const filteredUsers = useMemo(() => {
    if (!users) return [];
    if (activeTab === 'all') return users;
    return users.filter(u => u.role === activeTab);
  }, [users, activeTab]);

  const stats = useMemo(() => {
    if (!users) return { total: 0, carriers: 0, travelers: 0, frozen: 0 };
    return {
      total: users.length,
      carriers: users.filter(u => u.role === 'carrier').length,
      travelers: users.filter(u => u.role === 'traveler').length,
      frozen: users.filter(u => u.isFinancialFrozen || u.isDeactivated).length
    };
  }, [users]);

  const handleActionBridge = (action: 'view' | 'finance_freeze' | 'security_freeze', id: string, currentStatus?: boolean) => {
    if (action === 'view') {
        router.push(`/admin/users/${id}`);
    } else {
        toggleUserFreeze(action, id, currentStatus || false);
    }
  };

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'carrier': return <Badge variant="secondary" className="bg-blue-100 text-blue-800 gap-1"><Car className="h-3 w-3"/> ناقل</Badge>;
      case 'traveler': return <Badge variant="outline" className="gap-1"><UserIcon className="h-3 w-3"/> مسافر</Badge>;
      default: return <Badge variant="outline">غير محدد</Badge>;
    }
  };
  
  const getStatusIndicator = (user: UserProfile) => {
    return (
      <div className="flex flex-col gap-1 items-center">
        {user.isDeactivated ? (
          <Badge variant="destructive" className="animate-pulse gap-1.5 px-3 font-bold">
            <ShieldAlert className="h-3 w-3" /> محظور أمنياً
          </Badge>
        ) : (
          <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50 gap-1.5 px-3">
            <ShieldCheck className="h-3 w-3" /> آمن
          </Badge>
        )}

        {user.isFinancialFrozen && (
          <Badge variant="secondary" className="gap-1.5 px-3 bg-orange-100 text-orange-800 border-orange-200">
            <Banknote className="h-3 w-3" /> مجمد مالياً
          </Badge>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500" dir="rtl">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3 text-foreground">
            <Users className="h-8 w-8 text-primary" />
            مركز استخبارات الجمهور
          </h1>
          <p className="text-muted-foreground text-sm">الرقابة والتحكم في المنتسبين (ناقلين ومسافرين) فقط.</p>
        </div>
        <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => fetchUsers(false)} className="h-9 gap-2 font-bold hover:bg-primary/5">
                <Search className="h-4 w-4" /> تحديث السجل المدني
            </Button>
        </div>
      </header>

      {/* 📊 Strategic Pulse Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-card/50 border-primary/20 shadow-sm">
            <CardHeader className="p-4 pb-2"><CardDescription className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">إجمالي الجمهور العام</CardDescription></CardHeader>
            <CardContent className="p-4 pt-0 text-2xl font-black">{stats.total}</CardContent>
        </Card>
        <Card className="bg-blue-50/30 border-blue-200 shadow-sm">
            <CardHeader className="p-4 pb-2"><CardDescription className="text-[10px] uppercase font-black text-blue-600 tracking-widest">الناقلون النشطون</CardDescription></CardHeader>
            <CardContent className="p-4 pt-0 text-2xl font-black text-blue-700">{stats.carriers}</CardContent>
        </Card>
        <Card className="bg-slate-50/30 border-slate-200 shadow-sm">
            <CardHeader className="p-4 pb-2"><CardDescription className="text-[10px] uppercase font-black text-muted-foreground tracking-widest">المسافرون</CardDescription></CardHeader>
            <CardContent className="p-4 pt-0 text-2xl font-black">{stats.travelers}</CardContent>
        </Card>
        <Card className="bg-red-50/30 border-red-200 shadow-sm">
            <CardHeader className="p-4 pb-2"><CardDescription className="text-[10px] uppercase font-black text-red-600 tracking-widest">تحت العقوبة</CardDescription></CardHeader>
            <CardContent className="p-4 pt-0 text-2xl font-black text-red-700">{stats.frozen}</CardContent>
        </Card>
      </div>

      {/* 🛑 Sovereign Isolation Alert */}
      <div className="bg-muted/30 p-4 rounded-xl border border-dashed border-primary/30 flex items-start gap-4 transition-all hover:bg-muted/40">
          <div className="bg-primary/10 p-2 rounded-full mt-0.5">
            <Info className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1">
              <p className="text-sm text-foreground font-bold mb-1">تنبيه حرس الحدود (Isolation Rule)</p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                  هذه القائمة مخصصة حصراً للجمهور العام (ناقلين ومسافرين). تمَّ عزل الكوادر والموظفين برمجياً لضمان عدم تداخل السلطات. لإدارة طاقم العمل، يرجى الانتقال إلى السجل الوظيفي.
              </p>
          </div>
          <Button variant="outline" size="sm" className="shrink-0 gap-2 font-bold" onClick={() => router.push('/admin/staff')}>
              سجل الكوادر <ExternalLink className="h-3.5 w-3.5" />
          </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <TabsList className="bg-muted/50 border h-11 p-1">
                <TabsTrigger value="all" className="px-6 font-bold">الكل</TabsTrigger>
                <TabsTrigger value="carrier" className="px-6 font-bold gap-2"><Car className="h-4 w-4"/> الناقلون</TabsTrigger>
                <TabsTrigger value="traveler" className="px-6 font-bold gap-2"><UserIcon className="h-4 w-4"/> المسافرون</TabsTrigger>
            </TabsList>

            <div className="flex gap-2">
                <Select onValueChange={setFilterCountry} value={filters.country}>
                    <SelectTrigger className="w-[140px] h-11 bg-card border-primary/20"><SelectValue placeholder="الدولة" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">كل الدول</SelectItem>
                        <SelectItem value="jordan">الأردن 🇯🇴</SelectItem>
                        <SelectItem value="ksa">السعودية 🇸🇦</SelectItem>
                    </SelectContent>
                </Select>
                <Select onValueChange={setFilterStatus} value={filters.status}>
                    <SelectTrigger className="w-[140px] h-11 bg-card border-primary/20"><SelectValue placeholder="الحالة" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">كل الحالات</SelectItem>
                        <SelectItem value="active">🟢 نشط</SelectItem>
                        <SelectItem value="frozen">🔴 عقوبة نشطة</SelectItem>
                    </SelectContent>
                </Select>
            </div>
        </div>

        <Card className="border-0 shadow-md overflow-hidden bg-card">
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead className="w-[300px] py-4">المنتسب</TableHead>
                  <TableHead>التصنيف</TableHead>
                  <TableHead className="text-center">الوضعية التشغيلية</TableHead>
                  <TableHead>الاختصاص</TableHead>
                  <TableHead className="text-center w-[100px]">إجراء سيادي</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  [...Array(5)].map((_, i) => (
                    <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-12 w-full" /></TableCell></TableRow>
                  ))
                ) : filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-48 text-center text-muted-foreground">
                        <div className="flex flex-col items-center gap-2 opacity-40">
                            <AlertCircle className="h-10 w-10" />
                            <span className="font-bold">لا يوجد منتسبون يطابقون معايير البحث في هذا القطاع.</span>
                        </div>
                    </TableCell>
                  </TableRow>
                ) : filteredUsers.map((user) => (
                  <TableRow key={user.id} className={cn("transition-colors group", user.isDeactivated && "bg-destructive/5")}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10 border-2 border-background shadow-sm group-hover:border-primary/30 transition-all">
                          <AvatarImage src={user.photoURL || ""} alt={user.firstName} />
                          <AvatarFallback className="bg-primary/10 text-primary font-black">{user.firstName?.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-black text-foreground group-hover:text-primary transition-colors">{user.firstName} {user.lastName}</div>
                          <div className="text-[10px] text-muted-foreground font-mono" dir="ltr">{user.phoneNumber || user.email}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{getRoleBadge(user.role)}</TableCell>
                    <TableCell className="text-center">{getStatusIndicator(user)}</TableCell>
                    <TableCell className="text-xs font-bold text-muted-foreground">
                      {user.jurisdiction?.origin ? `${user.jurisdiction.origin} ⟷ ${user.jurisdiction.destination}` : '-'}
                    </TableCell>
                    <TableCell className="text-center">
                      <UserRowActions 
                        userId={user.id}
                        isFinancialFrozen={!!user.isFinancialFrozen} 
                        isSecurityFrozen={!!user.isDeactivated}
                        onAction={handleActionBridge} 
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </Tabs>
    </div>
  );
}
