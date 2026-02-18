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
import { MapPin, User, Hash, Ticket, ShieldCheck, Fingerprint } from "lucide-react";

interface QRDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  data: {
    tripId: string;
    bookingId: string;
    passengerName: string;
    seats: number;
    pickup: string;
  };
}

export function QRDialog({ isOpen, onOpenChange, data }: QRDialogProps) {
  // Protocol 88: Optimized minimal payload for secure visual handshake
  const qrPayload = JSON.stringify({
    bid: data.bookingId,
    tid: data.tripId,
    pax: data.passengerName
  });

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md mx-auto rounded-3xl border-2 border-primary/20 p-0 overflow-hidden bg-background shadow-2xl">
        <DialogHeader className="p-6 bg-primary/5 border-b border-primary/10">
          <DialogTitle className="text-2xl font-black text-center text-primary flex items-center justify-center gap-2">
            <Ticket className="h-7 w-7" />
            ختم العبور الرقمي
          </DialogTitle>
          <DialogDescription className="text-center text-muted-foreground text-xs uppercase tracking-widest font-mono">
            Secure Passage Pass • Safar Gate
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex flex-col items-center justify-center p-8 space-y-8">
          {/* The Digital Seal (QR) */}
          <div className="p-6 bg-white rounded-[2rem] shadow-xl border-8 border-secondary relative group transition-transform duration-500 hover:scale-[1.03]">
            <QRCode 
                value={qrPayload} 
                size={180} 
                level="H" 
                fgColor="#1F0A10"
                bgColor="#FFFFFF"
            />
            <div className="absolute -top-3 -right-3 bg-primary text-secondary p-1.5 rounded-full shadow-lg">
                <ShieldCheck className="h-5 w-5" />
            </div>
          </div>

          {/* Passenger & Trip Metadata Manifest */}
          <div className="w-full space-y-5 bg-secondary/20 p-6 rounded-2xl border border-primary/5 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-2 opacity-5">
                <Fingerprint className="h-16 w-16 text-primary" />
            </div>

            <div className="flex flex-col items-center gap-1 relative z-10">
                <span className="text-[10px] uppercase font-bold text-primary tracking-[0.2em] mb-1">المسافر الرئيسي</span>
                <span className="text-2xl font-black text-foreground drop-shadow-sm">{data.passengerName}</span>
            </div>

            <div className="grid grid-cols-2 gap-6 border-t border-primary/10 pt-5 relative z-10">
                <div className="flex flex-col items-center gap-1.5">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">المقاعد</span>
                    <Badge variant="secondary" className="text-lg px-5 py-1 font-black bg-primary/10 text-primary border-none">
                        {data.seats}
                    </Badge>
                </div>
                <div className="flex flex-col items-center gap-1.5">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">رقم الحجز</span>
                    <span className="font-mono text-sm font-black text-foreground bg-muted px-2 py-1 rounded border border-primary/5">
                        {data.bookingId.slice(-6).toUpperCase()}
                    </span>
                </div>
            </div>

             <div className="pt-4 border-t border-primary/10 mt-2 relative z-10">
                <div className="flex items-center justify-center gap-1.5 text-muted-foreground mb-1.5">
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">نقطة التجمع</span>
                </div>
                <p className="text-sm font-bold text-center leading-snug">{data.pickup}</p>
            </div>

            {/* Sovereign Audit Metadata */}
            <div className="border-t border-primary/5 pt-4 mt-2 flex justify-between items-center text-[8px] font-mono text-muted-foreground/50 tracking-widest uppercase">
                <span>TRIP: {data.tripId.slice(-6)}</span>
                <div className="flex gap-1">
                    <div className="w-1 h-1 rounded-full bg-primary/20" />
                    <div className="w-1 h-1 rounded-full bg-primary/40" />
                    <div className="w-1 h-1 rounded-full bg-primary/60" />
                </div>
                <span>BOOK: {data.bookingId.slice(-6)}</span>
            </div>
          </div>
        </div>
        
        <div className="p-4 bg-primary text-secondary text-center text-[10px] font-black uppercase tracking-widest">
            أبرز هذا الرمز للكابتن عند الصعود
        </div>
      </DialogContent>
    </Dialog>
  );
}