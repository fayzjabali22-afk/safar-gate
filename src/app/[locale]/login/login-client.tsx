"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/routing";
import { useTranslations, useLocale } from "next-intl";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Ship, User } from "lucide-react";

import { useLogin } from "@/hooks/use-login";
import { Logo } from "@/components/logo";
import { getCountries, getCountryCallingCode } from "react-phone-number-input";
import arNames from "react-phone-number-input/locale/ar";
import enNames from "react-phone-number-input/locale/en";

import Select from "react-select";

import { useToast } from "@/hooks/use-toast";
import { Checkbox } from "@/components/ui/checkbox";
import { triggerHaptic } from "@/lib/utils";

/**
 * @page LoginPhone
 * @description THE REINFORCED SOVEREIGN PORTAL (STERILIZED - V11.0 - SCR-046)
 * [PROTOCOL 16]: Dumb UI focusing only on presentation.
 */
export default function LoginPhone() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useTranslations();
  const locale = useLocale();
  const { toast } = useToast();

  const [selectedCountry, setSelectedCountry] = useState("JO");
  const [callingCode, setCallingCode] = useState("962");

  const {
    loading,
    formData,
    setFormData,
    handleCheckPhone,
    returningUser,
    handleReturningUserLogin,
  } = useLogin();

  const countries = getCountries().map((country) => ({
    value: country,
    label: `${locale === "ar" ? arNames[country] : enNames[country]} (+${getCountryCallingCode(country)})`,
    code: getCountryCallingCode(country)
  }));

  const handleNext = async () => {
    if (!formData.email.trim() || (formData.password?.length || 0) < 8 || !formData.firstName) {
      toast({ variant: "destructive", title: "بيانات ناقصة", description: "يرجى استيفاء الحقول السيادية." });
      return;
    }
    await handleCheckPhone();
  };

  const goToTerms = () => {
    triggerHaptic('light');
    router.push("/terms?from=login");
  };

  if (returningUser) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-background" dir={locale === "ar" ? "rtl" : "ltr"}>
        <div className="w-full max-w-md space-y-8 animate-in zoom-in duration-500">
          <div className="text-center"><Logo /><h2 className="text-3xl font-black">{t("common.appName")}</h2></div>
          <div className="space-y-6 bg-card p-8 rounded-[2rem] border-2 border-primary/20 shadow-2xl text-center">
            <div className="bg-primary/10 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 border border-primary/20">
                <User className="h-10 w-10 text-primary" />
            </div>
            <h3 className="text-xl font-bold">مرحباً بعودتك، {returningUser.firstName}</h3>
            <div className="space-y-4">
                <Input type="password" placeholder="كلمة المرور" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="h-12 text-center" />
                <Button className="w-full h-14 text-xl font-black" onClick={handleReturningUserLogin} disabled={loading}>
                    {loading ? <Loader2 className="animate-spin" /> : "دخول سيادي"}
                </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-background" dir={locale === "ar" ? "rtl" : "ltr"}>
      <div className="w-full max-w-md space-y-8">
        <div className="text-center"><Logo /><h2 className="text-3xl font-black">{t("common.appName")}</h2></div>
        <div className="space-y-6 bg-card p-6 rounded-[2rem] border shadow-sm">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t("auth.phone")}</Label>
              <div className="flex rounded-md h-12 focus-within:ring-2 focus-within:ring-primary overflow-hidden border border-input">
                <Input type="tel" className="border-0 rounded-none focus-visible:ring-0 text-left ltr h-full" placeholder="998xxxxx" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} disabled={loading} />
                <div className="flex items-center px-2 bg-muted text-sm border-l border-r">+{callingCode}</div>
                <div className="min-w-[120px] bg-muted">
                  <Select options={countries} isSearchable placeholder={locale === "ar" ? "الدولة" : "Country"} value={countries.find((c) => c.value === selectedCountry)} onChange={(selected: any) => { setSelectedCountry(selected.value); setCallingCode(selected.code); }} styles={{ control: (base) => ({ ...base, border: "none", background: "transparent" }) }} />
                </div>
              </div>
            </div>
            <Input placeholder={t("auth.name")} value={formData.firstName} onChange={(e) => setFormData({ ...formData, firstName: e.target.value })} disabled={loading} className="h-12" />
            <Input type="email" placeholder={t("auth.email")} value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} disabled={loading} className="h-12" />
            <Input type="password" placeholder={t("auth.password")} value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} disabled={loading} className="h-12" />
            <div className="flex items-center gap-2 p-2 bg-muted/30 rounded-lg border border-dashed border-primary/20">
              <Checkbox id="terms-check" checked={formData.agreed} onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, agreed: Boolean(checked) }))} />
              <label htmlFor="terms-check" className="text-xs font-bold cursor-pointer">أوافق على <button type="button" onClick={goToTerms} className="text-primary underline">الميثاق السيادي</button></label>
            </div>
            <div className="flex gap-2">
              <Button className="w-full h-14 text-xl font-black" onClick={handleNext} disabled={loading || !formData.phone || !formData.agreed}>{loading ? <Loader2 className="animate-spin" /> : t("common.next")}</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
