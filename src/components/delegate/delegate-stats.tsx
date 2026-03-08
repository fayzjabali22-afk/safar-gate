'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, Coins, TrendingUp, Award, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DelegateStatsProps {
  stats: {
    totalEarnings: number;
    pendingEarnings: number;
    referralCount: number;
    conversionRate: string;
  };
  currency: string;
}

/**
 * @component DelegateStats
 * @description THE REINFORCED MONITOR (SC-700)
 * Visual representation of the delegate's growth and financial performance.
 */
export function DelegateStats({ stats, currency }: DelegateStatsProps) {
  const metrics = [
    {
      title: 'إجمالي العمولات',
      value: `${stats.totalEarnings.toFixed(2)} ${currency}`,
      desc: 'الأرباح المحققة والمعتمدة',
      icon: Coins,
      color: 'text-primary',
      bg: 'bg-primary/10'
    },
    {
      title: 'أرباح قيد المراجعة',
      value: `${stats.pendingEarnings.toFixed(2)} ${currency}`,
      desc: 'بانتظار اكتمال الرحلات',
      icon: TrendingUp,
      color: 'text-blue-500',
      bg: 'bg-blue-500/10'
    },
    {
      title: 'إجمالي الإحالات',
      value: stats.referralCount,
      desc: 'عدد المسجلين عبر الكود الخاص بك',
      icon: Users,
      color: 'text-emerald-500',
      bg: 'bg-emerald-500/10'
    },
    {
      title: 'معدل التحويل',
      value: stats.conversionRate,
      desc: 'نسبة الإحالات الناجحة',
      icon: Award,
      color: 'text-purple-500',
      bg: 'bg-purple-500/10'
    }
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {metrics.map((m, i) => (
        <Card key={i} className="border-primary/10 shadow-sm overflow-hidden group hover:border-primary/30 transition-all">
          <CardContent className="p-5 flex flex-col gap-2">
            <div className="flex justify-between items-start">
              <div className={cn("p-2 rounded-xl", m.bg)}>
                <m.icon className={cn("h-5 w-5", m.color)} />
              </div>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">{m.title}</p>
              <h3 className="text-2xl font-black mt-1">{m.value}</h3>
              <p className="text-[9px] text-muted-foreground mt-1 font-medium italic">{m.desc}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
