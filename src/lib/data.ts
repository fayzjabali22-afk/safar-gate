
/**
 * @file src/lib/data.ts
 * @description 🔴 THE SOVEREIGN NUCLEUS (RED ZONE - V26.5 - SSOT)
 * [SSOT]: Single Source of Truth for all Project Entities.
 * [SCR-2026-075]: Locked schemas to prevent "Schema Schism" by backend elements.
 * Protocol 16: Sterilized. Protocol 30: Dictatorship of the Naming.
 */

export type CarrierTier = "BRONZE" | "SILVER" | "GOLD" | "PLATINUM";

export interface RatingStats {
  average: number;
  count: number;
  tier: CarrierTier;
}

export interface PaymentWallet {
  id: string;
  type: "wallet" | "bank" | "card" | "other";
  provider: string;
  accountNumber: string;
  holderName: string;
  isPrimary: boolean;
}

export interface UserProfile {
  id: string;
  uid?: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  email: string;
  phoneNumber?: string;
  role?: "traveler" | "carrier" | "admin" | "owner" | "agent" | "developer";
  isAdmin?: boolean;
  isDeactivated?: boolean;
  isFinancialFrozen?: boolean;
  subscriptionStatus?: "active" | "frozen" | "expired" | "trial";
  expiryDate?: any;
  trialEndsAt?: any;
  photoURL?: string;
  operatingCountry?: string;
  operatingCity?: string;
  currency?: string;
  ratingStats?: RatingStats;
  permissions?: Record<string, boolean>;
  paymentWallets?: PaymentWallet[];
  vehicleType?: string;
  vehicleModel?: string;
  vehicleYear?: string;
  plateNumber?: string;
  vehicleCapacity?: number;
  vehicleCategory?: "small" | "bus" | string;
  currentActiveTripId?: string;
  activeBookingId?: string;
  activeIntentId?: string;
  createdAt?: any;
  updatedAt?: any;
  isPartial?: boolean;
}

export interface Trip {
  id: string;
  userId: string;
  carrierId?: string;
  carrierName?: string;
  origin: string;
  destination: string;
  departureDate: string;
  status: "Planned" | "In-Transit" | "Completed" | "Cancelled" | "Awaiting-Offers" | "Offer-Received" | "Pending-Carrier-Confirmation";
  passengers?: number;
  price?: number;
  currency?: string;
  availableSeats?: number;
  vehicleCapacity?: number;
  vehicleType?: string;
  vehiclePlateNumber?: string;
  depositPercentage?: number;
  meetingPoint?: string;
  meetingPointLink?: string;
  estimatedDurationHours?: number;
  bookingIds?: string[];
  viewedAt?: any;
  createdAt?: any;
  updatedAt?: any;
  facebookProfile?: string;
  instagramProfile?: string;
  tiktokProfile?: string;
  requestType?: "General" | "Direct";
  targetCarrierId?: string;
  agentId?: string;
  agentFee?: number;
  offersCount?: number;
}

export interface Booking {
  id: string;
  tripId: string;
  carrierTripId?: string;
  userId: string;
  carrierId: string;
  seats: number;
  status: "Confirmed" | "Pending-Payment" | "Pending-Payment-Verification" | "Pending-Carrier-Confirmation" | "Cancelled" | "Completed" | "Rejected";
  totalPrice: number;
  currency?: string;
  passengersDetails?: any[];
  paymentSnapshot?: PaymentWallet[];
  depositVoucherId?: string;
  paymentDeclaredAt?: any;
  verifiedAt?: any;
  cancelledAt?: any;
  cancelledBy?: "traveler" | "carrier" | "system";
  cancelReason?: string;
  createdAt?: any;
  updatedAt?: any;
  bookedByCarrier?: boolean;
}

export interface Offer {
  id: string;
  passengerIntentId: string;
  carrierId: string;
  carrierTripId: string;
  carrierName?: string;
  price: number;
  currency: string;
  depositPercentage: number;
  vehicleType: string;
  estimatedDurationHours: number;
  status: "Pending" | "Accepted" | "Rejected";
  createdAt: any;
  notes?: string;
  conditions?: string;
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
  processedBy?: string;
  rejectionReason?: string;
}

export type PaymentMethod = 'CASH' | 'CLIQ' | 'WALLET' | 'BANK_TRANSFER';
