'use client';

import { MoreHorizontal, Eye, Unlock, Ban, Banknote } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface UserRowActionsProps {
  userId: string;
  isFinancialFrozen: boolean;
  isSecurityFrozen: boolean;
  onAction: (action: 'view' | 'finance_freeze' | 'security_freeze', id: string, currentStatus?: boolean) => void;
}

/**
 * @component UserRowActions
 * @description THE REINFORCED COMMAND MENU (SC-567-FINAL)
 * Labels and icons standardized to match Sovereign Classified Terminology.
 * Logic: behavioral (Ban) vs financial (Restriction).
 */
export const UserRowActions = ({ userId, isFinancialFrozen, isSecurityFrozen, onAction }: UserRowActionsProps) => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-primary/10">
          <span className="sr-only">Open menu</span>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56" dir="rtl">
        <DropdownMenuLabel className="text-right">العمليات السيادية</DropdownMenuLabel>
        <DropdownMenuItem onClick={() => onAction('view', userId)} className="cursor-pointer text-right">
          <Eye className="ml-2 h-4 w-4" />
          التفاصيل والتحقيق
        </DropdownMenuItem>
        
        <DropdownMenuSeparator />
        
        {/* Financial Action (Classified) */}
        <DropdownMenuItem
          onClick={() => onAction('finance_freeze', userId, isFinancialFrozen)}
          className={cn(
            "cursor-pointer font-bold text-right",
            "text-orange-600 focus:text-orange-700"
          )}
        >
          <Banknote className="ml-2 h-4 w-4" />
          {isFinancialFrozen ? 'فك التجميد المالي' : 'تجميد مالي (تقييد)'}
        </DropdownMenuItem>

        {/* Security Action (THE DOUBLE-KILL) */}
        <DropdownMenuItem
          onClick={() => onAction('security_freeze', userId, isSecurityFrozen)}
          className={cn(
            "cursor-pointer font-bold text-right",
            isSecurityFrozen ? "text-green-600 focus:text-green-700" : "text-destructive focus:text-destructive"
          )}
        >
          {isSecurityFrozen ? <Unlock className="ml-2 h-4 w-4" /> : <Ban className="ml-2 h-4 w-4" />}
          {isSecurityFrozen ? 'إلغاء الحظر الأمني' : 'حظر أمني (طرد نهائي)'}
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => {
            navigator.clipboard.writeText(userId);
        }} className="text-[10px] text-muted-foreground text-right">
            نسخ المعرف الرقمي (UID)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
