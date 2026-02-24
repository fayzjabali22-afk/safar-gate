"use client";

import { useState, useEffect } from "react";
import { useUserProfile } from "@/hooks/use-user-profile";
import { useUser, initializeFirebase } from "@/firebase";
import { setDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Loader2, Save, ListChecks, Building2, Clock, ImagePlus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { CITIES } from "@/lib/constants";
import { useRouter } from "next/navigation";
import { useTranslations } from 'next-intl';

/**
 * @file src/app/carrier/conditions/page.tsx
 * @description CARRIER CONDITIONS CONSOLE [STERILIZED SC-428]
 * Updated to reference the legal Sovereign User Agreement.
 */
export default function CarrierConditionsPage() {
  const t = useTranslations('carrierConditions');
  const { user } = useUser();
  const { profile, loading, userProfileRef } = useUserProfile(user?.uid);
  const { toast } = useToast();
  const router = useRouter();

  const [formData, setFormData] = useState({
    paymentInformation: "",
    bagsPerSeat: "1",
    numberOfStops: "0",
    vehicleType: "",
    vehicleYear: "",
    plateNumber: "",
    vehicleCapacity: "",
    jurisdictionOrigin: "",
    jurisdictionDest: "",
    officeName: "",
    officePhone: "",
    sidePanelNumber: "",
    usualDurationHours: "",
  });

  const [isSaving, setIsSaving] = useState(false);
  const [capacityError, setCapacityError] = useState<string | null>(null);
  const [carImage, setCarImage] = useState<File | null>(null);
  const [plateImage, setPlateImage] = useState<File | null>(null);
  const [uploadingImages, setUploadingImages] = useState(false);

  useEffect(() => {
    if (profile) {
      setFormData({
        paymentInformation: profile.paymentInformation || "",
        bagsPerSeat: profile.bagsPerSeat?.toString() || "1",
        numberOfStops: profile.numberOfStops?.toString() || "0",
        vehicleType: profile.vehicleType || "",
        vehicleYear: profile.vehicleYear || "",
        plateNumber: profile.plateNumber || "",
        vehicleCapacity: profile.vehicleCapacity?.toString() || "",
        jurisdictionOrigin: profile.jurisdiction?.origin || "",
        jurisdictionDest: profile.jurisdiction?.destination || "",
        officeName: profile.officeName || "",
        officePhone: profile.officePhone || "",
        sidePanelNumber: profile.sidePanelNumber || "",
        usualDurationHours: profile.usualDurationHours?.toString() || "", 
      });
    }
  }, [profile]);

  const handleSave = async () => {
    if (!userProfileRef || !user) {
      toast({ title: t('errors.invalidSession') || "خطأ", description: t('errors.invalidSessionDesc') || "الجلسة غير صالحة.", variant: "destructive" });
      return;
    }
    setIsSaving(true);
    
    let newCarImageUrl = "";
    let newPlateImageUrl = "";
    const { storage } = initializeFirebase();

    try {
        if (carImage || plateImage) {
            setUploadingImages(true);
            if (carImage) {
                const carRef = ref(storage, `carriers/${user.uid}/vehicle_car_${Date.now()}`);
                await uploadBytes(carRef, carImage);
                newCarImageUrl = await getDownloadURL(carRef);
            }
            if (plateImage) {
                const plateRef = ref(storage, `carriers/${user.uid}/vehicle_plate_${Date.now()}`);
                await uploadBytes(plateRef, plateImage);
                newPlateImageUrl = await getDownloadURL(plateRef);
            }
            setUploadingImages(false);
        }

      const capacity = Number(formData.vehicleCapacity);
      const isBus = capacity > 7;
      const existingImages = profile?.vehicleImageUrls || [];
      const updatedImages = [...existingImages.filter((url: string) => !url.includes('vehicle_car_') && !url.includes('vehicle_plate_'))]; 
      if (newCarImageUrl) updatedImages.push(newCarImageUrl);
      if (newPlateImageUrl) updatedImages.push(newPlateImageUrl);

      const payload = {
        paymentInformation: formData.paymentInformation,
        bagsPerSeat: Number(formData.bagsPerSeat),
        numberOfStops: Number(formData.numberOfStops),
        vehicleType: formData.vehicleType,
        vehicleYear: formData.vehicleYear,
        plateNumber: formData.plateNumber,
        vehicleCapacity: capacity,
        vehicleCategory: isBus ? "bus" : "small",
        vehicleImageUrls: updatedImages.filter(Boolean), 
        jurisdiction: {
          origin: formData.jurisdictionOrigin,
          destination: formData.jurisdictionDest,
        },
        officeName: formData.officeName,
        officePhone: formData.officePhone,
        sidePanelNumber: formData.sidePanelNumber,
        usualDurationHours: Number(formData.usualDurationHours),
        updatedAt: serverTimestamp(),
        isPartial: false,
      };

      await setDoc(userProfileRef, payload, { merge: true });
      toast({ title: t('saveButton') || "تم الحفظ", description: t('saveSuccessDesc') || "تم تحديث الإعدادات بنجاح." });
      router.push("/carrier");
    } catch (err) {
      console.error(err);
      toast({ title: t('errors.saveFailed') || "خطأ في الحفظ", variant: "destructive" });
    } finally {
      setIsSaving(false);
      setUploadingImages(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center p-10"><Loader2 className="animate-spin" /></div>;
  }

  return (
    <div className="container max-w-3xl mx-auto p-4 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ListChecks className="h-6 w-6 text-primary" />
            {t('title') || "الإعدادات المهنية والتشغيلية"}
          </CardTitle>
          <CardDescription>
            {t('description') || "هذا هو مركز التحكم الموحد لبيانات مركبتك، مسارك الدولي، وشروطك التشغيلية."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="p-3 bg-primary/5 border border-primary/20 rounded-xl mb-4">
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              ⚠️ بموجب <span className="font-bold text-primary">دستور مستخدمي سفريات (المادة 4)</span>، أنت ملزم بتقديم بيانات صادقة ومطابقة للواقع لمركبتك ومكتبك التشغيلي.
            </p>
          </div>

          <Card className="bg-muted/30 p-4 space-y-4">
            <h4 className="font-semibold text-sm">{t('vehicleSection') || "فرع المركبة"}</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('vehicleType') || "نوع المركبة"} <span className="text-red-500">*</span></Label>
                <Input placeholder="مثال: Hyundai H1" value={formData.vehicleType} onChange={(e) => setFormData({ ...formData, vehicleType: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t('vehicleYear') || "سنة الصنع"} <span className="text-red-500">*</span></Label>
                <Input type="number" placeholder="2020" value={formData.vehicleYear} onChange={(e) => setFormData({ ...formData, vehicleYear: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t('plateNumber') || "رقم اللوحة"} <span className="text-red-500">*</span></Label>
                <Input placeholder="50-XXXXX" value={formData.plateNumber} onChange={(e) => setFormData({ ...formData, plateNumber: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t('vehicleCapacity') || "سعة الركاب"} <span className="text-red-500">*</span></Label>
                {capacityError && <p className="text-sm text-red-600 font-medium">{capacityError}</p>}
                <Input type="number" placeholder="عدد المقاعد" min={1} value={formData.vehicleCapacity} onChange={(e) => {
                    const value = Number(e.target.value);
                    if (!value) { setCapacityError("يرجى إدخل عدد المقاعد"); setFormData({ ...formData, vehicleCapacity: e.target.value }); return; }
                    if (value <= 8 || (value > 8 && value <= 54)) { setCapacityError(null); setFormData({ ...formData, vehicleCapacity: e.target.value }); return; }
                    setCapacityError("السيارة الصغيرة بحد أقصى 8 مقاعد، والحافلة بحد أقصى 54 مقعد.");
                  }}
                />
              </div>
            </div>
          </Card>
          
          <Card className="bg-muted/30 p-4 space-y-4">
            <h4 className="font-semibold text-sm flex items-center gap-2">
              <ImagePlus className="h-4 w-4" />
              {t('imagesSection') || "صور المركبة"}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('carImage') || "صورة السيارة"} <span className="text-red-500">*</span></Label>
                <div className="relative">
                  <label className="cursor-pointer">
                    <div className="border-2 border-dashed rounded-xl h-40 flex items-center justify-center overflow-hidden bg-background hover:bg-muted/50 transition">
                      {carImage ? (
                        <img src={URL.createObjectURL(carImage)} alt="Car Preview" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-sm text-muted-foreground flex flex-col items-center">
                            <ImagePlus className="h-8 w-8 mb-2 opacity-50"/>
                            اضغط لاختيار صورة
                        </span>
                      )}
                    </div>
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => setCarImage(e.target.files?.[0] || null)} />
                  </label>
                </div>
              </div>
              <div className="space-y-2">
                <Label>{t('plateImage') || "صورة لوحة السيارة"} <span className="text-red-500">*</span></Label>
                <div className="relative">
                  <label className="cursor-pointer">
                    <div className="border-2 border-dashed rounded-xl h-40 flex items-center justify-center overflow-hidden bg-background hover:bg-muted/50 transition">
                      {plateImage ? (
                        <img src={URL.createObjectURL(plateImage)} alt="Plate Preview" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-sm text-muted-foreground flex flex-col items-center">
                             <ListChecks className="h-8 w-8 mb-2 opacity-50"/>
                             اضغط لاختيار صورة
                        </span>
                      )}
                    </div>
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => setPlateImage(e.target.files?.[0] || null)} />
                  </label>
                </div>
              </div>
            </div>
            {uploadingImages && <p className="text-xs text-blue-500 animate-pulse">جاري رفع الصور...</p>}
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"> <Building2 className="h-5 w-5 text-blue-600" /> {t('officeSection') || "اللوحة التشغيلية والمكتب"} </CardTitle>
              <CardDescription> بيانات المكتب التابع له ورقم اللوحة الجانبية للمركبة. </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>اسم المكتب / الشركة</Label>
                  <Input placeholder="مثال: مكتب النور للنقل" value={formData.officeName} onChange={(e) => setFormData({ ...formData, officeName: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>رقم هاتف المكتب</Label>
                  <Input placeholder="07xxxxxxxx" type="tel" value={formData.officePhone} onChange={(e) => setFormData({ ...formData, officePhone: e.target.value })} />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>رقم اللوحة الجانبية (Side Panel)</Label>
                  <Input placeholder="أدخل رقم اللوحة الجانبية المعتمد" value={formData.sidePanelNumber} onChange={(e) => setFormData({ ...formData, sidePanelNumber: e.target.value })} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-muted/30 p-4 space-y-4">
            <h4 className="font-semibold text-sm"> {t('routeSection') || "فرع المسار (النطاق الدولي)"} </h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label> دولة الانطلاق (من) <span className="text-red-500">*</span> </Label>
                <Select value={formData.jurisdictionOrigin} onValueChange={(val) => setFormData({ ...formData, jurisdictionOrigin: val })}>
                  <SelectTrigger> <SelectValue placeholder="اختر..." /> </SelectTrigger>
                  <SelectContent> {Object.entries(CITIES).map(([key, { name }]) => ( <SelectItem key={key} value={key}> {name} </SelectItem> ))} </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label> دولة الاختصاص (إلى) <span className="text-red-500">*</span> </Label>
                <Select value={formData.jurisdictionDest} onValueChange={(val) => setFormData({ ...formData, jurisdictionDest: val })}>
                  <SelectTrigger> <SelectValue placeholder="اختر..." /> </SelectTrigger>
                  <SelectContent> {Object.entries(CITIES).filter(([key]) => key !== formData.jurisdictionOrigin).map(([key, { name }]) => ( <SelectItem key={key} value={key}> {name} </SelectItem> ))} </SelectContent>
                </Select>
              </div>
            </div>
          </Card>

          <Card className="bg-muted/30 p-4 space-y-4">
            <h4 className="font-semibold text-sm">{t('termsSection') || "الشروط التشغيلية الدائمة"}</h4>
            <div className="space-y-2">
              <Label>بيانات استلام الدفع (محفظة / بنك)</Label>
              <Textarea placeholder="مثال: زين كاش 079XXXXXXX..." value={formData.paymentInformation} onChange={(e) => setFormData({ ...formData, paymentInformation: e.target.value })} rows={3} />
            </div>
            <div className="space-y-2">
                <Label className="flex items-center gap-2"> <Clock className="h-4 w-4 text-primary" /> متوسط مدة الرحلة المعتادة (بالساعات) </Label>
                <Input type="number" placeholder="مثال: 10 ساعات" value={formData.usualDurationHours} onChange={(e) => setFormData({ ...formData, usualDurationHours: e.target.value })} min={1} max={48} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>عدد الحقائب المسموح (لكل راكب)</Label>
                <Select value={formData.bagsPerSeat} onValueChange={(val) => setFormData({ ...formData, bagsPerSeat: val })}>
                  <SelectTrigger> <SelectValue placeholder="اختر العدد" /> </SelectTrigger>
                  <SelectContent> <SelectItem value="0">بدون حقائب</SelectItem> <SelectItem value="1">حقيبة واحدة</SelectItem> <SelectItem value="2">حقيبتان</SelectItem> <SelectItem value="3">3 حقائب</SelectItem> </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>عدد التوقفات (الاستراحة)</Label>
                <Select value={formData.numberOfStops} onValueChange={(val) => setFormData({ ...formData, numberOfStops: val })}>
                  <SelectTrigger> <SelectValue placeholder="اختر العدد" /> </SelectTrigger>
                  <SelectContent> <SelectItem value="0">مباشر (بدون توقف)</SelectItem> <SelectItem value="1">توقف واحد</SelectItem> <SelectItem value="2">توقفان</SelectItem> <SelectItem value="3">3 توقفات</SelectItem> </SelectContent>
                </Select>
              </div>
            </div>
          </Card>

          <Button className="w-full mt-6" onClick={handleSave} disabled={isSaving}>
            {isSaving ? ( <Loader2 className="animate-spin ml-2" /> ) : ( <Save className="ml-2 h-4 w-4" /> )}
            {t('saveButton') || "حفظ الإعدادات المهنية والتشغيلية"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
