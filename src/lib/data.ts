'use client';

/**
 * @file src/lib/data.ts
 * @description THE SOVEREIGN SCHEMA CONSTITUTION (REINFORCED - SC-806 V7.2)
 * [SC-806 V7.2]: Diamond Sterilization. Added Ledger Commission types and Staff financial persistence.
 * [SC-701]: Agent Financial Genome Integration (Target, Bonus, Commission).
 */

export const SOVEREIGN_ERRORS = {
  // Identity & Auth
  AUTH_REQUIRED: 'AUTH_REQUIRED',
  TRAVELER_ONLY: 'TRAVELER_ONLY',
  CARRIER_ONLY: 'CARRIER_ONLY',
  UNAUTHORIZED_ACCESS: 'UNAUTHORIZED_ACCESS',
  ADMIN_ONLY: 'ADMIN_ONLY',
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  
  // Trip Operations
  TRIP_NOT_FOUND: 'TRIP_NOT_FOUND',
  TRIP_ID_REQUIRED: 'TRIP_ID_REQUIRED',
  STALE_TRIP: 'STALE_TRIP',
  ALREADY_CANCELLED: 'ALREADY_CANCELLED',
  DURATION_REQUIRED: 'DURATION_REQUIRED',
  INSUFFICIENT_CAPACITY: 'INSUFFICIENT_CAPACITY',
  CARRIER_BUSY: 'CARRIER_BUSY',
  ACTIVE_TRIP_EXISTS: 'ACTIVE_TRIP_EXISTS',
  ACTIVE_ENGAGEMENT_EXISTS: 'ACTIVE_ENGAGEMENT_EXISTS',
  ACTIVE_BOOKING_EXISTS: 'ACTIVE_BOOKING_EXISTS',
  SYSTEM_REPAIR: 'SYSTEM_REPAIR',
  
  // Bookings & Tokens
  BOOKING_NOT_FOUND: 'BOOKING_NOT_FOUND',
  TOKEN_INVALID: 'TOKEN_INVALID',
  TOKEN_USED: 'TOKEN_USED',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  VERIFICATION_FAILED: 'VERIFICATION_FAILED',
  
  // Transfers & Requests
  INVALID_REQUEST: 'INVALID_REQUEST',
  REQUEST_NOT_FOUND: 'REQUEST_NOT_FOUND',
  REQUEST_NOT_PENDING: 'REQUEST_NOT_PENDING',
  NOT_TARGET_CARRIER: 'NOT_TARGET_CARRIER',
  
  // System & Financial
  MANIFEST_FAILED: 'MANIFEST_FAILED',
  SYSTEM_OVERRIDE: 'SYSTEM_OVERRIDE',
  MISSING_DATA: 'MISSING_DATA',
  DEFAULT: 'DEFAULT',
};

export type VehicleClass = 'BUS' | 'MINIBUS' | 'VAN' | 'SEDAN' | 'SUV';
export type CarrierTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';

export interface RatingStats {
  average: number;
  count: number;
  tier: CarrierTier;
}

export type PassengerDetails = {
  name: string;
  nationality: string;
  documentNumber: string;
  type: 'adult' | 'minor' | 'infant';
};

export interface WalletTransaction {
  id: string;
  userId: string;
  amount: number;
  currency: string;
  type: 'TOPUP' | 'COMMISSION' | 'REFUND' | 'WITHDRAWAL';
  status: 'COMPLETED' | 'PENDING' | 'FAILED';
  description: string;
  relatedId?: string;
  balanceBefore: number;
  balanceAfter: number;
  adminId?: string;
  adminEmail?: string;
  createdAt: any;
}

export interface StaffLedgerEntry {
  id: string;
  staffId: string;
  staffName: string;
  amount: number;
  currency: string;
  type: 'salary' | 'advance' | 'bonus' | 'deduction';
  status: 'pending' | 'paid' | 'cancelled';
  description: string;
  approvedBy: string; 
  paidAt?: any;
  createdAt: any;
}

