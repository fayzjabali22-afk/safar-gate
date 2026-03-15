// "use client";

// import { useEffect, useState } from "react";
// import { useSearchParams } from "next/navigation";
// import { useRouter } from "@/i18n/routing";
// import { useTranslations, useLocale } from "next-intl";

// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { Label } from "@/components/ui/label";
// import { Loader2, Ship, User } from "lucide-react";

// import { useLogin } from "@/hooks/use-login";
// import { Logo } from "@/components/logo";
// import PhoneInput from 'react-phone-number-input'
// import ar from "react-phone-number-input/locale/ar"
// import en from "react-phone-number-input/locale/en"
// import { useToast } from '@/hooks/use-toast';
// import { Checkbox } from "@/components/ui/checkbox";
// import Link from "next/link";
// import { getCountries, getCountryCallingCode } from "react-phone-number-input";

// /**
//  * @page LoginPhone
//  * @description ARTERIAL CONTINUITY VERSION (SC-614-STERILIZED)
//  * Purged dead InstallPrompt reference. Enforces Sovereign Navigation.
//  */
// export default function LoginPhone() {
//   const router = useRouter();
//   const searchParams = useSearchParams();
//   const t = useTranslations();
//   const locale = useLocale();
//   const { toast } = useToast();
//   const [roleFromUrl, setRoleFromUrl] = useState<string | null>(null);
//   const [submitting, setSubmitting] = useState(false);
//   const [redirectingToTerms, setRedirectingToTerms] = useState(false);

//   const {
//     loading,
//     formData,
//     setFormData,
//     handleRegister,
//     handleCheckPhone,
//     returningUser,
//     handleReturningUserLogin,
//   } = useLogin();

//   useEffect(() => {
//     const role = searchParams.get("role");
//     if (role === "carrier" || role === "traveler") {
//       setRoleFromUrl(role);
//       setFormData((prev) => ({ ...prev, role }));
//     } else {
//       router.replace("/");
//     }
//   }, [searchParams, setFormData, router]);

//   if (!roleFromUrl) return null;

//   // const handleNext = async () => {
//   //   setSubmitting(true);
//   //   const result = await handleCheckPhone();
//   //   if (result.success && !result.isReturningUser) {
//   //     const returnPath = searchParams.get('returnTo');
//   //     const nextUrl = `/login-client?role=${formData.role}${returnPath ? `&returnTo=${encodeURIComponent(returnPath)}` : ''}`;
//   //     router.push(nextUrl);
//   //   }
//   //   setSubmitting(false);
//   // };
//   const handleNext = async () => {
//     // ✅ تحقق من الحقول
//     if (!formData.email.trim() || formData.password.length < 8 || !formData.firstName) {
//       toast({
//         variant: 'destructive',
//         title: 'بيانات ناقصة',
//         description: 'يجب إدخال الاسم و الإيميل وكلمة المرور (8 أحرف على الأقل)'
//       });
//       return;
//     }

//     setSubmitting(true);
//     const result = await handleCheckPhone();
//     if (result.success && !result.isReturningUser) {
//       const returnPath = searchParams.get('returnTo');
//       const nextUrl = `/login-client?role=${formData.role}${returnPath ? `&returnTo=${encodeURIComponent(returnPath)}` : ''}`;
//       router.push(nextUrl);
//     }
//     setSubmitting(false);
//   };
//   // const handleRegisterWrapper = async () => {
//   //   // ✅ تحقق من الحقول
//   //   if (!formData.email.trim() || formData.password.length < 8 || !formData.firstName) {
//   //     toast({
//   //       variant: 'destructive',
//   //       title: 'بيانات ناقصة',
//   //       description: 'يجب إدخال الاسم و الإيميل وكلمة المرور (8 أحرف على الأقل)'
//   //     });
//   //     return;
//   //   }
//   //   setSubmitting(true);
//   //   const result = await handleCheckPhone();
//   //   if (result.success && !result.isReturningUser) {
//   //     const returnPath = searchParams.get('returnTo');
//   //     const nextUrl = `/login-client?role=${formData.role}${returnPath ? `&returnTo=${encodeURIComponent(returnPath)}` : ''}`;
//   //     router.push(nextUrl);
//   //   }
//   //   setSubmitting(false);
//   //   await handleRegister();
//   //   localStorage.removeItem("tempFirstName");
//   // };
//   if (returningUser) {
//     return (
//       <div
//         className="flex min-h-screen flex-col items-center justify-center p-4 bg-background"
//         dir={locale === 'ar' ? 'rtl' : 'ltr'}
//       >
//         <div className="w-full max-w-md space-y-8">
//           <div className="text-center">
//             <div className="flex justify-center">
//               <div className="cursor-pointer hover:scale-110 transition-transform duration-300">
//                 <Logo />
//               </div>
//             </div>
//             <h2 className="text-3xl font-bold tracking-tight">{t('common.appName')}</h2>
//             <p className="text-muted-foreground mt-2">{t('auth.login')}</p>
//           </div>

