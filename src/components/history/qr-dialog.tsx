'use client';

import QRCode from "react-qr-code";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, Calendar, Clock, Bus, User, MapPin } from "lucide-react";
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
    passengersDetails?: any[];
  };
}

/**
 * @file src/components/history/qr-dialog.tsx
 * @description SOVEREIGN BOARDING PASS [CMD-317]
 * A pixel-perfect digital ticket optimized for PWA high-contrast scanning.
 * Moved to Red Zone - 2026-02-17
 */
export function QRDialog({ isOpen, onOpenChange, data }: QRDialogProps) {
  // Protocol 88: Minimal secure payload for verification
  const qrPayload = JSON.stringify({
    bid: data.bookingId,
    tid: data.tripId,
    pax: data.passengerName,
    qty: data.seats
  });

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md mx-auto rounded-[2rem] border-none p-0 overflow-hidden bg-transparent shadow-none focus:outline-none">
        <div className="flex flex-col bg-background border-2 border-primary/20 rounded-[2rem] overflow-hidden relative shadow-2xl">
          
          {/* Header Section: Visual Authority */}
          <div className="p-6 bg-primary/5 border-b-2 border-dashed border-primary/20 relative">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                <span className="text-[10px] font-black text-primary uppercase tracking-widest">Safar Gate Official</span>
              </div>
              <Badge variant="outline" className="border-primary/30 text-primary text-[10px] font-bold">
                تذكرة عبور معتمدة
              </Badge>
            </div>
            
            <div className="flex justify-between items-center">
              <div className="text-right">
                <p className="text-[9px] text-muted-foreground uppercase mb-1">من</p>
                <h3 className="text-xl font-black text-foreground">{getCityName(data.origin)}</h3>
              </div>
              <div className="flex-1 flex flex-col items-center px-4 relative">
                <div className="w-full h-px bg-primary/30 border-t border-dashed relative">
                   <Bus className="absolute -top-2 left-1/2 -translate-x-1/2 h-4 w-4 bg-background px-1 text-primary" />
                </div>
              </div>
              <div className="text-left">
                <p className="text-[9px] text-muted-foreground uppercase mb-1">إلى</p>
                <h3 className="text-xl font-black text-primary">{getCityName(data.destination)}</h3>
              </div>
            </div>

            {/* Ticket Notches */}
            <div className="absolute -bottom-3 -right-3 w-6 h-6 bg-black rounded-full z-20" />
            <div className="absolute -bottom-3 -left-3 w-6 h-6 bg-black rounded-full z-20" />
          </div>

          {/* QR Core Section: The Digital Seal */}
          <div className="p-8 flex flex-col items-center bg-card/20">
             <div className="p-4 bg-white rounded-3xl shadow-xl ring-4 ring-secondary/50 relative">
                <QRCode 
                    value={qrPayload} 
                    size={160} 
                    level="H" 
                    fgColor="#1F0A10"
                    bgColor="#FFFFFF"
                />
                <div className="absolute -top-2 -right-2 bg-primary text-secondary p-1 rounded-full shadow-lg">
                    <ShieldCheck className="h-4 w-4" />
                </div>
             </div>
             
             <div className="mt-8 w-full space-y-4">
                <div className="flex justify-between items-center bg-secondary/40 p-3 rounded-xl border border-primary/5">
                    <div className="flex items-center gap-3">
                        <div className="bg-primary/10 p-1.5 rounded-full">
                            <User className="h-4 w-4 text-primary" />
                        </div>
                        <span className="text-sm font-bold text-foreground">{data.passengerName}</span>
                    </div>
                    <Badge className="font-black bg-primary text-secondary">{data.seats} مقاعد</Badge>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="bg-muted/20 p-2.5 rounded-xl border border-primary/5">
                        <p className="text-[9px] text-muted-foreground mb-1 flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-primary" /> تاريخ الرحلة
                        </p>
                        <p className="text-xs font-bold">{formatDate(data.departureDate, "dd MMM yyyy")}</p>
                    </div>
                    <div className="bg-muted/20 p-2.5 rounded-xl border border-primary/5">
                        <p className="text-[9px] text-muted-foreground mb-1 flex items-center gap-1">
                            <Clock className="h-3 w-3 text-primary" /> وقت الحضور
                        </p>
                        <p className="text-xs font-bold">{formatDate(data.departureDate, "hh:mm a")}</p>
                    </div>
                </div>
             </div>
          </div>

          {/* Footer Section: Manifest Details */}
          <div className="p-6 bg-secondary/30 border-t-2 border-dashed border-primary/20 relative">
             <div className="absolute -top-3 -right-3 w-6 h-6 bg-black rounded-full z-20" />
             <div className="absolute -top-3 -left-3 w-6 h-6 bg-black rounded-full z-20" />

             <div className="space-y-4">
                <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <div>
                        <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">نقطة التجمع المعتمدة</p>
                        <p className="text-xs font-medium leading-relaxed">{data.pickup}</p>
                    </div>
                </div>
                
                {data.passengersDetails && data.passengersDetails.length > 1 && (
                    <div className="border-t border-primary/10 pt-3">
                        <p className="text-[9px] font-bold text-muted-foreground uppercase mb-2">المرافقون</p>
                        <div className="flex flex-wrap gap-2">
                            {data.passengersDetails.slice(1).map((p, i) => (
                                <Badge key={i} variant="outline" className="text-[9px] py-0 h-5 font-normal border-primary/20">
                                    {p.name}
                                </Badge>
                            ))}
                        </div>
                    </div>
                )}

                <div className="flex justify-between items-center pt-4 border-t border-primary/5 text-[8px] font-mono text-muted-foreground uppercase tracking-[0.2em]">
                    <div className="flex flex-col gap-0.5">
                        <span>الناقل: {data.carrierName}</span>
                        <span>BID: {data.bookingId.slice(-10).toUpperCase()}</span>
                    </div>
                    <div className="text-left font-black text-primary/60">
                        OFFICIAL TICKET
                    </div>
                </div>
             </div>
          </div>
          
          <div className="p-3 bg-primary text-secondary text-center text-[9px] font-black uppercase tracking-[0.3em]">
              أبرز الكود للكابتن عند الصعود
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
