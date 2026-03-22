
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Trip } from '@/lib/data';
import { Loader2, Save, Calendar as CalendarIcon, AlertCircle } from 'lucide-react';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

interface EditTripDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  trip: Trip | null;
  onConfirm: (trip: Trip, data: EditTripFormValues) => Promise<void>;
}

const editTripSchema = z.object({
  price: z.coerce.number().positive('السعر يجب أن يكون رقماً موجباً'),
  availableSeats: z.coerce.number().int().min(0, 'عدد المقاعد لا يمكن أن يكون سالباً'),
  departureDate: z.date({ required_error: 'تاريخ المغادرة مطلوب' }),
});

export type EditTripFormValues = z.infer<typeof editTripSchema>;

/**
 * @component EditTripDialog
 * @description THE REINFORCED EDIT ISLAND (STERILIZED - SC-887)
 * [PROTOCOL 16]: Pure presentation. [PROTOCOL 88]: Minimalist logic.
 * Displays total bookings warning to the captain.
 */
export function EditTripDialog({ isOpen, onOpenChange, trip, onConfirm }: EditTripDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<EditTripFormValues>({
    resolver: zodResolver(editTripSchema),
    defaultValues: {
      price: 0,
      availableSeats: 0,
    },
  });

  useEffect(() => {
    if (trip && isOpen) {
      form.reset({
        price: trip.price || 0,
        availableSeats: trip.availableSeats || 0,
        // departureDate: trip.departureDate ? new Date(trip.departureDate) : new Date(),
        departureDate: trip.departureDate
          ? (trip.departureDate as any)?.toDate?.()
            ? (trip.departureDate as any).toDate()
            : new Date(trip.departureDate)
          : new Date(),
      });
    }
  }, [trip, isOpen, form]);

  const onSubmit = async (data: EditTripFormValues) => {
    if (!trip) return;
    setIsSubmitting(true);
    try {
      await onConfirm(trip, data);
    } catch (e) {
      console.error("[Sovereign Edit] Update Rupture:", e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const bookedCount = trip ? (trip.vehicleCapacity || 0) - (trip.availableSeats || 0) : 0;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">تعديل الرحلة السيادية</DialogTitle>
          <DialogDescription className="pt-2">
            قم بتحديث موازين الرحلة. سيتم تحديث التذاكر الذكية للمسافرين آلياً.
          </DialogDescription>
        </DialogHeader>

        {bookedCount > 0 && (
          <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl flex items-start gap-3 animate-in zoom-in">
            <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
            <div>
              <p className="text-[10px] font-black text-amber-800 uppercase">تنبيه المقاعد المحجوزة</p>
              <p className="text-[11px] text-amber-700 font-bold">لديك حالياً {bookedCount} ركاب مؤكدين. لا يمكنك تقليل المقاعد المتاحة بشكل يضر بحقوقهم.</p>
            </div>
          </div>
        )}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-4">
            <FormField
              control={form.control}
              name="departureDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-bold">تاريخ ووقت المغادرة</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full h-12 justify-between font-bold",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {/* {field.value ? format(field.value, "PPP") : <span>اختر تاريخاً</span>} */}
                          {/* {field.value ? format(new Date(field.value), "PPP") : <span>اختر تاريخاً</span>} */}
                          {field.value && !isNaN(new Date(field.value).getTime())
                            ? format(new Date(field.value), "PPP")
                            : <span>اختر تاريخاً</span>
                          }
                          <CalendarIcon className="h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 rounded-2xl" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        // onSelect={field.onChange}
                        onSelect={(date) => {
                          if (date) {
                            date.setHours(12, 0, 0, 0);
                            field.onChange(date);
                          }
                        }}
                        disabled={(date) => date < new Date()}
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-bold">السعر الجديد ({trip?.currency})</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} className="h-12 bg-muted/20 font-black text-lg" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="availableSeats"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-bold">المقاعد المتاحة</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} className="h-12 bg-muted/20 font-black text-lg" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-4">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={isSubmitting}>إلغاء</Button>
              <Button type="submit" disabled={isSubmitting} className="font-black h-12 shadow-lg">
                {isSubmitting ? (
                  <><Loader2 className="ml-2 h-4 w-4 animate-spin" /> جاري الحفظ...</>
                ) : (
                  <><Save className="ml-2 h-4 w-4" /> حفظ التعديلات</>
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
