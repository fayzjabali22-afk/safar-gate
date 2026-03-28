"use client";

/**
 * @file src/lib/data.ts
 * @description THE SOVEREIGN SCHEMA CONSTITUTION (REINFORCED - SC-806 V8.0 - PURIFIED)
 * [SCR-851]: Purified from Fictitious Agent Wallets and Commissions.
 */

export const SOVEREIGN_ERRORS = {
  // Identity & Auth
  AUTH_REQUIRED: "AUTH_REQUIRED",
  TRAVELER_ONLY: "TRAVELER_ONLY",
  CARRIER_ONLY: "CARRIER_ONLY",
  UNAUTHORIZED_ACCESS: "UNAUTHORIZED_ACCESS",
  ADMIN_ONLY: "ADMIN_ONLY",
  USER_NOT_FOUND: "USER_NOT_FOUND",

  // Trip Operations
  TRIP_NOT_FOUND: "TRIP_NOT_FOUND",
  TRIP_ID_REQUIRED: "TRIP_ID_REQUIRED",
  STALE_TRIP: "STALE_TRIP",
  ALREADY_CANCELLED: "ALREADY_CANCELLED",
  DURATION_REQUIRED: "DURATION_REQUIRED",
  INSUFFICIENT_CAPACITY: "INSUFFICIENT_CAPACITY",
  CARRIER_BUSY: "CARRIER_BUSY",
  ACTIVE_TRIP_EXISTS: "ACTIVE_TRIP_EXISTS",
  ACTIVE_ENGAGEMENT_EXISTS: "ACTIVE_ENGAGEMENT_EXISTS",
  ACTIVE_BOOKING_EXISTS: "ACTIVE_BOOKING_EXISTS",
  SYSTEM_REPAIR: "SYSTEM_REPAIR",

  // Bookings & Tokens
  BOOKING_NOT_FOUND: "BOOKING_NOT_FOUND",
  TOKEN_INVALID: "TOKEN_INVALID",
  TOKEN_USED: "TOKEN_USED",
  TOKEN_EXPIRED: "TOKEN_EXPIRED",
  VERIFICATION_FAILED: "VERIFICATION_FAILED",

  // Transfers & Requests
  INVALID_REQUEST: "INVALID_REQUEST",
  REQUEST_NOT_FOUND: "REQUEST_NOT_FOUND",
  REQUEST_NOT_PENDING: "REQUEST_NOT_PENDING",
  NOT_TARGET_CARRIER: "NOT_TARGET_CARRIER",

  // System & Financial
  MANIFEST_FAILED: "MANIFEST_FAILED",
  SYSTEM_OVERRIDE: "SYSTEM_OVERRIDE",
  MISSING_DATA: "MISSING_DATA",
  INSUFFICIENT_BALANCE: "INSUFFICIENT_BALANCE",
  DEFAULT: "DEFAULT",
};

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

export interface StaffLedgerEntry {
  id: string;
  staffId: string;
  staffName: string;
  amount: number;
  currency: string;
  type: "salary" | "advance" | "bonus" | "deduction" | "commission";
  status: "pending" | "paid" | "cancelled";
  description: string;
  approvedBy: string;
  paidAt?: any;
  createdAt: any;
  date?: string;
  [key: string]: any;
}

export interface UserProfile {
  conditions: string;
  depositPercentage: number;
  currency: string;
  price: any;
  vehicleCategory: string;
  fullName: string;
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  phoneCountryCode?: string;
  phoneCountry?: string;
  photoURL?: string;
  role?: "traveler" | "carrier" | "admin" | "owner" | "operations_manager" | "developer" | "agent";
  isDeactivated?: boolean;
  ratingStats?: RatingStats;
  currentActiveTripId?: string | null;
  vehicleType?: string;
  vehicleModel?: string;
  vehicleYear?: string;
  plateNumber?: string;
  vehicleCapacity?: number;
  vehicleImageUrls?: string[];
  jurisdiction?: { origin: string; destination: string };
  paymentInformation?: string;
  bagsPerSeat?: number;
  numberOfStops?: number;
  createdAt?: any;
  updatedAt?: any;
  fcmTokens?: string[];
  lastTokenUpdate?: any;
  isPartial?: boolean;
  savedTemplates?: { name: string; price: number; notes: string }[];
  officeName?: string;
  officePhone?: string;
  sidePanelNumber?: string;
  vehicleClass?: VehicleClass;
  subscriptionStatus?: "active" | "frozen" | "expired" | "trial";
  subscriptionExpiresAt?: any;
  walletBalance?: number;
  isFinancialFrozen?: boolean;
  operatingCountry?: string;
  baseCity?: string;
  jurisdictionType?: string;
  hasUsedEmergencyCredit?: boolean;
  nationalId?: string;
  trialEndsAt?: any;
  permissions?: any;
  isAdmin?: boolean;
  isDelegate?: boolean;
  referredByCode?: string | null;
  delegateUid?: string | null;
  agentTarget?: number;
  agentBonus?: number;
  lifetimeEarnings?: number;
  currentBalance?: number;
  withdrawnAmount?: number;
}
export type PaymentMethod = "credit_card" | "bank_transfer" | "cash" | "wallet" | "CLIQ";
export type Message = {
  id: string;
  senderId: string;
  senderName?: string;
  content: string;
  timestamp: any;
  isRead?: boolean;
  type?: "text" | "system";
};
export type Chat = {
  id: string;
  isGroupChat: boolean;
  participants: string[];
  unreadCounts?: Record<string, number>;
  isClosed?: boolean;
  lastMessage?: string;
  lastMessageSenderId?: string;
  lastMessageTimestamp?: any;
  createdAt?: any;
  updatedAt?: any;
};
export type Trip = {
  departureTime: string;
  id: string;
  userId: string;
  carrierId?: string;
  carrierName?: string;
  origin: string;
  destination: string;
  departureDate: string;
  arrivalDate?: string;
  estimatedDurationHours?: number;
  durationHours?: number;
  status: "Planned" | "In-Transit" | "Completed" | "Confirmed" | "Cancelled" | "Awaiting-Offers" | "Pending-Carrier-Confirmation" | "Pending-Payment";
  cargoDetails?: string;
  passengers?: number;
  passengersDetails?: PassengerDetails[];
  price?: number;
  currency?: string;
  depositPercentage?: number;
  availableSeats?: number;
  acceptedOfferId?: string | null;
  bookingIds?: string[];
  vehicleType?: string;
  vehiclePlateNumber?: string;
  vehicleImageUrls?: string[];
  vehicleCategory?: "small" | "bus";
  vehicleCapacity?: number;
  conditions?: string;
  meetingPoint?: string;
  meetingPointLink?: string;
  bagsPerSeat?: number;
  numberOfStops?: number;
  notes?: string;
  requestType?: "General" | "Direct";
  targetCarrierId?: string;
  preferredVehicle?: "any" | "small" | "bus";
  isShared?: boolean;
  targetPrice?: number;
  createdAt?: any;
  updatedAt?: any;
  agentId?: string;
  agentFee?: number;
  transferStatus?: TransferStatus; // أضف السطر ده
  agentCommission?: number;
  passengerName?: string;
};

