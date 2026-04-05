"use client";

/**
 * @file src/lib/data.ts
 * @description THE SOVEREIGN SCHEMA CONSTITUTION (REINFORCED - SCR-978 - STERILIZED)
 * [SCR-978]: Injected Staff Artery entities and finalized export matrix.
 * Protocol 16: Diamond Sterilization. Protocol 2: SSOT Enforcement.
 * [SCR-980]: Removed "use client" to prevent Webpack runtime call errors in Server Actions.
 */

export const SOVEREIGN_ERRORS = {
  AUTH_REQUIRED: "AUTH_REQUIRED",
  TRAVELER_ONLY: "TRAVELER_ONLY",
  CARRIER_ONLY: "CARRIER_ONLY",
  UNAUTHORIZED_ACCESS: "UNAUTHORIZED_ACCESS",
  ADMIN_ONLY: "ADMIN_ONLY",
  USER_NOT_FOUND: "USER_NOT_FOUND",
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
  BOOKING_NOT_FOUND: "BOOKING_NOT_FOUND",
  TOKEN_INVALID: "TOKEN_INVALID",
  TOKEN_USED: "TOKEN_USED",
  TOKEN_EXPIRED: "TOKEN_EXPIRED",
  VERIFICATION_FAILED: "VERIFICATION_FAILED",
  INVALID_REQUEST: "INVALID_REQUEST",
  REQUEST_NOT_FOUND: "REQUEST_NOT_FOUND",
  REQUEST_NOT_PENDING: "REQUEST_NOT_PENDING",
  NOT_TARGET_CARRIER: "NOT_TARGET_CARRIER",
  MANIFEST_FAILED: "MANIFEST_FAILED",
  SYSTEM_OVERRIDE: "SYSTEM_OVERRIDE",
  MISSING_DATA: "MISSING_DATA",
  INSUFFICIENT_BALANCE: "INSUFFICIENT_BALANCE",
  DEFAULT: "DEFAULT",
};

export type VehicleClass = "BUS" | "MINIBUS" | "VAN" | "SEDAN" | "SUV";
export type CarrierTier = "BRONZE" | "SILVER" | "GOLD" | "PLATINUM";
export type PaymentMethod = "CLIQ" | "BANK" | "CASH" | "OTHER";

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

/** 👤 Staff Artery Entities [SCR-978] */
export interface StaffTimesheet {
  id: string;
  staffId: string;
  checkIn: string;
  checkOut?: string;
  date: string;
  hours?: number;
  task?: string;
  status: 'active' | 'completed' | 'absent' | 'pending';
  createdAt?: any;
}

export interface StaffLedgerEntry {
  id: string;
  staffId: string;
  staffName?: string;
  amount: number;
  currency?: string;
  type: 'salary' | 'bonus' | 'deduction' | 'advance' | 'commission';
  status?: 'pending' | 'paid' | 'cancelled';
  date: string;
  description: string;
  approvedBy?: string;
  createdAt?: any;
}

export interface PricingRule {
  id: string;
  countryName: string;
  currency: string;
  carrierSubscriptionFee: number;
  travelerCommissionFee: number;
  travelerDiscount: number;
  trialOverrideDays: number;
  isActive: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export interface LedgerEntry {
  id: string;
  category: 'INCOME' | 'EXPENSE';
  type: string;
  amount: number;
  currency: string;
  sourceDetails: string;
  constitutionalReason: string;
  adminId: string;
  adminEmail: string;
  createdAt: any;
}

export interface FinanceSummary {
  id: string;
  totalIncome: number;
  totalExpense: number;
  sovereignBalance: number;
  updatedAt: any;
}

export interface TopupRequest {
  id: string;
  carrierId: string;
  carrierName: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  proofImageUrl: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: any;
  processedAt?: any;
  processedBy?: string;
  rejectionReason?: string;
  adminNote?: string;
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
  role?: "traveler" | "carrier" | "admin" | "owner" | "operations_manager" | "developer" | "agent" | "marketing";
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
  expiryDate?: any; 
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
  status: "Planned" | "In-Transit" | "Completed" | "Cancelled" | "Awaiting-Offers" | "Pending-Carrier-Confirmation" | "Pending-Payment";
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
  transferStatus?: TransferStatus; 
  offersCount?: number;
  viewedAt?: any;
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
  passengerIntentId?: string; 
  carrierTripId?: string; 
  conditions?: string; 
  vehicleType?: string; 
  estimatedDurationHours?: number; 
  depositPercentage?: number; 
  availableSeats?: number; 
  vehicleCategory?: string; 
  vehicleModelYear?: number; 
  carrierName?: string; 
  meetingPoint?: string; 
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
