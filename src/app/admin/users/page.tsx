'use client';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AddAdminDialog } from '@/components/admin/add-admin-dialog';
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import type { UserProfile } from '@/lib/data';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/lib/formatters';

export default function AdminUsersPage() {
  const firestore = useFirestore();
  const { data: users, isLoading } = useCollection<UserProfile>(
    firestore ? query(collection(firestore, 'users'), orderBy('createdAt', 'desc')) : null
  );

  return (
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
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>الاسم</TableHead>
              <TableHead>الدور</TableHead>
              <TableHead>تاريخ الانضمام</TableHead>
              <TableHead className="text-left">الإجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
                [...Array(5)].map((_, i) => (
                    <TableRow key={i}>
                        <TableCell><Skeleton className="h-4 w-3/4" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-1/2" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-3/4" /></TableCell>
                        <TableCell><Skeleton className="h-8 w-20" /></TableCell>
                    </TableRow>
                ))
            ) : users && users.length > 0 ? (
                users.map(user => (
                    <TableRow key={user.id}>
                        <TableCell>
                            <div className="font-medium">{user.firstName} {user.lastName}</div>
                            <div className="text-sm text-muted-foreground">{user.email}</div>
                        </TableCell>
                        <TableCell>
                            <Badge variant={user.role === 'carrier' ? 'secondary' : (user.role === 'admin' || user.role === 'owner' ? 'destructive' : 'outline')}>
                                {user.role === 'carrier' ? 'ناقل' : (user.role === 'admin' ? 'مدير' : (user.role === 'owner' ? 'مالك' : 'مسافر'))}
                            </Badge>
                        </TableCell>
                        <TableCell>
                            {user.createdAt ? formatDate(user.createdAt.toDate()) : 'غير محدد'}
                        </TableCell>
                        <TableCell className="text-left">
                            {/* Actions Dropdown Here */}
                        </TableCell>
                    </TableRow>
                ))
            ) : (
                 <TableRow>
                    <TableCell colSpan={4} className="text-center h-24">
                        لا يوجد مستخدمون لعرضهم.
                    </TableCell>
                </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
