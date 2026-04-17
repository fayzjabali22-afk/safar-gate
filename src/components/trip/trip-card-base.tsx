'use client';

/**
 * @component TripCardBase
 * @description THE LUXURY SOVEREIGN CHASSIS (V20.0 - GLASSMORPHISM)
 * [SCR-067]: High-contrast design with gold accents and deep burgundy.
 */

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Clock, ShieldCheck } from "lucide-react";
import { getCityName } from "@/lib/constants";
import { Trip } from "@/lib/data";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/formatters";
import { useTranslations, useLocale } from "next-intl";

export function TripCardBase({ trip, children, headerAction }: any) {
  const locale = useLocale();
  const t = useTranslations("trip");

  return (
    <Card className="group overflow-hidden border-2 border-primary/20 rounded-[2.5rem] bg-card/40 backdrop-blur-xl shadow-2xl hover:border-primary/40 transition-all duration-500">
      <div className="p-6 text-white relative bg-gradient-to-br from-blue-900/40 via-transparent to-transparent border-b border-white/5">
        <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none group-hover:rotate-12 transition-transform duration-1000">
          <MapPin className="h-24 w-24" />
        </div>

        <div className="space-y-4 relative z-10">
          <div className="flex justify-between items-center">
            <Badge variant="outline" className="bg-white/5 text-white border-white/10 text-[8px] font-black uppercase tracking-[0.2em] px-3 h-6">
              {trip.status}
            </Badge>
            <div className="flex items-center gap-1.5 text-[9px] font-black text-primary/60 uppercase tracking-widest">
              <ShieldCheck className="h-3 w-3" /> SSOT Verified
            </div>
          </div>

          <h2 className="text-2xl font-black tracking-tighter leading-none italic">
            {getCityName(trip.origin, locale)}
            <span className="text-primary/40 font-light mx-2">◄</span>
            {getCityName(trip.destination, locale)}
          </h2>
          {headerAction && <div className="pt-2">{headerAction}</div>}
        </div>
      </div>

      <div className="p-6 space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-white/5 rounded-2xl border border-white/5 shadow-inner">
            <p className="text-[9px] font-black text-muted-foreground uppercase mb-1 tracking-widest">
              <Clock className="h-3 w-3 text-primary inline mr-1" /> {t("departureTime")}
            </p>
            <p className="font-black text-lg text-foreground">{formatDate(trip.departureDate, "hh:mm a", locale)}</p>
          </div>
          <div className="p-4 bg-white/5 rounded-2xl border border-white/5 shadow-inner">
            <p className="text-[9px] font-black text-muted-foreground uppercase mb-1 tracking-widest">
              <Clock className="h-3 w-3 text-primary inline mr-1" /> {t("departureDate")}
            </p>
            <p className="font-black text-sm text-foreground">{formatDate(trip.departureDate, "dd MMM", locale)}</p>
          </div>
        </div>
        {children}
      </div>
    </Card>
  );
}