"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/routing";
import { useTranslations, useLocale } from "next-intl";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Car, Eye, EyeOff, Loader2, Ship, User } from "lucide-react";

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
  const { toast } = useToast();

  const [roleFromUrl, setRoleFromUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState("JO");
  const [callingCode, setCallingCode] = useState("962");
  const [redirectingToTerms, setRedirectingToTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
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

  useEffect(() => {
    // [SCR-952] NEURAL SYNC: Capturing the legal seal from local storage
    const agreed = localStorage.getItem("termsAgreed");
    if (agreed === "true") {
      setFormData((prev) => ({ ...prev, agreed: true }));
    }
  }, [setFormData]);

  useEffect(() => {
    const role = searchParams.get("role");
    if (role === "carrier" || role === "traveler") {
      setRoleFromUrl(role);
      setFormData((prev) => ({ ...prev, role }));
    } else {
      router.replace("/");
    }
  }, [searchParams, setFormData, router]);

  if (!roleFromUrl) return null;

  const handleNext = async () => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const phoneRegex = /^\d{7,15}$/;
    const passwordRegex = /^.{8,}$/;
    const nameRegex = /^[\u0600-\u06FF a-zA-Z]{2,50}$/;

    if (!nameRegex.test(formData.firstName.trim())) {
      toast({ variant: "destructive", title: "اسم غير صحيح", description: "أدخل اسمك بالعربي أو الإنجليزي (2-50 حرف)" });
      return;
    }
    if (!phoneRegex.test(formData.phone.trim())) {
      toast({ variant: "destructive", title: "رقم هاتف غير صحيح", description: "أدخل أرقام فقط من 7 إلى 15 خانة" });
      return;
    }
    if (!emailRegex.test(formData.email.trim())) {
      toast({ variant: "destructive", title: "بريد إلكتروني غير صحيح", description: "مثال: example@gmail.com" });
      return;
    }
    if (!passwordRegex.test(formData.password)) {
      toast({ variant: "destructive", title: "كلمة مرور ضعيفة", description: "8 خانات على الأقل" });
      return;
    }
    // [SCR-960] ATOMIC VALIDATION: 8-char password is non-negotiable
    if (
      !formData.email.trim() ||
      (formData.password?.length || 0) < 8 ||
      !formData.firstName
    ) {
      toast({
        variant: "destructive",
        title: "بيانات ناقصة أو ضعيفة",
        description: "يجب إدخال الاسم والبريد وكلمة مرور من 8 خانات على الأقل.",
      });
      return;
    }

    setSubmitting(true);
    const result = await handleCheckPhone();

    if (result.success && !result.isReturningUser) {
      localStorage.setItem("tempEmail", formData.email);
      localStorage.setItem("tempPassword", formData.password);
      localStorage.setItem("tempPhone", formData.phone);
      localStorage.setItem("tempName", formData.firstName);
      localStorage.setItem("tempCallingCode", callingCode);
      localStorage.setItem("tempCountryCode", selectedCountry);
      const returnPath = searchParams.get("returnTo");
      const nextUrl = `/login-client?role=${formData.role}${returnPath ? `&returnTo=${encodeURIComponent(returnPath)}` : ""}`;
      router.push(nextUrl);
    }
    setSubmitting(false);
  };

  const goToTerms = () => {
    triggerHaptic('light');
    await handleReturningUserLogin();
  };

  return (
    <div 
      className="flex min-h-screen flex-col items-center justify-center p-4 bg-background" 
      dir={locale === "ar" ? "rtl" : "ltr"}
    >
      <div className="w-full max-w-md space-y-3 ">
        <div className="flex flex-col items-center text-center">
          <Logo />
          <h2 className="text-3xl font-black mt-2 tracking-tighter">
            {t("common.appName")}
          </h2>
          <p className="text-muted-foreground text-sm font-bold uppercase tracking-widest mt-1 opacity-60">
            Sovereign Access Node
          </p>
        </div>
        <div className="text-center pt-3">
          <p className="text-xs text-muted-foreground">
            {locale === 'ar' ? 'هل تمتلك حساب بالفعل؟ ' : 'Do you already have an account?'}
            <button
              type="button"
              onClick={() => router.push('/email-login')}
              className="text-primary underline font-bold hover:opacity-80"
            >
              {locale === 'ar' ? 'سجّل دخول من هنا' : 'Log in here'}
            </button>
          </p>
        </div>
        <div className="space-y-6 bg-card p-6 rounded-xl border shadow-sm">
          <div className="space-y-4">
            <div className="border rounded-lg p-4 text-center flex flex-col items-center gap-2 bg-primary/10 border-primary">
              {formData.role === "carrier" ? (
                <>
                  <Car className="h-8 w-8 text-primary" />
                  <span className="font-bold">{t("carrier.title")}</span>
                </>
              ) : (
                <>
                  <User className="h-8 w-8 text-primary" />
                  <span className="font-bold">{t("traveler.title")}</span>
                </>
              )}
            </div>
            {/* phone */}
            <div className="space-y-2">
              <Label>{t("auth.phone")}</Label>
              <div className="flex rounded-md h-10 focus-within:ring-2 focus-within:ring-primary overflow-hidden border border-input" dir="rtl">
                <Input
                  type="tel"
                  inputMode="numeric"
                  className="border-0 rounded-none focus-visible:ring-0 text-left h-full"
                  placeholder="998xxxxx"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  disabled={loading}
                />
                <div className="flex items-center px-2 bg-muted text-sm border-l border-r">+{callingCode}</div>
                <div className="min-w-[155px] bg-muted">
                  <Select
                    options={countries}
                    isSearchable
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                    className="react-select-container"
                    classNamePrefix="react-select"
                    placeholder={locale === "ar" ? "الدولة" : "Country"}
                    value={countries.find((c) => c.value === selectedCountry)}
                    onChange={(selected: any) => {
                      setSelectedCountry(selected.value);
                      setCallingCode(selected.code);
                    }}
                    styles={{
                      control: (base) => ({
                        ...base,
                        border: "none",
                        boxShadow: "none",
                        minHeight: "40px",
                        background: "transparent"
                      }),
                      menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                      menu: (base) => ({ ...base, backgroundColor: "hsl(var(--card))" }),
                      option: (base, state) => ({
                        ...base,
                        backgroundColor: state.isFocused ? "hsl(var(--primary) / 0.1)" : "transparent",
                        color: "inherit",
                        cursor: "pointer"
                      }),
                      singleValue: (base) => ({ ...base, color: "inherit" }),
                      input: (base) => ({ ...base, color: "inherit" })
                    }}
                  />
                </div>
              </div>
            </div>
            {/* name */}
            <div className="space-y-2">
              <Label>{t("auth.name")}</Label>
              <Input
                type="text"
                placeholder="Your Name"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                disabled={loading}
              />
            </div>
            {/* email */}
            <div className="space-y-2">
              <Label>{t("auth.email")}</Label>
              <Input
                type="email"
                placeholder="example@gmail.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                disabled={loading}
              />
            </div>
            {/* password */}
            <div className="space-y-2">
              <Label>{t("auth.password")}</Label>
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="8 characters min"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  disabled={loading}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                  className="absolute inset-y-0 right-3 flex items-center text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            {/* checkbox */}
            <div className="flex items-center gap-2 p-2 bg-muted/30 rounded-lg border border-dashed border-primary/20">
              <Checkbox
                id="terms-check"
                checked={formData.agreed}
                onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, agreed: Boolean(checked) }))}
              />
              <label htmlFor="terms-check" className="text-xs font-bold cursor-pointer">
                {locale === "ar" ? (
                  <>
                    أوافق على{" "}
                    <button
                      type="button"
                      disabled={redirectingToTerms}
                      onClick={goToTerms}
                      className="inline-flex items-center text-primary underline hover:opacity-80"
                    >
                      الميثاق السيادي (الشروط)
                      {redirectingToTerms && (
                        <Loader2 className="ml-1 h-3 w-3 animate-spin" />
                      )}
                    </button>
                  </>
                ) : (
                  <>
                    I agree to the{" "}
                    <button
                      type="button"
                      disabled={redirectingToTerms}
                      onClick={goToTerms}
                      className="inline-flex items-center text-primary underline hover:opacity-80"
                    >
                      Sovereign Constitution
                      {redirectingToTerms && (
                        <Loader2 className="ml-1 h-3 w-3 animate-spin" />
                      )}
                    </button>
                  </>
                )}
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
            {/* buttons */}
            <div className="flex gap-2 pt-2">
              <Button
                className="w-2/3 h-12 text-lg font-black"
                onClick={handleNext}
                disabled={submitting || !formData.phone || !formData.email || (formData.password?.length || 0) < 8 || !formData.firstName || !formData.agreed}
              >
                {submitting ? <Loader2 className="animate-spin" /> : t("common.next")}
              </Button>
              <Button
                variant="outline"
                className="w-1/3 h-12 font-bold"
                onClick={() => router.push("/")}
              >
                {t("common.back")}
              </Button>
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
