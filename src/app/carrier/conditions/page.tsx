"use client";

import { useState, useEffect, useRef } from "react";
import { useUserProfile } from "@/hooks/use-user-profile";
import { useUser, initializeFirebase } from "@/firebase";
import { updateDoc, serverTimestamp } from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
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
import { Loader2, Save, ListChecks, Building2, Clock, Camera, Trash2, ImagePlus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { CITIES } from "@/lib/constants";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { cn } from "@/lib/utils";


export default function CarrierConditionsPage() {
  const { user } = useUser();
  const { profile, isLoading, userProfileRef } = useUserProfile(user?.uid);
  const { toast } = useToast();
  const router = useRouter();

  // Initialize storage
  const { storage } = initializeFirebase();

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

  const [imagePreviews, setImagePreviews] = useState<(string | null)[]>(Array(4).fill(null));
  const [selectedFiles, setSelectedFiles] = useState<(File | null)[]>(Array(4).fill(null));
  const [isSaving, setIsSaving] = useState(false);
  const [capacityError, setCapacityError] = useState<string | null>(null);

  const fileInputRefs = [
      useRef<HTMLInputElement>(null),
      useRef<HTMLInputElement>(null),
      useRef<HTMLInputElement>(null),
      useRef<HTMLInputElement>(null),
  ];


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
       // Populate existing images
      const existingImages = profile.vehicleImageUrls || [];
      const newPreviews = [...Array(4).fill(null)];
      for (let i = 0; i < Math.min(existingImages.length, 4); i++) {
        newPreviews[i] = existingImages[i];
      }
      setImagePreviews(newPreviews);
    }
  }, [profile]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const newSelectedFiles = [...selectedFiles];
    newSelectedFiles[index] = file;
    setSelectedFiles(newSelectedFiles);

    const reader = new FileReader();
    reader.onloadend = () => {
      const newImagePreviews = [...imagePreviews];
      newImagePreviews[index] = reader.result as string;
      setImagePreviews(newImagePreviews);
    };
    reader.readAsDataURL(file);
  };
  
  const handleRemoveImage = (index: number) => {
    const newSelectedFiles = [...selectedFiles];
    newSelectedFiles[index] = null;
    setSelectedFiles(newSelectedFiles);

    const newImagePreviews = [...imagePreviews];
    newImagePreviews[index] = null;
    setImagePreviews(newImagePreviews);
  };


  const handleSave = async () => {
    if (!userProfileRef || !user) {
      toast({ title: "خطأ", description: "الجلسة غير صالحة.", variant: "destructive" });
      return;
    }
    setIsSaving(true);
    try {
      const capacity = Number(formData.vehicleCapacity);
      const isBus = capacity > 7;

      const uploadPromises = selectedFiles.map((file, index) => {
        if (file) {
          const imageRef = ref(storage, `vehicle-images/${user.uid}/${Date.now()}-${file.name}`);
          return uploadBytes(imageRef, file).then(snapshot => getDownloadURL(snapshot.ref));
        }
        return Promise.resolve(imagePreviews[index]); // Keep existing URL if no new file
      });
      
      const newImageUrls = (await Promise.all(uploadPromises)).filter(url => url !== null) as string[];

      const payload = {
        paymentInformation: formData.paymentInformation,
        bagsPerSeat: Number(formData.bagsPerSeat),
        numberOfStops: Number(formData.numberOfStops),
        vehicleType: formData.vehicleType,
        vehicleYear: formData.vehicleYear,
        plateNumber: formData.plateNumber,
        vehicleCapacity: capacity,
        vehicleCategory: isBus ? "bus" : "small",
        jurisdiction: {
          origin: formData.jurisdictionOrigin,
          destination: formData.jurisdictionDest,
        },
        officeName: formData.officeName,
        officePhone: formData.officePhone,
        sidePanelNumber: formData.sidePanelNumber,
        usualDurationHours: Number(formData.usualDurationHours),
        vehicleImageUrls: newImageUrls,
        updatedAt: serverTimestamp(),
        isPartial: false,
      };
      await updateDoc(userProfileRef, payload);
      toast({ title: "تم الحفظ", description: "تم تحديث إعداداتك المهنية والتشغيلية بنجاح." });
      router.push("/carrier");
    } catch (err) {
      console.error(err);
      toast({ title: "خطأ في الحفظ", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return ( <div className="flex justify-center p-10"> <Loader2 className="animate-spin" /> </div> );
  }

  return (
    <div className="container max-w-3xl mx-auto p-4 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ListChecks className="h-6 w-6 text-primary" />
            الإعدادات المهنية والتشغيلية
          </CardTitle>
          <CardDescription>
            هذا هو مركز التحكم الموحد لبيانات مركبتك، مسارك الدولي، وشروطك التشغيلية.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          
          <Card className="bg-muted/30 p-4 space-y-4">
            <h4 className="font-semibold text-sm">فرع المركبة</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>نوع المركبة <span className="text-red-500">*</span></Label>
                <Input placeholder="مثال: Hyundai H1" value={formData.vehicleType} onChange={(e) => setFormData({ ...formData, vehicleType: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>سنة الصنع <span className="text-red-500">*</span></Label>
                <Input type="number" placeholder="2020" value={formData.vehicleYear} onChange={(e) => setFormData({ ...formData, vehicleYear: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>رقم اللوحة <span className="text-red-500">*</span></Label>
                <Input placeholder="50-XXXXX" value={formData.plateNumber} onChange={(e) => setFormData({ ...formData, plateNumber: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>سعة الركاب <span className="text-red-500">*</span></Label>
                {capacityError && <p className="text-sm text-red-600 font-medium">{capacityError}</p>}
                <Input type="number" placeholder="عدد المقاعد" min={1} value={formData.vehicleCapacity} onChange={(e) => {
                    const value = Number(e.target.value);
                    if (!value) { setCapacityError("يرجى إدخال عدد المقاعد"); setFormData({ ...formData, vehicleCapacity: e.target.value }); return; }
                    if (value <= 8 || (value > 8 && value <= 54)) { setCapacityError(null); setFormData({ ...formData, vehicleCapacity: e.target.value }); return; }
                    setCapacityError("السيارة الصغيرة بحد أقصى 8 مقاعد، والحافلة بحد أقصى 54 مقعد.");
                  }}
                />
              </div>
            </div>
             <div className="space-y-2 pt-4">
                <Label className="flex items-center gap-2"><Camera className="h-4 w-4"/>صور المركبة (حتى 4 صور)</Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {imagePreviews.map((preview, index) => (
                        <div key={index} className="aspect-square relative group">
                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                ref={fileInputRefs[index]}
                                onChange={(e) => handleImageChange(e, index)}
                            />
                            <Card
                                className={cn("w-full h-full flex items-center justify-center bg-background/50 border-2 border-dashed hover:border-primary cursor-pointer", preview && 'p-0 border-solid')}
                                onClick={() => fileInputRefs[index].current?.click()}
                            >
                                {preview ? (
                                    <Image src={preview} alt={`Preview ${index}`} fill className="object-cover rounded-md" />
                                ) : (
                                    <ImagePlus className="h-8 w-8 text-muted-foreground"/>
                                )}
                            </Card>
                             {preview && (
                                <Button 
                                    size="icon" 
                                    variant="destructive" 
                                    className="absolute -top-2 -right-2 h-7 w-7 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleRemoveImage(index);
                                    }}
                                >
                                    <Trash2 className="h-4 w-4"/>
                                </Button>
                            )}
                        </div>
                    ))}
                </div>
            </div>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"> <Building2 className="h-5 w-5 text-blue-600" /> اللوحة التشغيلية والمكتب </CardTitle>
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
            <h4 className="font-semibold text-sm"> فرع المسار (النطاق الدولي) </h4>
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
            <h4 className="font-semibold text-sm">الشروط التشغيلية الدائمة</h4>
            <div className="space-y-2">
              <Label>بيانات استلام الدفع (محفظة / بنك)</Label>
              <Textarea placeholder="مثال: زين كاش 079XXXXXXX..." value={formData.paymentInformation} onChange={(e) => setFormData({ ...formData, paymentInformation: e.target.value })} rows={3} />
            </div>
            
            <div className="space-y-2">
                <Label className="flex items-center gap-2"> <Clock className="h-4 w-4 text-primary" /> متوسط مدة الرحلة المعتادة (بالساعات) </Label>
                <Input type="number" placeholder="مثال: 10 ساعات" value={formData.usualDurationHours} onChange={(e) => setFormData({ ...formData, usualDurationHours: e.target.value })} min={1} max={48} />
                <p className="text-[10px] text-muted-foreground"> سيتم استخدام هذا الرقم لتعبئة مدة الرحلة تلقائياً. </p>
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
            حفظ الإعدادات المهنية والتشغيلية
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

    