//           <div className="space-y-6 bg-card p-6 rounded-xl border shadow-sm">
//             <div className="space-y-6 text-center animate-in fade-in">
//               <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
//                 <User className="h-8 w-8 text-primary" />
//               </div>
//               <h3 className="text-xl font-bold">
//                 {locale === 'ar' ? `مرحباً بعودتك، ${returningUser.firstName}` : `Welcome back, ${returningUser.firstName}`}
//               </h3>
//               <p className="text-muted-foreground text-sm">
//                 {locale === 'ar'
//                   ? `تم التعرف على حسابك كـ "${returningUser.role === "carrier" ? "ناقل" : "مسافر"}"`
//                   : `You are logged in as "${returningUser.role === "carrier" ? "Carrier" : "Traveler"}"`
//                 }
//               </p>
//               <Button className="w-full" onClick={handleReturningUserLogin} disabled={loading}>
//                 {loading ? <Loader2 className="animate-spin" /> : (locale === 'ar' ? 'دخول إلى حسابي' : 'Login to my account')}
//               </Button>
//             </div>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div
//       className="flex min-h-screen flex-col items-center justify-center p-4 bg-background"
//       dir={locale === 'ar' ? 'rtl' : 'ltr'}
//     >
//       <div className="w-full max-w-md space-y-8">
//         <div className="text-center">
//           <div className="flex justify-center">
//             <div className="cursor-pointer hover:scale-110 transition-transform duration-300">
//               <Logo />
//             </div>
//           </div>
//           <h2 className="text-3xl font-bold tracking-tight">{t('common.appName')}</h2>
//           <p className="text-muted-foreground mt-2">{t('auth.signup')}</p>
//           {/* <Link href={'/login-client'} className="text-muted-foreground mt-2">لدي حساب بالفعل {t('auth.login')}</Link> */}
//         </div>

//         <div className="space-y-6 bg-card p-6 rounded-xl border shadow-sm">
//           <div className="space-y-4">
//             <div className="border rounded-lg p-4 text-center flex flex-col items-center gap-2 bg-primary/10 border-primary">
//               {formData.role === "carrier" ? (
//                 <>
//                   <Ship className="h-8 w-8 text-primary" />
//                   <span className="font-bold">{t('carrier.title')}</span>
//                 </>
//               ) : (
//                 <>
//                   <User className="h-8 w-8 text-primary" />
//                   <span className="font-bold">{t('traveler.title')}</span>
//                 </>
//               )}
//             </div>
//             <div className="space-y-2">
//               <Label>{t('auth.phone')}</Label>
//               <PhoneInput
//                 international
//                 defaultCountry="JO"
//                 value={formData.phone}
//                 labels={locale === "ar" ? ar : en}
//                 onChange={(value) =>
//                   setFormData({
//                     ...formData,
//                     phone: value || ""
//                   })
//                 }
//                 inputComponent={Input}
//                 numberInputProps={{
//                   className: "text-left ltr"
//                 }}
//                 disabled={loading}
//               />

//               <Label>{t('auth.name')}</Label>
//               <Input
//                 type="text"
//                 placeholder="Mohamed"
//                 value={formData.firstName}
//                 onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
//                 className="text-left ltr "
//                 disabled={loading}
//               />
//               <Label>{t('auth.email')}</Label>
//               <Input
//                 type="email"
//                 placeholder="mxxxxxxx@gmail.com"
//                 value={formData.email}
//                 onChange={(e) => setFormData({ ...formData, email: e.target.value })}
//                 className="text-left ltr "
//                 disabled={loading}
//               />
//               <Label>{t('auth.password')}</Label>
//               <Input
//                 type="password"
//                 placeholder="xxxxxxx"
//                 value={formData.password}
//                 onChange={(e) => setFormData({ ...formData, password: e.target.value })}
//                 className="text-left ltr "
//                 disabled={loading}
//               />
//             </div>
//             {/* موافقة الشروط */}
//             <div className="flex items-center gap-2">
//               <Checkbox
//                 id="terms"
//                 checked={formData.agreed}
//                 disabled={loading}
//                 onCheckedChange={(checked) => {
//                   setFormData((prev) => ({
//                     ...prev,
//                     agreed: Boolean(checked),
//                   }));
//                 }}
//               />

