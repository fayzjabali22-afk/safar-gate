
/**
 * @file src/lib/data.ts
 * @description 🔴 THE SOVEREIGN NUCLEUS (RED ZONE - V26.5 - SSOT)
 * [SSOT]: Single Source of Truth for all Project Entities.
 * [SCR-2026-075]: Locked schemas to prevent "Schema Schism" by backendElement.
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
  ratingStats?: RatingStats;
  permissions?: Record<string, boolean>;
  paymentWallets?: PaymentWallet[];
  vehicleType?: string;
  vehicleCapacity?: number;
  vehicleCategory?: "small" | "bus" | string;
  plateNumber?: string;
  currentActiveTripId?: string;
  activeBookingId?: string;
  activeIntentId?: string;
  createdAt?: any;
  updatedAt?: any;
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
  depositPercentage?: number;
  meetingPoint?: string;
  estimatedDurationHours?: number;
  bookingIds?: string[];
  viewedAt?: any;
  createdAt?: any;
}

export interface Booking {
  id: string;
  tripId: string;
  carrierTripId?: string;
  userId: string;
  carrierId: string;
  seats: number;
  status: "Confirmed" | "Pending-Payment" | "Pending-Payment-Verification" | "Pending-Carrier-Confirmation" | "Cancelled" | "Completed";
  totalPrice: number;
  currency?: string;
  passengersDetails?: any[];
  paymentSnapshot?: PaymentWallet[];
  depositVoucherId?: string;
  paymentDeclaredAt?: any;
  createdAt?: any;
  updatedAt?: any;
}

export interface Offer {
  id: string;
  passengerIntentId: string;
  carrierId: string;
  carrierName?: string;
  price: number;
  currency: string;
  depositPercentage: number;
  vehicleType: string;
  estimatedDurationHours: number;
  status: "Pending" | "Accepted" | "Rejected";
  createdAt: any;
}
