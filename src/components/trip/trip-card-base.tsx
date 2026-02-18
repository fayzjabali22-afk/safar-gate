import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, ArrowDown, Users, Clock, Fingerprint } from 'lucide-react';
import { getCityName } from '@/lib/constants';
import { Trip } from '@/lib/data';
import { cn } from '@/lib/utils';
import { formatDate, formatTripId } from '@/lib/formatters';

interface TripCardBaseProps {
  trip: Trip;
  children?: React.ReactNode; 
  headerAction?: React.ReactNode; 
  vehicleAction?: React.ReactNode; 
}

/**
 * @file src/components/trip/trip-card-base.tsx
 * @description SOVEREIGN TRIP CARD [CMD-321 UPDATED]
 * Injecting the Atomic Trip Code for brand consistency.
 */
export function TripCardBase({ trip, children, headerAction, vehicleAction }: TripCardBaseProps) {
  const isFull = trip.availableSeats === 0;

  return (
    <Card className="overflow-hidden border-0 shadow-md flex flex-col h-full">
      {/* 1. الأفق الحي (Header) */}
      <div className={cn("p-4 text-white relative", 
          trip.status === 'Planned' ? "bg-gradient-to-r from-blue-600 to-blue-800" :
          trip.status === 'In-Transit' ? "bg-gradient-to-r from-green-600 to-green-800" :
          "bg-gradient-to-r from-slate-700 to-slate-900"
      )}>
        <div className="flex justify-between items-start">
            <div className="space-y-1">
                <div className="flex items-center gap-2">
                    <h2 className="text-2xl font-bold tracking-tight">{getCityName(trip.destination)}</h2>
                    <Badge variant="outline" className="border-white/30 text-white/80 text-[10px] font-mono h-5">
                        {formatTripId(trip.id)}
                    </Badge>
                </div>
                <p className="text-blue-100 text-sm flex items-center gap-1">
                    من: {getCityName(trip.origin)}
                </p>
            </div>
            <div className="flex flex-col items-end gap-1">
                {headerAction || (
                    <Badge variant="secondary" className="glass-badge">
                        {trip.status === 'Planned' ? 'مجدولة' : trip.status}
                    </Badge>
                )}
            </div>
        </div>
      </div>

      {/* 2. الخط الزمني (Body) */}
      <div className="p-5 flex-1 relative bg-white dark:bg-slate-950">
        <div className="flex gap-4 h-full">
            {/* العمود الزمني */}
            <div className="flex flex-col items-center pt-1">
                <div className="w-3 h-3 rounded-full bg-blue-500 ring-4 ring-blue-100 dark:ring-blue-900" />
                <div className="w-0.5 flex-1 bg-gradient-to-b from-blue-500 to-green-500 my-1 border-dashed" />
                <div className="w-3 h-3 rounded-full bg-green-500 ring-4 ring-green-100 dark:ring-green-900" />
            </div>

            {/* المحتوى */}
            <div className="flex-1 space-y-4">
                {/* الانطلاق */}
                <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-widest opacity-70">Departure</p>
                    <p className="font-semibold text-lg font-mono">
                        {formatDate(trip.departureDate, "hh:mm a")}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                        {formatDate(trip.departureDate, "EEEE, dd MMM")}
                    </p>
                </div>

                {/* Trip Duration */}
                {trip.estimatedDurationHours && (
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <Clock className="h-4 w-4 text-primary/70" />
                        <span>المدة التقريبية: <span className="font-bold text-foreground font-mono">{trip.estimatedDurationHours} HR</span></span>
                    </div>
                )}

                {/* المركبة والمقاعد */}
                <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg border border-dashed border-muted-foreground/20">
                    <div className="flex items-center gap-3">
                        {vehicleAction}
                        <div>
                            <p className="text-xs font-bold text-muted-foreground uppercase opacity-70">Vehicle</p>
                            <p className="text-sm font-medium">{trip.vehicleCategory === 'bus' ? 'حافلة' : 'سيارة'}</p>
                        </div>
                    </div>
                    
                    {/* العداد الرقمي للمقاعد */}
                    <div className={cn("px-3 py-1.5 rounded text-center min-w-[70px]", isFull ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700")}>
                        <p className="text-xs font-bold uppercase opacity-70">Seats</p>
                        <p className="text-lg font-black font-mono leading-none mt-0.5">
                            {trip.availableSeats} <span className="text-[10px] opacity-60">/ {trip.vehicleCapacity || '?'}</span>
                        </p>
                    </div>
                </div>

                {/* الوصول (تقديري) */}
                <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-widest opacity-70">Arrival (Est)</p>
                    <p className="font-semibold text-lg opacity-60 font-mono">--:--</p>
                </div>
            </div>
        </div>
      </div>

      {/* 3. غرفة القيادة (Footer) */}
      {children && (
          <div className="p-4 bg-white dark:bg-slate-900 border-t flex flex-col gap-3">
              {children}
          </div>
      )}
    </Card>
  );
}
