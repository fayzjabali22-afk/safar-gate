/**
 * @file src/lib/data.ts
 * @description THE SOVEREIGN SCHEMA CONSTITUTION (STERILIZED - V16.5 - SCR-988)
 * [SCR-988]: التثبيت النهائي لكافة الحقول الجينية المفقودة وتوحيد الـ SSOT.
 */

export const SOVEREIGN_ERRORS = {
  AUTH_REQUIRED: "AUTH_REQUIRED",
  TRAVELER_ONLY: "TRAVELER_ONLY",
  CARRIER_ONLY: "CARRIER_ONLY",
  UNAUTHORIZED_ACCESS: "UNAUTHORIZED_ACCESS",
  USER_NOT_FOUND: "USER_NOT_FOUND",
  TRIP_NOT_FOUND: "TRIP_NOT_FOUND",
  ALREADY_CANCELLED: "ALREADY_CANCELLED",
  INSUFFICIENT_CAPACITY: "INSUFFICIENT_CAPACITY",
  DEFAULT: "DEFAULT",
} as const;

export type VehicleClass = "BUS" | "MINIBUS" | "VAN" | "SEDAN" | "SUV";
export type CarrierTier = "BRONZE" | "SILVER" | "GOLD" | "PLATINUM";

export interface RatingStats {
  average: number;
  count: number;
  tier: CarrierTier;
}

export type PassengerDetails = {
  name: string;
  nationality: string;
  documentNumber: string;
  type: "adult" | "minor" | "infant";
};

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  email: string;
  phoneNumber?: string;
  phoneCountryCode?: string;
  phoneCountry?: string;
  photoURL?: string;
  role?: "traveler" | "carrier" | "admin" | "owner" | "agent" | "developer" | "operations_manager" | "support";
  isAdmin?: boolean;
  isDeactivated?: boolean;
  isFinancialFrozen?: boolean;
  subscriptionStatus?: "active" | "frozen" | "expired" | "trial";
  expiryDate?: any; // [SSOT]: تاريخ انتهاء الصلاحية الميدانية
  
  // [SCR-2026-001]: الجسور الاجتماعية السيادية
  facebookProfile?: string;
  instagramProfile?: string;
  tiktokProfile?: string;
  professionalBio?: string;
  
  vehicleType?: string;
  vehicleModel?: string;
  vehicleYear?: string;
  vehicleCapacity?: number;
  vehicleCategory?: "small" | "bus";
  plateNumber?: string;
  paymentInformation?: string;
  
  operatingCountry?: string;
  createdAt?: any;
  updatedAt?: any;
  walletBalance?: number;
  activeBookingId?: string;
  activeIntentId?: string;
  currentActiveTripId?: string;
  permissions?: Record<string, boolean>;
  savedTemplates?: any[];
}

export interface Trip {
  id: string;
  userId: string;
  carrierId?: string;
  carrierName?: string;
  origin: string;
  destination: string;
  departureDate: string;
  // [STERILIZED]: توحيد حالات الرحلة السيادية
  status: "Planned" | "In-Transit" | "Completed" | "Cancelled" | "Awaiting-Offers" | "Offer-Received" | "Has_Offers" | "Negotiating" | "Pending-Carrier-Confirmation";
  passengers?: number;
  price?: number;
  currency?: string;
  availableSeats?: number;
  vehicleCapacity?: number;
  meetingPoint?: string;
  meetingPointLink?: string;
  estimatedDurationHours?: number;
  numberOfStops?: number;
  bagsPerSeat?: number;
  conditions?: string;
  passengerName?: string; // [FIX]: الحقل المطلوب لأرشيف الوكلاء
  passengerPhone?: string;
  passengersDetails?: PassengerDetails[];
  bookingIds?: string[];
  originalCarrierId?: string;
  transferStatus?: 'Transferred' | 'Normal';
  facebookProfile?: string;
  instagramProfile?: string;
  tiktokProfile?: string;
  viewedAt?: any;
  createdAt?: any;
  updatedAt?: any;
}

export interface Booking {
  id: string;
  tripId: string;
  carrierTripId?: string;
  userId: string;
  carrierId: string;
  seats: number;
  status: "Confirmed" | "Pending-Payment" | "Pending-Carrier-Confirmation" | "Cancelled" | "Completed" | "Rated";
  totalPrice: number;
  currency?: string;
  passengersDetails?: PassengerDetails[];
  bookedByCarrier?: boolean;
  verifiedEmail?: string;
  paidAt?: any;
  cancelledAt?: any;
  cancelReason?: string;
  cancelledBy?: 'traveler' | 'carrier' | 'system';
  createdAt?: any;
  updatedAt?: any;
}

export interface Chat {
  id: string;
  isGroupChat: boolean;
  tripId?: string;
  participants: string[];
  unreadCounts?: Record<string, number>;
  lastMessage?: string;
  lastMessageSenderId?: string;
  lastMessageTimestamp?: any;
  isClosed?: boolean;
}

export interface Message {
  id: string;
  content: string;
  senderId: string;
  senderName?: string;
  timestamp: any;
  type?: 'text' | 'system';
}

export interface TransferRequest {
  id: string;
  originalTripId: string;
  tripId?: string;
  fromCarrierId: string;
  toCarrierId: string;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  tripDetails: {
    origin: string;
    destination: string;
    departureDate: any;
    passengerCount: number;
  };
  createdAt: any;
  updatedAt: any;
  acceptedAt?: any;
}
