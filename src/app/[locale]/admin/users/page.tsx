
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
  ShieldCheck, 
  DollarSign, 
  Search, 
  Briefcase, 
  Filter,
  AlertCircle
} from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAdminUsers } from '@/hooks/use-admin-users';
import { useRouter } from 'next/navigation';

/**
 * @page AdminUsersIntelligence
 * @description THE REINFORCED AUDIT CENTER (STERILIZED - SC-562)
 * Protocol 16: Purged "Add Staff" noise. 
 * Protocol 30: Segmented view for Carriers and Travelers.
 */
export default function AdminUsersPage() {
  const router = useRouter();
  const {
    users,
    loading,
    fetchUsers,
    toggleUserFreeze,
    setFilterCountry,
    setFilterStatus
  } = useAdminUsers();

  const [activeTab, setActiveTab] = useState('all');

  // --- 1. Strategic Filtering (Local Segmenting) ---
  const filteredUsers = useMemo(() => {
    if (!users) return [];
    if (activeTab === 'all') return users;
    return users.filter(u => u.role === activeTab);
  }, [users, activeTab]);

  // --- 2. Operational Stats (The Pulse) ---
  const stats = useMemo(() => {
    if (!users) return { total: 0, carriers: 0, travelers: 0, frozen: 0 };
    return {
      total: users.length,
      carriers: users.filter(u => u.role === 'carrier').length,
      travelers: users.filter(u => u.role === 'traveler').length,
      frozen: users.filter(u => u.isFinancialFrozen || u.isDeactivated).length
    };
  }, [users]);

  const handleActionBridge = (action: 'view' | 'finance_freeze' | 'security_freeze', id: string) => {
    if (action === 'view') {
        router.push(`/admin/users/${id}`);
    } else {
        toggleUserFreeze(action, id);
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
    if (user.isDeactivated) return <Badge variant="destructive" className="animate-pulse">محظور أمنياً</Badge>;
    if (user.isFinancialFrozen) return <Badge className="bg-orange-100 text-orange-800 border-orange-200">مجمد مالياً</Badge>;
    return <Badge className="bg-green-100 text-green-800 border-green-200">نشط</Badge>;
  };

  return (
    <div className="space-y-6" dir="rtl">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
            <Users className="h-8 w-8 text-primary" />
            مركز استخبارات الجمهور
          </h1>
          <p className="text-muted-foreground text-sm">الرقابة والتحكم في المنتسبين (ناقلين ومسافرين).</p>
        </div>
        <div className="flex gap-2 bg-muted/20 p-1 rounded-lg border">
            <Button variant="ghost" size="sm" onClick={() => fetchUsers(false)} className="h-8 text-xs gap-2">
                <Search className="h-3.5 w-3.5" /> تحديث القائمة
            </Button>
        </div>
      </header>

      {/* 📊 Strategic Pulse Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-card/50 border-primary/20">
            <CardHeader className="p-4 pb-2"><CardDescription className="text-[10px] uppercase font-bold">إجمالي الجمهور</CardDescription></CardHeader>
            <CardContent className="p-4 pt-0 text-2xl font-black">{stats.total}</CardContent>
        </Card>
        <Card className="bg-blue-50/30 border-blue-200">
            <CardHeader className="p-4 pb-2"><CardDescription className="text-[10px] uppercase font-bold text-blue-600">الناقلون</CardDescription></CardHeader>
            <CardContent className="p-4 pt-0 text-2xl font-black text-blue-700">{stats.carriers}</CardContent>
        </Card>
        <Card className="bg-slate-50/30 border-slate-200">
            <CardHeader className="p-4 pb-2"><CardDescription className="text-[10px] uppercase font-bold">المسافرون</CardDescription></CardHeader>
            <CardContent className="p-4 pt-0 text-2xl font-black">{stats.travelers}</CardContent>
        </Card>
        <Card className="bg-red-50/30 border-red-200">
            <CardHeader className="p-4 pb-2"><CardDescription className="text-[10px] uppercase font-bold text-red-600">تحت العقوبة</CardDescription></CardHeader>
            <CardContent className="p-4 pt-0 text-2xl font-black text-red-700">{stats.frozen}</CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <TabsList className="bg-muted/50 border h-11 p-1">
                <TabsTrigger value="all" className="px-6 font-bold">الكل</TabsTrigger>
                <TabsTrigger value="carrier" className="px-6 font-bold gap-2"><Car className="h-4 w-4"/> الناقلون</TabsTrigger>
                <TabsTrigger value="traveler" className="px-6 font-bold gap-2"><UserIcon className="h-4 w-4"/> المسافرون</TabsTrigger>
            </TabsList>

            <div className="flex gap-2">
                <Select onValueChange={setFilterCountry} defaultValue="all">
                    <SelectTrigger className="w-[140px] h-11"><SelectValue placeholder="الدولة" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">كل الدول</SelectItem>
                        <SelectItem value="jordan">الأردن 🇯🇴</SelectItem>
                        <SelectItem value="ksa">السعودية 🇸🇦</SelectItem>
                    </SelectContent>
                </Select>
                <Select onValueChange={setFilterStatus} defaultValue="all">
                    <SelectTrigger className="w-[140px] h-11"><SelectValue placeholder="الحالة" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">كل الحالات</SelectItem>
                        <SelectItem value="active">🟢 نشط</SelectItem>
                        <SelectItem value="frozen">🔴 مجمد</SelectItem>
                    </SelectContent>
                </Select>
            </div>
        </div>

        <Card className="border-0 shadow-md overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead className="w-[300px] py-4">المنتسب</TableHead>
                  <TableHead>التصنيف</TableHead>
                  <TableHead>الحالة التشغيلية</TableHead>
                  <TableHead>النطاق الدولي</TableHead>
                  <TableHead className="text-center w-[100px]">⚙️</TableHead>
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
                        <div className="flex flex-col items-center gap-2">
                            <AlertCircle className="h-10 w-10 opacity-20" />
                            <span>لا يوجد منتسبون في هذا القطاع حالياً.</span>
                        </div>
                    </TableCell>
                  </TableRow>
                ) : filteredUsers.map((user) => (
                  <TableRow key={user.id} className="hover:bg-primary/5 transition-colors group">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10 border-2 border-background shadow-sm">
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
                    <TableCell>{getStatusIndicator(user)}</TableCell>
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