//               <span className="text-sm">
//                 {locale === "ar" ? (
//                   <>
//                     أوافق على{" "}
//                     <button
//                       type="button"
//                       disabled={redirectingToTerms}
//                       onClick={() => {
//                         setRedirectingToTerms(true);
//                         router.push("/terms?from=login-client");
//                       }}
//                       className="inline-flex items-center text-primary underline hover:opacity-80"
//                     >
//                       الشروط والأحكام
//                       {redirectingToTerms && (
//                         <Loader2 className="ml-1 h-3 w-3 animate-spin" />
//                       )}
//                     </button>
//                   </>
//                 ) : (
//                   <>
//                     I agree to the{" "}
//                     <button
//                       type="button"
//                       disabled={redirectingToTerms}
//                       onClick={() => {
//                         setRedirectingToTerms(true);
//                         router.push("/terms?from=login-client");
//                       }}
//                       className="inline-flex items-center text-primary underline hover:opacity-80"
//                     >
//                       Terms and Conditions
//                       {redirectingToTerms && (
//                         <Loader2 className="ml-1 h-3 w-3 animate-spin" />
//                       )}
//                     </button>
//                   </>
//                 )}
//               </span>
//             </div>
//             <div className="flex gap-2">
//               <Button className="w-2/3" onClick={handleNext} disabled={
//                 submitting ||
//                 formData.phone.length < 9 ||
//                 !formData.email.trim() ||
//                 formData.password.length < 6
//                 || !formData.firstName ||
//                 !formData.agreed
//               }>
//                 {submitting ? <Loader2 className="animate-spin" /> : t('common.next')}
//               </Button>
//               <Button variant="outline" className="w-1/3" onClick={() => router.push("/")} disabled={loading}>
//                 {t('common.back')}
//               </Button>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }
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
import PhoneInput from "react-phone-number-input";
import ar from "react-phone-number-input/locale/ar";
import en from "react-phone-number-input/locale/en";

import Select from "react-select";

import { useToast } from "@/hooks/use-toast";
import { Checkbox } from "@/components/ui/checkbox";
import { getCountries, getCountryCallingCode } from "react-phone-number-input";

