/**
 * @file src/lib/data.ts
 * @description THE SOVEREIGN SCHEMA CONSTITUTION (STERILIZED - V15.2 - THE FINAL DIAMOND SEAL)
 * [SCR-988]: Ultimate Consolidation of User, Pricing, Chat, and Trip Genomes.
 * Re-injected Geographic, Communication, and Detailed Vehicle fields to resolve build hemorrhage.
 * Added expiryDate to UserProfile and vehicleCapacity to Trip for atomic integrity.
 * Protocol 16: Diamond Sterilized. Source of Truth for all types.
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
  ALREADY_CANCELLED: "ALREADY_CANCELLED",
  INSUFFICIENT_CAPACITY: "INSUFFICIENT_CAPACITY",
  CARRIER_BUSY: "CARRIER_BUSY",
  ACTIVE_TRIP_EXISTS: "ACTIVE_TRIP_EXISTS",
  ACTIVE_BOOKING_EXISTS: "ACTIVE_BOOKING_EXISTS",
  TOKEN_INVALID: "TOKEN_INVALID",
  TOKEN_USED: "TOKEN_USED",
  TOKEN_EXPIRED: "TOKEN_EXPIRED",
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

export interface Message {
  id: string;
  content: string;
  senderId: string;
  senderName: string;
  senderRole?: 'carrier' | 'traveler' | 'agent' | 'system';
  timestamp: any;
  type?: 'text' | 'system';
}

export interface Chat {
  id: string;
  isGroupChat: boolean;
  participants: string[];
  lastMessage?: string;
  lastMessageSenderId?: string;
  lastMessageTimestamp?: any;
  unreadCounts?: Record<string, number>;
  tripId?: string;
  isClosed?: boolean;
  status?: 'active' | 'archived';
}

export interface TransferRequest {
  id: string;
  originalTripId: string;
  fromCarrierId: string;
  toCarrierId: string;
  status: 'pending' | 'accepted' | 'rejected' | 'Pending';
  tripId: string; // [FIX]: Required for arterial linking in dialogs
  tripDetails: {
    origin: string;
    destination: string;
    departureDate: any;
    passengerCount: number;
    price?: number;
  };
  createdAt: any;
  updatedAt: any;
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
  role?: "traveler" | "carrier" | "admin" | "owner" | "operations_manager" | "developer" | "agent";
  isAdmin?: boolean;
  isDeactivated?: boolean;
  isFinancialFrozen?: boolean;
  subscriptionStatus?: "active" | "frozen" | "expired" | "trial";
  expiryDate?: any; 
  operatingCountry?: string;
  currentActiveTripId?: string | null;
  activeBookingId?: string | null;
  activeIntentId?: string | null;
  
  // Carrier Genome
  vehicleType?: string;
  vehicleModel?: string;
  vehicleYear?: string;
  vehicleCapacity?: number;
  vehicleCategory?: "small" | "bus";
  plateNumber?: string;
  vehiclePlateNumber?: string; 
  paymentInformation?: string;
  bagsPerSeat?: number | string;
  numberOfStops?: number | string;
  officeName?: string;
  officePhone?: string;
  sidePanelNumber?: string;
  price?: number;
  depositPercentage?: number;
  conditions?: string;
  savedTemplates?: any[];
  
  jurisdiction?: { origin: string; destination: string };
  createdAt?: any;
  updatedAt?: any;
  agentTarget?: number;
  agentBonus?: number;
  currency?: string;
  ratingStats?: RatingStats;
  walletBalance?: number;
  trialEndsAt?: any;
  isPartial?: boolean;
  permissions?: any;
}

export type Trip = {
  id: string;
  userId: string;
  carrierId?: string;
  carrierName?: string;
  passengerName?: string; 
  origin: string;
  destination: string;
  departureDate: string;
  status: "Planned" | "In-Transit" | "Completed" | "Cancelled" | "Awaiting-Offers" | "Pending-Carrier-Confirmation" | "Pending-Payment" | "Offer-Received";
  passengers?: number;
  passengersDetails?: PassengerDetails[];
  price?: number;
  currency?: string;
  depositPercentage?: number;
  availableSeats?: number;
  vehicleCapacity?: number; 
  vehicleCategory?: "small" | "bus";
  meetingPoint?: string;
  createdAt?: any;
  updatedAt?: any;
  agentId?: string;
  agentFee?: number;
  viewedAt?: any;
  offersCount?: number;
  transferStatus?: string;
  originalCarrierId?: string;
  targetPrice?: number;
  requestType?: string;
  targetCarrierId?: string;
  notes?: string;
  bookingIds?: string[];
  vehicleType?: string;
  vehiclePlateNumber?: string;
  estimatedDurationHours?: number;
  chatArchive?: string;
  tripChatArchive?: string;
  atomicId?: string;
  conditions?: string;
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
  currency?: string;
  createdAt?: any;
  bookedByCarrier?: boolean;
  carrierTripId?: string;
  verifiedEmail?: string;
  updatedAt?: any;
  atomicId?: string;
};

export type Offer = {
  id: string;
  passengerIntentId: string;
  carrierId: string;
  carrierTripId: string;
  price: number;
  currency?: string;
  status: "Pending" | "Accepted" | "Rejected";
  createdAt: any;
  vehicleType?: string;
  depositPercentage?: number;
  notes?: string;
  conditions?: string;
  estimatedDurationHours?: number;
  carrierName?: string;
};

export type Notification = {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  isSovereign?: boolean;
  link?: string;
  createdAt: any;
};

export type LedgerEntry = {
  id: string;
  category: 'INCOME' | 'EXPENSE';
  type: string;
  amount: number;
  currency: string;
  sourceDetails: string;
  constitutionalReason: string;
  adminEmail: string;
  createdAt: any;
};

export interface FinanceSummary {
  id: string;
  totalIncome: number;
  totalExpense: number;
  sovereignBalance: number;
}

export interface TopupRequest {
  id: string;
  carrierId: string;
  carrierName: string;
  amount: number;
  currency: string;
  method: string;
  proofImageUrl: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: any;
  processedAt?: any;
  processedBy?: any;
  rejectionReason?: string;
}

export type StaffLedgerEntry = {
  id: string;
  staffId: string;
  type: 'SALARY' | 'BONUS' | 'ADVANCE' | 'ADJUSTMENT';
  amount: number;
  currency: string;
  status: 'PENDING' | 'APPROVED' | 'PAID';
  judicialReason: string;
  createdAt: any;
};

export type StaffTimesheet = {
  id: string;
  staffId: string;
  date: string;
  hours: number;
  task: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
}