export type Booking = {
  id: string;
  tripId: string;
  userId: string;
  carrierId: string;
  seats: number;
  passengersDetails: PassengerDetails[];
  status: "Confirmed" | "Pending-Payment" | "Cancelled" | "Completed" | "Pending-Carrier-Confirmation" | "Rated";
  totalPrice: number;
  currency?: "JOD" | "SAR" | "USD";
  createdAt?: any;
  updatedAt?: any;
  bookedByCarrier?: boolean;
};

export type Offer = {
  id: string;
  tripId: string;
  carrierId: string;
  price: number;
  currency?: string;
  notes?: string;
  status: "Pending" | "Accepted" | "Rejected";
  createdAt: string;
  passengerIntentId?: string; // ✅
  carrierTripId?: string; // ✅
  conditions?: string; // ✅
  vehicleType?: string; // ✅
  estimatedDurationHours?: number; // ✅
  depositPercentage?: number; // ✅
  availableSeats?: number; // ✅
  vehicleCategory?: string; // ✅
  vehicleModelYear?: number; // ✅
  carrierName?: string; // ← أضف
  meetingPoint?: string; // ← أضف
};

export type Notification = {
  id: string;
  userId: string;
  title: string;
  message: string;
  type:
    | "new_offer"
    | "booking_confirmed"
    | "trip_update"
    | "payment_reminder"
    | "new_booking_request"
    | "rating_request"
    | "group_chat_message"
    | "SOVEREIGN";
  isRead: boolean;
  createdAt: string;
  link?: string;
  isSovereign?: boolean;
};

// export interface LedgerEntry {
//   id: string;
//   date: string; // أو Date
//   amount: number;
//   type: "credit" | "debit";
//   description: string;
//   category: string;
//   status: "pending" | "completed" | "cancelled";
//   currency: string;
// }

// export interface FinanceSummary {
//   totalIncome: number;
//   totalExpenses: number;
//   balance: number;
//   currency: string;
//   id?: string;
// }
export interface LedgerEntry {
  id: string;
  type: string;
  category: "INCOME" | "EXPENSE";
  amount: number;
  currency: string;
  sourceDetails?: string;
  constitutionalReason?: string;
  adminId?: string;
  adminEmail?: string;
  createdAt: any;
}

export interface FinanceSummary {
  id?: string;
  totalIncome?: number;
  totalExpense?: number;
  sovereignBalance?: number;
  lastUpdatedAt?: any;
  // للتوافق مع الكود القديم
  totalRevenue?: number;
  totalExpenses?: number;
  balance?: number;
  currency?: string;
}
export interface TopupRequest {
  id: string;
  carrierId: string;
  carrierName?: string;
  amount: number;
  currency: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  method?: string;
  proofImageUrl?: string;
  rejectionReason?: string;
  paymentMethod?: string;
  paymentReference?: string;
  adminNote?: string;
  createdAt: any;
  processedAt?: any;
  processedBy?: string;
}
export interface PricingRule {
  id: string;
  countryName?: string;
  currency?: string;
  isActive?: boolean;
  travelerCommissionFee?: number;
  travelerDiscount?: number;
  carrierSubscriptionFee?: number;
  trialOverrideDays?: number;
  createdAt?: any;
  updatedAt?: any;
  [key: string]: any;
}
export interface StaffTimesheet {
  id?: string;
  staffId?: string;
  date?: string;
  checkIn?: string;
  checkOut?: string;
  status?: string;

  // 🛡️ درع الحماية لأي حقول إضافية استخدمها محمد (ساعات إضافية، تأخير، الخ)
  [key: string]: any;
}

export type TransferStatus = "Pending" | "Accepted" | "Rejected" | "Cancelled" | "Completed" | "Transferred";

export type TransferRequest = {
  id: string;
  tripId: string;
  originalTripId: string;
  fromCarrierId: string;
  toCarrierId: string;
  fromCarrierName?: string;
  toCarrierName?: string;
  status: TransferStatus;
  reason?: string;
  createdAt?: any;
  updatedAt?: any;
  resolvedAt?: any;
  tripDetails: {
    origin: string;
    destination: string;
    departureDate: string;
    passengerCount: number;
  };
};
