"use client";

import { useLogin } from "@/hooks/use-login";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { useTranslations, useLocale } from "next-intl";
import { triggerHaptic } from "@/lib/utils";

/**
 * @page LoginPhone
 * @description THE REINFORCED SOVEREIGN PORTAL (STERILIZED - V12.0 - SCR-047)
 * [PROTOCOL 16]: Dumb UI focusing only on presentation.
 * [SCR-047]: Implemented Final Clean UI based on Sovereign Audit.
 */
export default function LoginPhone() {
  const t = useTranslations();
  const locale = useLocale();
  const { 
    loading, 
    formData, 
    setFormData, 
    handleReturningUserLogin 
  } = useLogin();

  const onLoginClick = async () => {
    triggerHaptic('light');
    await handleReturningUserLogin();
  };

  return (
    <div 
      className="flex min-h-screen flex-col items-center justify-center p-4 bg-background" 
      dir={locale === "ar" ? "rtl" : "ltr"}
    >
      <div className="w-full max-w-md space-y-8 animate-in fade-in duration-700">
        <div className="text-center">
          <Logo />
          <h2 className="text-3xl font-black mt-2 tracking-tighter">
            {t("common.appName")}
          </h2>
          <p className="text-muted-foreground text-sm font-bold uppercase tracking-widest mt-1 opacity-60">
            Sovereign Access Node
          </p>
        </div>

        <div className="space-y-6 bg-card p-8 rounded-[2.5rem] border shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-primary/20" />
          
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-muted-foreground mr-1">
                {t("auth.email")}
              </label>
              <Input 
                type="email" 
                placeholder="name@safar-gate.com" 
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                disabled={loading}
                className="h-12 bg-muted/20 border-primary/10 font-mono"
                dir="ltr"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-muted-foreground mr-1">
                {t("auth.password")}
              </label>
              <Input 
                type="password" 
                placeholder="••••••••" 
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                disabled={loading}
                className="h-12 bg-muted/20 border-primary/10 font-mono"
                dir="ltr"
              />
            </div>
          </div>

          <Button 
            className="w-full h-14 text-xl font-black shadow-lg rounded-2xl transition-all active:scale-95" 
            onClick={onLoginClick}
            disabled={loading || !formData.email || !formData.password}
          >
            {loading ? <Loader2 className="animate-spin h-6 w-6" /> : t("auth.login")}
          </Button>

          <p className="text-center text-[10px] text-muted-foreground font-bold italic">
            تمَّ رتق شريان الدخول بختم التعقيم الماسي [SCR-047].
          </p>
        </div>
      </div>
    </div>
  );
}