export interface StaffTimesheet {
  id: string;
  staffId: string;
  date: string; 
  hours: number;
  task: string;
  status: 'pending' | 'approved' | 'processed';
  approvedBy?: string;
  createdAt: any;
}

export type LedgerEntryType = 
  | 'INCOME_SUBSCRIPTION' 
  | 'INCOME_TRAVELER_FEE' 
  | 'INCOME_ADS'          
  | 'INCOME_OTHER'        
  | 'EXPENSE_SALARY'      
  | 'EXPENSE_SERVER'      
  | 'EXPENSE_MARKETING'   
  | 'EXPENSE_COMMISSION'  
  | 'EXPENSE_OTHER';      

export interface LedgerEntry {
  id?: string;
  type: LedgerEntryType;
  category: 'INCOME' | 'EXPENSE';
  amount: number;
  currency: string;
  sourceDetails: string;       
  adminId: string;             
  adminEmail?: string;
  constitutionalReason: string;
  createdAt: any;              
}

export interface FinanceSummary {
  id: string;                  
  currency: string;
  totalIncome: number;         
  totalExpense: number;        
  sovereignBalance: number;    
  lastUpdatedAt: any;
}

/**
 * @interface StaffGenome
 * @description THE REINFORCED FINANCIAL BLUEPRINT [SC-701 Unified]
 */
export interface StaffGenome {
  id?: string;
  userId: string;
  fullName: string;
  role: string;
  baseSalary?: number;
  hourlyRate?: number;
  // [SC-701] Agent Financial Genome
  agentTarget?: number;
  agentBonus?: number;
  commissionRate?: number;
  lifetimeEarnings: number;    
  advancesBalance: number;     
  pendingHours: number;        
  currentBalance: number;      
  currency: string;
  updatedAt: any;
}

export type UserProfile = {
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
  photoURL?: string;
  role?: 'traveler' | 'carrier' | 'admin' | 'owner' | 'operations_manager' | 'developer' | 'agent';
  isDeactivated?: boolean;
  ratingStats?: RatingStats;
  currentActiveTripId?: string | null;
  vehicleType?: string;
  vehicleModel?: string;
  vehicleYear?: string;
  plateNumber?: string;
  vehicleCapacity?: number;
  vehicleImageUrls?: string[];
  jurisdiction?: { origin: string; destination: string; };
  paymentInformation?: string;
  bagsPerSeat?: number;
  numberOfStops?: number;
  createdAt?: any;
  updatedAt?: any;
  fcmTokens?: string[];
  lastTokenUpdate?: any;
  isPartial?: boolean;
  savedTemplates?: {name: string, price: number, notes: string}[];
  officeName?: string;
  officePhone?: string;
  sidePanelNumber?: string;
  vehicleClass?: VehicleClass;
  subscriptionStatus?: 'active' | 'frozen' | 'expired' | 'trial';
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
  status: 'Planned' | 'In-Transit' | 'Completed' | 'Cancelled' | 'Awaiting-Offers' | 'Pending-Carrier-Confirmation' | 'Pending-Payment';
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
  vehicleCategory?: 'small' | 'bus';
  vehicleCapacity?: number;
  conditions?: string;
  meetingPoint?: string;
  meetingPointLink?: string;
  bagsPerSeat?: number;
  numberOfStops?: number;
  notes?: string;
  requestType?: 'General' | 'Direct';
  targetCarrierId?: string;
  preferredVehicle?: 'any' | 'small' | 'bus';
  isShared?: boolean;
  targetPrice?: number;
  createdAt?: any;
  updatedAt?: any;
  cancellationReason?: string;
  originalCarrierId?: string;
  transferStatus?: 'Transferred';
  actualDepartureTime?: any;
  isStartedConfirmed?: boolean;
  actualArrivalTime?: any;
  completedBy?: 'carrier' | 'traveler';
  agentId?: string;
  agentFee?: number;
};

