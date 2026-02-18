'use client';

import QRCode from "react-qr-code";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { MapPin, Ticket, ShieldCheck, Fingerprint, Calendar, Clock, Bus, User } from "lucide-react";
import { getCityName } from "@/lib/constants";
import { formatDate } from "@/lib/formatters";

interface QRDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  data: {
    tripId: string;
    bookingId: string;
    passengerName: string;
    seats: number;
    pickup: string;
    origin: string;
    destination: string;
    departureDate: any;
    carrierName: string;
    vehicleType: string;
  };
}

export function QRDialog({ isOpen, onOpenChange, data }: QRDialogProps) {
  // Protocol 88: Encrypted-like minimal payload for carrier manifest sync
  const qrPayload = JSON.stringify({
    bid: data.bookingId,
    tid: data.tripId,
    pax: data.passengerName,
    qty: data.seats
  });

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md mx-auto rounded-[2rem] border-none p-0 overflow-hidden bg-transparent shadow-none focus:outline-none">
        {/* Main Ticket Body */}
        <div className="flex flex-col bg-background border-2 border-primary/20 rounded-[2rem] overflow-hidden relative shadow-2xl">
          
          {/* Header Part */}
          <div className="p-6 bg-primary/10 border-b-2 border-dashed border-primary/20 relative">
            <div className="flex justify-between items-center mb-4">
              <Badge variant="outline" className="bg-background/50 border-primary/30 text-primary font-bold">
                تذكرة عبور رسمية
              </Badge>
              <LogoIcon />
            </div>
            
            <div className="flex justify-between items-end">
              <div className="space-y-1">
                <p className="text-[10px] text-muted-foreground uppercase tracking-tighter">من مدينة</p>
                <h3 className="text-xl font-black text-foreground">{getCityName(data.origin)}</h3>
              </div>
              <div className="flex flex-col items-center px-4 opacity-40">
                <div className="w-12 h-[2px] bg-primary/50 relative">
                   <Bus className="absolute -top-2 left-1/2 -translate-x-1/2 h-4 w-4 bg-background px-0.5" />
                </div>
              </div>
              <div className="space-y-1 text-left">
                <p className="text-[10px] text-muted-foreground uppercase tracking-tighter">إلى مدينة</p>
                <h3 className="text-xl font-black text-primary">{getCityName(data.destination)}</h3>
              </div>
            </div>

            {/* Aesthetic Side Notches */}
            <div className="absolute -bottom-3 -right-3 w-6 h-6 bg-black rounded-full z-20" />
            <div className="absolute -bottom-3 -left-3 w-6 h-6 bg-black rounded-full z-20" />
          </div>

          {/* Middle Body: The QR Seal */}
          <div className="p-8 flex flex-col items-center bg-card/30 relative">
             <div className="p-4 bg-white rounded-3xl shadow-inner border-4 border-secondary relative group">
                <QRCode 
                    value={qrPayload} 
                    size={160} 
                    level="H" 
                    fgColor="#1F0A10"
                    bgColor="#FFFFFF"
                />
                <div className="absolute -top-2 -right-2 bg-primary text-secondary p-1 rounded-full shadow-lg ring-4 ring-background">
                    <ShieldCheck className="h-4 w-4" />
                </div>
             </div>
             
             <div className="mt-6 w-full space-y-4">
                <div className="flex justify-between items-center bg-secondary/20 p-3 rounded-xl border border-primary/5">
                    <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-primary" />
                        <span className="text-sm font-bold">{data.passengerName}</span>
                    </div>
                    <Badge className="font-black">{data.seats} مقاعد</Badge>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="bg-muted/30 p-2 rounded-lg border border-primary/5">
                        <p className="text-[9px] text-muted-foreground mb-1 flex items-center gap-1">
                            <Calendar className="h-3 w-3" /> تاريخ الرحلة
                        </p>
                        <p className="text-xs font-bold">{formatDate(data.departureDate, "dd MMM yyyy")}</p>
                    </div>
                    <div className="bg-muted/30 p-2 rounded-lg border border-primary/5">
                        <p className="text-[9px] text-muted-foreground mb-1 flex items-center gap-1">
                            <Clock className="h-3 w-3" /> وقت الحضور
                        </p>
                        <p className="text-xs font-bold">{formatDate(data.departureDate, "hh:mm a")}</p>
                    </div>
                </div>
             </div>
          </div>

          {/* Footer Part: Manifest Data */}
          <div className="p-5 bg-secondary/40 border-t-2 border-dashed border-primary/20 relative">
             {/* Aesthetic Side Notches */}
             <div className="absolute -top-3 -right-3 w-6 h-6 bg-black rounded-full z-20" />
             <div className="absolute -top-3 -left-3 w-6 h-6 bg-black rounded-full z-20" />

             <div className="space-y-3">
                <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <div>
                        <p className="text-[9px] font-bold text-muted-foreground uppercase">نقطة التجمع المعتمدة</p>
                        <p className="text-xs font-medium leading-snug">{data.pickup}</p>
                    </div>
                </div>
                
                <div className="flex justify-between items-center pt-2 border-t border-primary/5 text-[8px] font-mono text-muted-foreground/60 tracking-widest uppercase">
                    <div className="flex flex-col">
                        <span>الناقل: {data.carrierName}</span>
                        <span>المركبة: {data.vehicleType}</span>
                    </div>
                    <div className="text-left">
                        <span>ID: {data.bookingId.slice(-8).toUpperCase()}</span>
                    </div>
                </div>
             </div>
          </div>
          
          <div className="p-3 bg-primary text-secondary text-center text-[10px] font-black uppercase tracking-[0.2em]">
              أبرز الكود للكابتن عند الصعود
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function LogoIcon() {
    return (
        <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            <span className="text-[10px] font-black text-primary uppercase tracking-tighter">Safar Gate</span>
        </div>
    );
}
