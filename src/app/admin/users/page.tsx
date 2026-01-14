'use client';

import { useFirestore, useCollection } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { useMemo } from 'react';
import type { UserProfile } from '@/lib/data';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Users, Shield, Car, User } from 'lucide-react';
import { formatDate } from '@/lib/formatters';
import { AddAdminDialog } from '@/components/admin/add-admin-dialog';


// مكون لتحميل الصفوف (Skeleton Rows) لضمان تجربة مستخدم سلسة
function LoadingRows() {
  return (
    <>
      {[...Array(5)].map((_, i) => (
        <TableRow key={i}>
          <TableCell><Skeleton className="h-10 w-10 rounded-full" /></TableCell>
          <TableCell><Skeleton className="h-4 w-32" /></TableCell>
          <TableCell><Skeleton className="h-4 w-48" /></TableCell>
          <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
          <TableCell><Skeleton className="h-4 w-24" /></TableCell>
        </TableRow>
      ))}
    </>
  );
}

export default function AdminUsersPage() {
  const firestore = useFirestore();

  // 1. استعلام حي وذكي (Live Query)
  // يستخدم useMemo لمنع إعادة البناء العشوائي وهدر القراءات (Protocol 88)
  const usersQuery = useMemo(() => {
    if (!firestore) return null;
    // نجلب أحدث 50 مستخدم فقط كبداية لحماية الأداء
    return query(collection(firestore, 'users'), orderBy('createdAt', 'desc'), limit(50));
  }, [firestore]);

  // 2. جلب البيانات
  const { data: users, isLoading } = useCollection<UserProfile>(usersQuery);

  // دالة مساعدة لتحديد لون وشكل الدور (Visual Indicator)
  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'owner': return <Badge variant="destructive" className="flex gap-1 w-fit"><Shield className="h-3 w-3" /> مالك</Badge>;
      case 'admin': return <Badge variant="destructive" className="flex gap-1 w-fit"><Shield className="h-3 w-3" /> مدير</Badge>;
      case 'carrier': return <Badge variant="secondary" className="bg-blue-100 text-blue-800 hover:bg-blue-200 flex gap-1 w-fit"><Car className="h-3 w-3" /> ناقل</Badge>;
      case 'traveler': return <Badge variant="outline" className="flex gap-1 w-fit"><User className="h-3 w-3" /> مسافر</Badge>;
      default: return <Badge variant="outline" className="w-fit">غير محدد</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
              <CardTitle>إدارة المستخدمين</CardTitle>
              <CardDescription>
                  عرض وتعديل جميع المستخدمين في النظام.
              </CardDescription>
          </div>
          <AddAdminDialog />
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[80px]">الصورة</TableHead>
                  <TableHead>الاسم الكامل</TableHead>
                  <TableHead>معلومات الاتصال</TableHead>
                  <TableHead>الدور</TableHead>
                  <TableHead className="text-left">تاريخ الانضمام</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <LoadingRows />
                ) : users && users.length > 0 ? (
                  users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <Avatar>
                          <AvatarImage src={user.vehicleImageUrls?.[0]} alt={user.firstName} />
                          <AvatarFallback>{user.firstName?.charAt(0)}</AvatarFallback>
                        </Avatar>
                      </TableCell>
                      <TableCell className="font-medium">
                        {user.firstName} {user.lastName}
                        {user.isDeactivated && <span className="text-xs text-red-500 block font-bold mt-1">⚠️ حساب مجمد</span>}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col text-sm">
                          <span className="font-semibold">{user.phoneNumber}</span>
                          <span className="text-muted-foreground text-xs">{user.email}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {getRoleBadge(user.role)}
                      </TableCell>
                      <TableCell className="text-left text-muted-foreground text-sm" dir="ltr">
                        {/* استخدام الدالة المركزية الموحدة لضمان الاتساق */}
                        {user.createdAt ? formatDate(user.createdAt.toDate()) : 'غير محدد'}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                      لا يوجد مستخدمين مسجلين حتى الآن.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