export type Booking = {
  id: string;
  tripId: string;
  userId: string;
  carrierId: string;
  seats: number;
  passengersDetails: PassengerDetails[];
  status: 'Confirmed' | 'Pending-Payment' | 'Cancelled' | 'Completed' | 'Pending-Carrier-Confirmation' | 'Rated';
  totalPrice: number;
  currency?: 'JOD' | 'SAR' | 'USD';
  createdAt?: any;
  updatedAt?: any;
  cancelledBy?: 'carrier' | 'traveler';
  cancellationReason?: string;
  consentTimestamp?: any;
  cancelledAt?: any;
  cancellationFee?: number;
  refundStatus?: 'Non-Refundable (Late)' | 'Refundable (Early)';
  cancellationPolicySnapshot?: string;
};

export type Offer = {
  id: string;
  tripId: string;
  carrierId: string;
  price: number;
  currency?: string;
  notes?: string;
  status: 'Pending' | 'Accepted' | 'Rejected';
  createdAt: string;
  vehicleType?: string;
  vehicleCategory?: 'small' | 'bus';
  vehicleModelYear?: number;
  availableSeats?: number;
  depositPercentage?: number;
  conditions?: string;
  estimatedDurationHours?: number;
};

export type Notification = {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'new_offer' | 'booking_confirmed' | 'trip_update' | 'payment_reminder' | 'new_booking_request' | 'rating_request' | 'group_chat_message' | 'SOVEREIGN';
  isRead: boolean;
  createdAt: string;
  link?: string;
  isSovereign?: boolean;
  priority?: 'urgent' | 'normal';
};

export type Rating = {
  id: string;
  tripId: string;
  carrierId: string;
  userId: string;
  ratingValue: number;
  details: {
    priceAdherence: boolean;
    vehicleMatch: boolean;
    serviceStars: number;
    comment?: string;
  };
  createdAt: string;
};

export type Chat = {
  id: string;
  tripId: string;
  isGroupChat: boolean;
  type?: 'private' | 'trip_group';
  participants: string[];
  lastMessage?: string;
  lastMessageSenderId?: string;
  lastMessageTimestamp?: any;
  unreadCounts?: { [userId: string]: number };
  isClosed?: boolean;
};

export type Message = {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: any;
  type?: 'system' | 'user';
};

export type TransferRequest = {
  id: string;
  originalTripId: string;
  fromCarrierId: string;
  toCarrierId: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: any;
  updatedAt: any;
  tripDetails: { origin: string; destination: string; departureDate: string; passengerCount: number; };
};

export interface PricingRule {
  id: string;
  countryName: string;
  currency: string;
  travelerCommissionFee: number; 
  travelerDiscount: number;
  carrierSubscriptionFee: number; 
  trialOverrideDays: number; 
  isActive: boolean;
  updatedAt?: any;
}

export type TopupRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type PaymentMethod = 'CLIQ' | 'BANK_TRANSFER' | 'CASH_OFFICE';

export interface TopupRequest {
  id: string;
  carrierId: string;
  carrierName: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  proofImageUrl: string;
  status: TopupRequestStatus;
  createdAt: any;
  processedAt?: any;
  processedBy?: string;
  rejectionReason?: string;
}

export interface DelegateProfile {
  referralCode: string;
  commissionRate: number; // Percentage or fixed amount
  status: 'ACTIVE' | 'INACTIVE';
  currency: string;
  lifetimeEarnings: number;
  withdrawnAmount: number;
  currentBalance: number;
}

export interface Referral {
  id: string;
  referredUserId: string;
  status: 'PENDING' | 'CONVERTED';
  referredAt: any;
  convertedAt?: any;
  referralCodeUsed: string;
}

export interface Commission {
  id: string;
  amount: number;
  currency: string;
  referralId: string;
  bookingId: string;
  status: 'EARNED' | 'PAID' | 'CANCELLED';
  earnedAt: any;
  paidAt?: any;
}
