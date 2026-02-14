'use client';

import { MoreHorizontal, Eye, FileText, Ban } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useRouter } from 'next/navigation';
import { useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { TripData } from '@/hooks/use-admin-trips';


interface TripRowActionsProps {
  trip: TripData;
  onView: () => void;
}

export function TripRowActions({ trip, onView }: TripRowActionsProps) {
  const router = useRouter();
  const firestore = useFirestore();
  const { toast } = useToast();

  const handleForceCancel = async () => {
    if (!firestore) return;
    
    if (trip.status === 'Completed' || trip.status === 'Cancelled') {
      toast({ title: "إجراء غير مسموح", description: "لا يمكن إلغاء رحلة منتهية.", variant: "destructive" });
      return;
    }

    const confirmed = window.confirm(`هل أنت متأكد من الإلغاء القسري للرحلة رقم ${trip.id.slice(0,6)}؟\n\nسيتم إشعار الأطراف فوراً.`);
    
    if (!confirmed) return;

    try {
      await updateDoc(doc(firestore, 'trips', trip.id), {
        status: 'Cancelled',
        cancellationReason: 'قرار إداري: إلغاء قسري من قبل المشرف (Force Cancel)',
        cancelledAt: serverTimestamp(),
        cancelledBy: 'admin'
      });

      toast({ title: "تم التنفيذ", description: "تم إلغاء الرحلة قسرياً." });
      router.refresh();
    } catch (error) {
      console.error("Force Cancel Error:", error);
      toast({ title: "خطأ", description: "فشلت عملية الإلغاء.", variant: "destructive" });
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-8 w-8 p-0">
          <span className="sr-only">فتح القائمة</span>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>الإجراءات</DropdownMenuLabel>
        <DropdownMenuItem onClick={() => navigator.clipboard.writeText(trip.id)}>
          <FileText className="mr-2 h-4 w-4" /> نسخ المعرف (ID)
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onView}>
            <Eye className="mr-2 h-4 w-4" /> التفاصيل والتدقيق
        </DropdownMenuItem>
        
        <DropdownMenuSeparator />
        <DropdownMenuItem 
          onClick={handleForceCancel}
          className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer flex items-center gap-2"
        >
          <Ban className="h-4 w-4" />
          <span>إلغاء قسري (Force Cancel)</span>
        </DropdownMenuItem>

      </DropdownMenuContent>
    </DropdownMenu>
  );
}
