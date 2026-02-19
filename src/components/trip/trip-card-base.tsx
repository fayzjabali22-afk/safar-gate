'use client';

/**
 * @file src/components/trip/trip-card-base.tsx
 * @description SOVEREIGN TRIP CARD CORE [STERILIZED CMD-361]
 * Final Sterilization: i18n Integrated. Visual vehicle recognition active.
 * Protocol 14: CSS Freeze (Seat Radar Intact). 
 * Protocol 16: Zero Duplication (SSOT).
 */

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, Bus, Car } from 'lucide-react';
import { getCityName } from '@/lib/constants';
import { Trip } from '@/lib/data';
import { cn } from '@/lib/utils';
import { formatDate, formatTripId } from '@/lib/formatters';
import { useTranslations } from 'next-intl';

interface TripCardBaseProps {
  trip: Trip;
  children?: React.ReactNode; 
  headerAction?: React.ReactNode; 
  vehicleAction?: React.ReactNode; 
}

export function TripCardBase({ trip, children, headerAction, vehicleAction }: TripCardBaseProps) {
  const t = useTranslations('trip');
  const capacity = trip.vehicleCapacity || 4;
  const available = trip.availableSeats || 0;
  const systemBooked = trip.bookingIds?.length || 0;
  
  // Ghost Seats: Seats blocked manually by the carrier (e.g. for phone bookings)
  const ghostSeats = Math.max(0, capacity - available - systemBooked);
  
  const isFull = available === 0;
  const statusColors = {
    Planned: "from-blue-600 to-blue-800",
    "In-Transit": "from-green-600 to-green-800",
    fallback: "from-slate-700 to-slate-900"
  };

  const VehicleIcon = capacity > 7 || trip.vehicleCategory === 'bus' ? Bus : Car;

  return (
    <Card className="overflow-hidden border-0 shadow-md flex flex-col h-full bg-card">
      {/* Header Banner */}
      <div className={cn("p-4 text-white relative bg-gradient-to-r", 
          trip.status === 'Planned' ? statusColors.Planned :
          trip.status === 'In-Transit' ? statusColors["In-Transit"] :
          statusColors.fallback
      )}>
        <div className="flex justify-between items-start">
            <div className="space-y-1">
                <div className="flex items-center gap-2">
                    <h2 className="text-2xl font-bold tracking-tight">{getCityName(trip.destination)}</h2>
                    <Badge variant="outline" className="border-white/30 text-white/80 text-[10px] font-mono h-5">
                        {formatTripId(trip.id)}
                    </Badge>
                </div>
                <p className="text-blue-100 text-sm">{t('from')}: {getCityName(trip.origin)}</p>
            </div>
            <div className="flex flex-col items-end gap-1">
                {headerAction || (
                    <Badge variant="secondary" className="bg-white/20 text-white border-0 backdrop-blur-sm">
                        {trip.status === 'Planned' 
                            ? t('status.planned') 
                            : t(`status.${trip.status}`) || trip.status}
                    </Badge>
                )}
            </div>
        </div>
      </div>

      <div className="p-5 flex-1 relative">
        <div className="flex gap-4 h-full">
            {/* Timeline Visual Indicator */}
            <div className="flex flex-col items-center pt-1">
                <div className="w-3 h-3 rounded-full bg-blue-500 ring-4 ring-blue-100 dark:ring-blue-900" />
                <div className="w-0.5 flex-1 bg-gradient-to-b from-blue-500 to-green-500 my-1 border-dashed" />
                <div className="w-3 h-3 rounded-full bg-green-500 ring-4 ring-green-100 dark:ring-green-900" />
            </div>

            <div className="flex-1 space-y-4">
                {/* Departure Info */}
                <div>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest opacity-70">{t('departureTime')}</p>
                    <p className="font-semibold text-lg font-mono">{formatDate(trip.departureDate, "hh:mm a")}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{formatDate(trip.departureDate, "EEEE, dd MMM")}</p>
                </div>

                {/* Seat Radar (Sovereign CMD-350 Display) */}
                <div className="space-y-2">
                    <div className="flex justify-between items-end">
                        <div className="flex items-center gap-1">
                            <Users className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="text-[10px] font-bold text-muted-foreground uppercase">{t('seatRadar')}</span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-mono">
                            <span className="text-blue-500 font-bold">SYS:{systemBooked}</span>
                            <span className="text-slate-400 font-bold">EXT:{ghostSeats}</span>
                            <span className={cn("font-bold", isFull ? "text-destructive" : "text-emerald-500")}>{t('available').toUpperCase()}:{available}</span>
                        </div>
                    </div>
                    
                    <div className="h-2.5 w-full bg-secondary/30 rounded-full overflow-hidden border border-border/50 flex">
                        {/* System Bookings (Blue) */}
                        <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: `${(systemBooked / capacity) * 100}%` }} />
                        {/* Manual Blocks / Ghost Seats (Gray) */}
                        <div className="h-full bg-slate-400/50 transition-all duration-500 border-x border-background/20" style={{ width: `${(ghostSeats / capacity) * 100}%` }} />
                        {/* Free Seats (Empty Space) */}
                    </div>
                </div>

                {/* Vehicle Specifications */}
                <div className="flex items-center justify-between p-3 bg-muted/20 rounded-lg border border-dashed border-muted-foreground/10">
                    <div className="flex items-center gap-3">
                        {vehicleAction || <VehicleIcon className="h-4 w-4 opacity-40"/>}
                        <div>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase opacity-70">{t('vehicle')}</p>
                            <p className="text-xs font-medium">
                                {trip.vehicleCategory === 'bus' ? t('bus') : t('car')}
                            </p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase opacity-70">{t('capacity')}</p>
                        <p className="text-sm font-black font-mono">{capacity} PAX</p>
                    </div>
                </div>
            </div>
        </div>
      </div>

      {children && (
          <div className="p-4 bg-muted/10 border-t flex flex-col gap-3">
              {children}
          </div>
      )}
    </Card>
  );
}
