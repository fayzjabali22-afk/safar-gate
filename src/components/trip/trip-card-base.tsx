import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, ArrowDown, Users, Clock, Fingerprint, Info } from 'lucide-react';
import { getCityName } from '@/lib/constants';
import { Trip } from '@/lib/data';
import { cn } from '@/lib/utils';
import { formatDate, formatTripId } from '@/lib/formatters';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface TripCardBaseProps {
  trip: Trip;
  children?: React.ReactNode; 
  headerAction?: React.ReactNode; 
  vehicleAction?: React.ReactNode; 
}

/**
 * @file src/components/trip/trip-card-base.tsx
 * @description SOVEREIGN TRIP CARD [CMD-324 UPDATED]
 * Injecting the Hybrid Capacity Radar (Ghost Seat Protocol).
 * Visualizing 3 layers of seat status: System, Ghost, Available.
 */
export function TripCardBase({ trip, children, headerAction, vehicleAction }: TripCardBaseProps) {
  // Logic: [Capacity] = [System Bookings] + [Ghost/Blocked] + [Available]
  const capacity = trip.vehicleCapacity || 4;
  const available = trip.availableSeats || 0;
  // Approximate system bookings from IDs array (Protocol 88: Avoid extra reads)
  const systemBooked = trip.bookingIds?.length || 0;
  const ghostSeats = Math.max(0, capacity - available - systemBooked);
  
  const systemPercent = (systemBooked / capacity) * 100;
  const ghostPercent = (ghostSeats / capacity) * 100;
  const isFull = available === 0;

  return (
    <Card className="overflow-hidden border-0 shadow-md flex flex-col h-full bg-card">
      {/* 1. Header Horizon */}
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

      {/* 2. Operational Body */}
      <div className="p-5 flex-1 relative">
        <div className="flex gap-4 h-full">
            <div className="flex flex-col items-center pt-1">
                <div className="w-3 h-3 rounded-full bg-blue-500 ring-4 ring-blue-100 dark:ring-blue-900" />
                <div className="w-0.5 flex-1 bg-gradient-to-b from-blue-500 to-green-500 my-1 border-dashed" />
                <div className="w-3 h-3 rounded-full bg-green-500 ring-4 ring-green-100 dark:ring-green-900" />
            </div>

            <div className="flex-1 space-y-4">
                <div>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest opacity-70">Departure</p>
                    <p className="font-semibold text-lg font-mono">
                        {formatDate(trip.departureDate, "hh:mm a")}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                        {formatDate(trip.departureDate, "EEEE, dd MMM")}
                    </p>
                </div>

                {/* [CMD-324] HYBRID CAPACITY RADAR */}
                <div className="space-y-2">
                    <div className="flex justify-between items-end">
                        <div className="flex items-center gap-1">
                            <Users className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="text-[10px] font-bold text-muted-foreground uppercase">Seat Radar</span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-mono">
                            <span className="text-blue-500">SYS:{systemBooked}</span>
                            <span className="text-slate-400">GHOST:{ghostSeats}</span>
                            <span className={cn("font-bold", isFull ? "text-destructive" : "text-emerald-500")}>FREE:{available}</span>
                        </div>
                    </div>
                    
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <div className="h-2.5 w-full bg-secondary/30 rounded-full overflow-hidden border flex cursor-help">
                                    {/* Layer 1: System Bookings (Blue) */}
                                    <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: `${systemPercent}%` }} />
                                    {/* Layer 2: Ghost/Blocked Seats (Slate/Grey) */}
                                    <div className="h-full bg-slate-400/50 transition-all duration-500 border-l border-white/10" style={{ width: `${ghostPercent}%` }} />
                                    {/* Layer 3: Remaining is Available (Transparent/Empty) */}
                                </div>
                            </TooltipTrigger>
                            <TooltipContent className="bg-slate-900 text-white border-slate-800 p-2 text-[10px]">
                                <p>🔵 حجوزات التطبيق: {systemBooked}</p>
                                <p>🔘 مقاعد محجوبة يدوياً: {ghostSeats}</p>
                                <p>⚪ متاح للبيع: {available}</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                </div>

                <div className="flex items-center justify-between p-3 bg-muted/20 rounded-lg border border-dashed border-muted-foreground/10">
                    <div className="flex items-center gap-3">
                        {vehicleAction}
                        <div>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase opacity-70">Vehicle</p>
                            <p className="text-xs font-medium">{trip.vehicleCategory === 'bus' ? 'حافلة' : 'سيارة'}</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase opacity-70">Capacity</p>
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
