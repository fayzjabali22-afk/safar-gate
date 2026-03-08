'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, ShieldAlert } from 'lucide-react';

/**
 * @page IdentityManagement (Ghost Redirector)
 * @description THE REINFORCED REDIRECTOR (STERILIZED - SC-806 V3.2)
 * [SC-806 V3.2]: Eradicated the ghost twin. Fused identity into unified staff hub.
 */
export default function IdentityManagementPage() {
  const router = useRouter();

  useEffect(() => {
    // Immediate Sovereign Redirection to the Unified Hub
    router.replace(`/admin/staff`);
  }, [router]);

  return (
    <div className="flex h-[70vh] w-full flex-col items-center justify-center gap-4 animate-in fade-in duration-500">
      <div className="bg-primary/10 p-6 rounded-full animate-pulse border border-primary/20 shadow-2xl">
        <ShieldAlert className="h-16 w-16 text-primary" />
      </div>
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-black text-foreground uppercase tracking-widest">Sovereign Fusion Active</h1>
        <p className="text-sm text-muted-foreground font-bold">تمَّ صهر سجل الهوية داخل مركز الكوادر الموحد لضمان وحدة الحقيقة.</p>
      </div>
      <Loader2 className="h-6 w-6 animate-spin text-primary mt-4" />
    </div>
  );
}
