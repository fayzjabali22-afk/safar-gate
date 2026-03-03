'use client';

import { MoreHorizontal, ShieldAlert, DollarSign, Eye, ShieldCheck, UserCheck } from 'lucide-react';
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
  onAction: (action: 'view' | 'finance_freeze' | 'security_freeze', id: string) => void;
}

/**
 * @component UserRowActions
 * @description THE REINFORCED COMMAND MENU (SC-566-UI)
 * Labels standardized to match Sovereign Terminology.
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
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>العمليات السيادية</DropdownMenuLabel>
        <DropdownMenuItem onClick={() => onAction('view', userId)} className="cursor-pointer">
          <Eye className="ml-2 h-4 w-4" />
          التفاصيل والتحقيق
        </DropdownMenuItem>
        
        <DropdownMenuSeparator />
        
        {/* Financial Action */}
        <DropdownMenuItem
          onClick={() => onAction('finance_freeze', userId)}
          className={cn(
            "cursor-pointer font-bold",
            isFinancialFrozen ? "text-green-600 focus:text-green-600" : "text-orange-600 focus:text-orange-600"
          )}
        >
          <DollarSign className="ml-2 h-4 w-4" />
          {isFinancialFrozen ? 'فك التجميد المالي (تفعيل)' : 'تجميد مالي (اشتراك)'}
        </DropdownMenuItem>

        {/* Security Action (THE DOUBLE-KILL) */}
        <DropdownMenuItem
          onClick={() => onAction('security_freeze', userId)}
          className={cn(
            "cursor-pointer font-bold",
            isSecurityFrozen ? "text-blue-600 focus:text-blue-600" : "text-destructive focus:text-destructive"
          )}
        >
          {isSecurityFrozen ? <UserCheck className="ml-2 h-4 w-4" /> : <ShieldAlert className="ml-2 h-4 w-4" />}
          {isSecurityFrozen ? 'إعادة المطرود (فك الحظر)' : 'حظر أمني (طرد من القلعة)'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
