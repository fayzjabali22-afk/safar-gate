'use client';

import { useMemo } from 'react';
import { useUserProfile } from '@/hooks/use-user-profile';
import { SecurityVault } from '@/components/agent/cockpit/security-vault';
import { FieldArchive } from '@/components/agent/cockpit/field-archive';
import { AgentAchievementPulse } from '@/components/agent/agent-achievement-pulse';
import { useAgentArchive } from '@/hooks/use-agent-archive';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';

/**
 * @page AgentCockpit
 * @description THE REINFORCED SOVEREIGN COCKPIT (STERILIZED - V14.0 - SCR-868-FINAL)
 * [PROTOCOL 16]: Diamond Sterilized. Eradicated useDelegatePulse redundancy.
 * [PROTOCOL 88]: Derive achievement metrics from the Unified Archive Artery (SSOT).
 */
export default function AgentCockpit() {
  const { profile, securityLevel } = useUserProfile();
  
  // [SSOT]: Welded to the Unified Archive Artery to prevent "Data Echo"
  const { counts } = useAgentArchive();
  const isMaster = securityLevel === 'MASTER';

  // [PROTOCOL 43]: Data Contract - Extracting pure metrics from the Unified Artery
  const achievementMetrics = useMemo(() => ({
    target: profile?.agentTarget || 50,
    current: counts.success || 0, // Linked to the historical truth
    bonus: profile?.agentBonus || 0,
    currency: profile?.currency || 'JOD'
  }), [profile, counts.success]);

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-700 p-4 pb-32" dir="rtl">
      
      <header className="flex justify-between items-center px-2">
          <div className="flex items-center gap-3">
              <Link href="/agent">
                  <div className="p-2 bg-muted/20 hover:bg-primary/10 rounded-xl border border-primary/10 transition-colors cursor-pointer active:scale-90">
                      <ArrowRight className="h-5 w-5 text-foreground" />
                  </div>
              </Link>
              <div>
                  <h1 className="font-black text-xl tracking-tighter text-foreground">قمرة القيادة السيادية</h1>
                  <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">Sovereign Profile & Records</p>
              </div>
          </div>
          <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 font-black text-[9px] gap-1 px-3 py-1 rounded-full shadow-inner">
              <ShieldCheck className="h-3 w-3" /> إدارة الحساب
          </Badge>
      </header>

      <LocalErrorBoundary fallbackTitle="تعثر عداد الإنجازات">
        <AgentAchievementPulse metrics={achievementMetrics} isMaster={isMaster} firstName={profile?.firstName} />
      </LocalErrorBoundary>

      <div className="space-y-6">
          <LocalErrorBoundary fallbackTitle="تعثر غرفة الهوية">
            <SecurityVault />
          </LocalErrorBoundary>

          <LocalErrorBoundary fallbackTitle="تعثر الأرشيف الميداني">
            <FieldArchive />
          </LocalErrorBoundary>
      </div>

      <div className="p-4 bg-primary/5 rounded-3xl border border-dashed border-primary/20 text-center">
          <p className="text-[9px] font-bold text-muted-foreground leading-relaxed">
            <strong>ميثاق القمة [SCR-868-FINAL]:</strong> قمرة القيادة محصنة ومرتبطة بوحدة الحقيقة التاريخية. تمَّ إعدام كافة "الأشباح البرمجية" لضمان نزاهة العدادات.
          </p>
      </div>

    </div>
  );
}
