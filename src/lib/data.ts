'use client';

/**
 * @file src/lib/data.ts
 * @description THE SOVEREIGN SCHEMA CONSTITUTION (REINFORCED - SC-695)
 * [SC-695]: Expanding Staff Genome with Accrual Counters for Payroll Pipeline.
 */

export const SOVEREIGN_ERRORS = {
  AUTH_REQUIRED: 'AUTH_REQUIRED',
  TRAVELER_ONLY: 'TRAVELER_ONLY',
  CARRIER_ONLY: 'CARRIER_ONLY',
  UNAUTHORIZED_ACCESS: 'UNAUTHORIZED_ACCESS',
  ADMIN_ONLY: 'ADMIN_ONLY',
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  TRIP_NOT_FOUND: 'TRIP_NOT_FOUND',
  TRIP_ID_REQUIRED: 'TRIP_ID_REQUIRED',
  STALE_TRIP: 'STALE_TRIP',
  ALREADY_CANCELLED: 'ALREADY_CANCELLED',
  DURATION_REQUIRED: 'DURATION_REQUIRED',
  BOOKING_NOT_FOUND: 'BOOKING_NOT_FOUND',
  MISSING_DATA: 'MISSING_DATA',
  INSUFFICIENT_CAPACITY: 'INSUFFICIENT_CAPACITY',
  CARRIER_BUSY: 'CARRIER_BUSY',
  ACTIVE_TRIP_EXISTS: 'ACTIVE_TRIP_EXISTS',
  ACTIVE_ENGAGEMENT_EXISTS: 'ACTIVE_ENGAGEMENT_EXISTS',
  ACTIVE_BOOKING_EXISTS: 'ACTIVE_BOOKING_EXISTS',
  TOKEN_INVALID: 'TOKEN_INVALID',
  TOKEN_USED: 'TOKEN_USED',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  VERIFICATION_FAILED: 'VERIFICATION_FAILED',
  INVALID_REQUEST: 'INVALID_REQUEST',
  REQUEST_NOT_FOUND: 'REQUEST_NOT_FOUND',
  REQUEST_NOT_PENDING: 'REQUEST_NOT_PENDING',
  NOT_TARGET_CARRIER: 'NOT_TARGET_CARRIER',
  MANIFEST_FAILED: 'MANIFEST_FAILED',
  SYSTEM_OVERRIDE: 'SYSTEM_OVERRIDE',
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

/**
 * [SC-645] Ledger Entry for Staff Salaries, Advances, and Bonuses.
 */
export interface StaffLedgerEntry {
  id: string;
  staffId: string;
  staffName: string;
  amount: number;
  currency: string;
  type: 'salary' | 'advance' | 'bonus' | 'deduction';
  status: 'pending' | 'paid' | 'cancelled';
  description: string;
  approvedBy: string; // Admin Email
  paidAt?: any;
  createdAt: any;
}

/**
 * [SC-645] Staff Timesheet record for hourly/daily work tracking.
 */
export interface StaffTimesheet {
  id: string;
  staffId: string;
  date: string; // YYYY-MM-DD
  hours: number;
  task: string;
  status: 'pending' | 'approved' | 'processed';
  approvedBy?: string;
  createdAt: any;
}

// ============================================================================
// [SC-690] SOVEREIGN GENERAL LEDGER & STAFF GENOME (PHASE 1)
// ============================================================================

export type LedgerEntryType = 
  | 'INCOME_SUBSCRIPTION' // اشتراكات النواقل
  | 'INCOME_TRAVELER_FEE' // رسوم حجوزات المسافرين
  | 'INCOME_ADS'          // عوائد إعلانات (يدوي)
  | 'INCOME_OTHER'        // إيرادات أخرى (يدوي)
  | 'EXPENSE_SALARY'      // رواتب الكوادر
  | 'EXPENSE_SERVER'      // تكاليف السيرفرات والبنية التحتية (يدوي)
  | 'EXPENSE_MARKETING'   // تسويق (يدوي)
  | 'EXPENSE_OTHER';      // نثريات أخرى (يدوي)

export interface LedgerEntry {
  id?: string;
  type: LedgerEntryType;
  category: 'INCOME' | 'EXPENSE';
  amount: number;
  currency: string;
  sourceDetails: string;       // تفاصيل (مثال: فاتورة Google Cloud لشهر كذا)
  adminId: string;             // هوية القائد الذي أصدر الأمر
  adminEmail?: string;
  constitutionalReason: string;// السبب الاستراتيجي الموثق (إجباري)
  createdAt: any;              // Firestore Timestamp
}

// عقدة الميزان التراكمي (Protocol 88: 1 Read for entire balance)
export interface FinanceSummary {
  id: string;                  // عادة يكون رمز العملة (مثال: JOD, SAR)
  currency: string;
  totalIncome: number;         // إجمالي الدخل التاريخي
  totalExpense: number;        // إجمالي المصروفات التاريخية
  sovereignBalance: number;    // العجز أو الفائض (Delta)
  lastUpdatedAt: any;
}

/**
 * [SC-695] Staff Financial Genome (The Accrual Artery)
 */
export interface StaffGenome {
  id?: string;
  userId: string;
  fullName: string;
  role: string;
  baseSalary: number;
  hourlyRate: number;
  
  // Financial Counters (Atomic Increments)
  advancesBalance: number;     // إجمالي السلف غير المسددة
  pendingHours: number;        // الساعات المعلقة التي لم تُصرف بعد
  currentBalance: number;      // الرصيد اللحظي المستحق الصرف (Net Payable)
  
  currency: string;
  updatedAt: any;
}
// ============================================================================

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
  role?: 'traveler' | 'carrier' | 'admin' | 'owner' | 'operations_manager' | 'developer';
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
  type: 'new_offer' | 'booking_confirmed' | 'trip_update' | 'payment_reminder' | 'new_booking_request' | 'rating_request' | 'group_chat_message';
  isRead: boolean;
  createdAt: string;
  link?: string;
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
  carrierSubscriptionFee: number; // [SC-640] Absolute Freedom Field
  trialOverrideDays: number; // [SC-640] Sovereign Time Control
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
