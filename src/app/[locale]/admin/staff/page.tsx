'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, ShieldAlert } from 'lucide-react';

/**
 * @page StaffRegistryRedirector
 * @description THE REINFORCED REDIRECTOR (STERILIZED - SC-806 V3.4)
 * [SC-806 V3.4]: Eradicated the ghost twin UI. Fused into Unified Judicial Hub.
 * Protocol 16: Sterilized. SSOT Enforcement.
 */
export default function StaffPage() {
  const router = useRouter();

  useEffect(() => {
    // Sovereign Path Redirection to the Unified Tab
    router.replace(`/admin/audit-logs?tab=staff`);
  }, [router]);

  return (
    <div className="flex h-[70vh] w-full flex-col items-center justify-center gap-4 animate-in fade-in duration-500 bg-white rounded-[2.5rem]">
      <div className="bg-primary/10 p-6 rounded-full animate-pulse border border-primary/20">
        <ShieldAlert className="h-12 w-12 text-primary" />
      </div>
      <div className="text-center space-y-2">
        <h1 className="text-xl font-black text-slate-900 uppercase tracking-widest">Sovereign Fusion Active</h1>
        <p className="text-xs text-slate-500 font-bold">جاري نقلك إلى السجل الذهبي الموحد داخل ديوان العدالة...</p>
      </div>
      <Loader2 className="h-6 w-6 animate-spin text-primary mt-4" />
    </div>
  );
}
