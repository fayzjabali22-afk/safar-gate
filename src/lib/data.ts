/**
 * @file src/lib/data.ts
 * @description THE SOVEREIGN SCHEMA CONSTITUTION (MASTER FUSION - V2026.1)
 * [SSOT]: مصدر الحقيقة المطلق لكافة الكيانات الجينية في القلعة.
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
  role?: "traveler" | "carrier" | "admin" | "owner" | "agent" | "developer";
  isAdmin?: boolean;
  isDeactivated?: boolean;
  isFinancialFrozen?: boolean;
  subscriptionStatus?: "active" | "frozen" | "expired" | "trial";
  expiryDate?: any; 
  trialEndsAt?: any;
  
  // [SCR-2026-001]: الجسور الاجتماعية (بديل الصور)
  facebookProfile?: string;
  instagramProfile?: string;
  tiktokProfile?: string;
  professionalBio?: string;
  
  // بيانات المركبة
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
  status: "Planned" | "In-Transit" | "Completed" | "Cancelled" | "Awaiting-Offers" | "Offer-Received" | "Has_Offers" | "Negotiating" | "Pending-Carrier-Confirmation";
  passengers?: number;
  price?: number;
  currency?: string;
  availableSeats?: number;
  vehicleCapacity?: number;
  vehicleType?: string;
  vehiclePlateNumber?: string;
  vehicleCategory?: "small" | "bus";
  meetingPoint?: string;
  meetingPointLink?: string;
  estimatedDurationHours?: number;
  numberOfStops?: number;
  bagsPerSeat?: number;
  conditions?: string;
  passengerName?: string; 
  passengerPhone?: string;
  passengersDetails?: PassengerDetails[];
  bookingIds?: string[];
  originalCarrierId?: string;
  transferStatus?: 'Transferred' | 'Normal';
  
  // [SCR-2026-001]: الجسور الاجتماعية
  facebookProfile?: string;
  instagramProfile?: string;
  tiktokProfile?: string;
  
  viewedAt?: any;
  createdAt?: any;
  updatedAt?: any;
  offersCount?: number;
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
  fromCarrierId: string;
  toCarrierId: string;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  tripId?: string; 
  tripDetails: {
    origin: string;
    destination: string;
    departureDate: any;
    passengerCount: number;
  };
  createdAt: any;
  updatedAt: any;
}

// [SCR-2026-005]: حقن تعاريف النظام المالي المفقودة (SSOT)

export interface FinanceSummary {
  id: string;
  totalIncome: number;
  totalExpense: number;
  sovereignBalance: number;
  currency: string;
  lastUpdated?: any;
  // Extended fields from User Request
  totalRevenue?: number;
  totalExpenses?: number;
  netProfit?: number;
  pendingClearance?: number;
}

export interface LedgerEntry {
  id: string;
  category: 'INCOME' | 'EXPENSE';
  type: string;
  amount: number;
  currency: string;
  constitutionalReason: string;
  sourceDetails: string;
  adminEmail: string;
  createdAt: any;
  // Extended fields from User Request
  date?: any; 
  description?: string;
  referenceId?: string;
  status?: 'pending' | 'completed' | 'failed' | string;
}

export interface StaffLedgerEntry {
  id: string;
  staffId: string;
  amount: number;
  currency: string;
  type: 'salary' | 'bonus' | 'advance' | 'deduction';
  status: 'pending' | 'approved' | 'paid';
  judicialReason?: string;
  createdAt: any;
}

export interface StaffTimesheet {
  id: string;
  staffId: string;
  date: string;
  hours: number;
  task: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
}

export type PaymentMethod = 'CASH' | 'CLIQ' | 'WALLET' | 'STRIPE';

export interface TopupRequest {
  id: string;
  carrierId: string;
  carrierName: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  proofImageUrl: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
  processedAt?: any;
  processedBy?: string;
  createdAt: any;
}
