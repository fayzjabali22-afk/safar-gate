'use client';

import { useMemo } from 'react';
import { TrendingUp, Terminal, Zap, Award } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';
import { triggerHaptic } from '@/lib/utils';

/**
 * @component AgentAchievementPulse
 * @description THE REINFORCED ACHIEVEMENT REACTOR (STERILIZED - V1.1 - PROTOCOL 16)
 * [PROTOCOL 16]: Structural Hygiene. Handles its own calculation logic (SSOT).
 * [PROTOCOL 43]: Independent UI Island.
 * [PROTOCOL 13]: Anti-CLS via stable structure.
 */

interface AchievementMetrics {
  target: number;
  current: number;
  bonus: number;
  currency: string;
}

interface AgentAchievementPulseProps {
  metrics: AchievementMetrics;
  isMaster: boolean;
  firstName?: string;
}

export function AgentAchievementPulse({ metrics, isMaster, firstName }: AgentAchievementPulseProps) {
  
  // [PROTOCOL 16]: Localized SSOT for progress calculation - prevents parent chatter
  const progress = useMemo(() => {
    const { current, target } = metrics;
    if (!target || target <= 0) return 0;
    return Math.min((current / target) * 100, 100);
  }, [metrics]);

  const handleInteraction = () => {
    triggerHaptic('light');
  };

  return (
    <Card 
      className="border-primary/10 shadow-2xl overflow-hidden rounded-[2.5rem] bg-card relative cursor-pointer group active:scale-[0.98] transition-all"
      onClick={handleInteraction}
    >
      <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
      <CardContent className="space-y-6 pt-6 text-right">
          <div className="flex justify-between items-center">
              <div>
                  <h2 className="text-2xl font-black tracking-tight text-foreground">
                    {isMaster ? 'القائد فايز' : `كابتن ${firstName || ''}`}
                  </h2>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">إنجازات الوكيل السيادي</p>
              </div>
              <div className="p-3 bg-primary/10 rounded-2xl text-primary shadow-inner group-hover:rotate-12 transition-transform">
                  {isMaster ? <Terminal className="h-6 w-6" /> : <TrendingUp className="h-6 w-6" />}
              </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-muted/30 rounded-3xl border border-dashed text-right shadow-inner hover:bg-muted/50 transition-colors">
                  <span className="text-[9px] text-muted-foreground font-black uppercase flex items-center gap-1 justify-end">
                    المكافأة المستهدفة <Award className="h-2.5 w-2.5" />
                  </span>
                  <p className="text-xl font-black text-primary font-mono">{metrics.bonus} <span className="text-xs">{metrics.currency}</span></p>
              </div>
              <div className="p-4 bg-muted/30 rounded-3xl border border-dashed text-right shadow-inner hover:bg-muted/50 transition-colors">
                  <span className="text-[9px] text-muted-foreground font-black uppercase flex items-center gap-1 justify-end">
                    التقدم الميداني <Zap className="h-2.5 w-2.5" />
                  </span>
                  <p className="text-xl font-black text-foreground font-mono">{metrics.current} / {metrics.target}</p>
              </div>
          </div>

          <div className="space-y-2">
              <div className="flex justify-between text-[10px] font-black uppercase text-muted-foreground">
                  <span>مؤشر الإنجاز</span>
                  <span className="text-primary font-mono">{progress.toFixed(0)}%</span>
              </div>
              <Progress value={progress} className="h-2 bg-muted rounded-full" />
          </div>
      </CardContent>
    </Card>
  );
}