export default function LoginPhone() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useTranslations();
  const locale = useLocale();
  const { toast } = useToast();

  const [roleFromUrl, setRoleFromUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [redirectingToTerms, setRedirectingToTerms] = useState(false);
  // const [selectedCountry, setSelectedCountry] = useState("JO");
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

  // قائمة الدول للبحث
  const countries = getCountries().map((country) => ({
    value: country,
    label: `${locale === "ar" ? ar[country] : en[country]} (+${getCountryCallingCode(country)})`,
    code: getCountryCallingCode(country)
  }))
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
    if (
      !formData.email.trim() ||
      formData.password.length < 8 ||
      !formData.firstName
    ) {
      toast({
        variant: "destructive",
        title: "بيانات ناقصة",
        description: "يجب إدخال الاسم و الإيميل وكلمة المرور (8 أحرف على الأقل)",
      });
      return;
    }

    setSubmitting(true);

    const result = await handleCheckPhone();

    if (result.success && !result.isReturningUser) {
      const returnPath = searchParams.get("returnTo");
      const nextUrl = `/login-client?role=${formData.role}${returnPath ? `&returnTo=${encodeURIComponent(returnPath)}` : ""
        }`;

      router.push(nextUrl);
    }

    setSubmitting(false);
  };

  if (returningUser) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center p-4 bg-background"
        dir={locale === "ar" ? "rtl" : "ltr"}
      >
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <Logo />
            <h2 className="text-3xl font-bold">{t("common.appName")}</h2>
            <p className="text-muted-foreground">{t("auth.login")}</p>
          </div>

          <div className="space-y-6 bg-card p-6 rounded-xl border shadow-sm text-center">
            <User className="mx-auto h-10 w-10 text-primary" />

            <h3 className="text-xl font-bold">
              {locale === "ar"
                ? `مرحباً بعودتك، ${returningUser.firstName}`
                : `Welcome back, ${returningUser.firstName}`}
            </h3>

            <Button
              className="w-full"
              onClick={handleReturningUserLogin}
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="animate-spin" />
              ) : locale === "ar" ? (
                "دخول إلى حسابي"
              ) : (
                "Login"
              )}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center p-4 bg-background"
      dir={locale === "ar" ? "rtl" : "ltr"}
    >
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <Logo />
          <h2 className="text-3xl font-bold">{t("common.appName")}</h2>
          <p className="text-muted-foreground">{t("auth.signup")}</p>
        </div>

        <div className="space-y-6 bg-card p-6 rounded-xl border shadow-sm">
          <div className="space-y-4">

            {/* نوع الحساب */}
            <div className="border rounded-lg p-4 text-center flex flex-col items-center gap-2 bg-primary/10 border-primary">
              {formData.role === "carrier" ? (
                <>
                  <Ship className="h-8 w-8 text-primary" />
                  <span className="font-bold">{t("carrier.title")}</span>
                </>
              ) : (
                <>
                  <User className="h-8 w-8 text-primary" />
                  <span className="font-bold">{t("traveler.title")}</span>
                </>
              )}
            </div>

            {/* اختيار الدولة بالبحث */}
            <div className="space-y-2">
              <Label>{t("auth.phone")}</Label>

              <div className="flex  rounded-md   h-10 focus-within:ring-2 focus-within:ring-primary">
                {/* Phone Input */}
                <Input
                  type="tel"
                  className="border-0 rounded-none  focus-visible:ring-0 text-left ltr"
                  placeholder="998xxxxx"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      phone: e.target.value
                    })
                  }
                  disabled={loading}
                />
                <div className="flex items-center px-2   bg-[#1d1b18]">
                  +{callingCode}
                </div>
                {/* Country Select */}
                <div className="min-w-[140px] border-r  bg-[#1d1b18]">
                  {/* <Select
                    options={countries}
                    isSearchable
                    className="react-select-container "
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
                        minHeight: "42px",
                        background: "transparent"
                      })
                    }}
                  /> */}
                  <Select
                    options={countries}
                    isSearchable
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
                        minHeight: "42px",
                        background: "transparent"
                      }),

                      menu: (base) => ({
                        ...base,
                        backgroundColor: "#000"
                      }),

                      option: (base, state) => ({
                        ...base,
                        backgroundColor: state.isFocused ? "#222" : "#000",
                        color: "#fff",
                        cursor: "pointer"
                      }),

                      singleValue: (base) => ({
                        ...base,
                        color: "white"
                      }),

                      input: (base) => ({
                        ...base,
                        color: "white"
                      })
                    }}
                  />
                </div>

              </div>
            </div>
            {/* رقم الهاتف */}
            {/* <div className="space-y-2">
              <Label>{t("auth.phone")}</Label>
              <Input
                type="tel"
                placeholder="998xxxxx"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
                disabled={loading}
              />
            </div> */}

            {/* الاسم */}
            <Label>{t("auth.name")}</Label>
            <Input
              type="text"
              placeholder="Mohamed"
              value={formData.firstName}
              onChange={(e) =>
                setFormData({ ...formData, firstName: e.target.value })
              }
              disabled={loading}
            />

            {/* الايميل */}
            <Label>{t("auth.email")}</Label>
            <Input
              type="email"
              placeholder="example@gmail.com"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              disabled={loading}
            />

            {/* الباسورد */}
            <Label>{t("auth.password")}</Label>
            <Input
              type="password"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              disabled={loading}
            />

            {/* الشروط */}
            <div className="flex items-center gap-2">
              <Checkbox
                checked={formData.agreed}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({
                    ...prev,
                    agreed: Boolean(checked),
                  }))
                }
              />

              <span className="text-sm">
                {locale === "ar"
                  ? "أوافق على الشروط والأحكام"
                  : "I agree to the Terms and Conditions"}
              </span>
            </div>

            {/* الأزرار */}
            <div className="flex gap-2">
              <Button
                className="w-2/3"
                onClick={handleNext}
                disabled={
                  submitting ||
                  !formData.phone ||
                  !formData.email ||
                  formData.password.length < 6 ||
                  !formData.firstName ||
                  !formData.agreed
                }
              >
                {submitting ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  t("common.next")
                )}
              </Button>

              <Button
                variant="outline"
                className="w-1/3"
                onClick={() => router.push("/")}
              >
                {t("common.back")}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}