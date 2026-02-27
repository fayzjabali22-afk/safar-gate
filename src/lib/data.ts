'use client';

/**
 * @file src/lib/data.ts
 * @description DATA CONSTITUTION [STERILIZED SC-451]
 * Finalized SSOT Contracts for production stability.
 * Red Zone Protected. Protocol 16 & 416 Compliant.
 */

import { type Timestamp } from 'firebase/firestore';

export type CarrierTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';

export interface RatingStats {
  average: number;       
  count: number;         
  tier: CarrierTier;     
  priceScore: number;    
  drivingScore: number;  
  vehicleScore: number;  
  serviceScore: number;  
}

export type PassengerDetails = {
  name: string;
  nationality: string;
  documentNumber: string;
  type: 'adult' | 'minor' | 'infant';
};

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  photoURL?: string;
  role?: 'traveler' | 'carrier' | 'admin' | 'owner';
  isDeactivated?: boolean;
  isFinancialFrozen?: boolean;
  ratingStats?: RatingStats;
  currentActiveTripId?: string | null;
  vehicleType?: string;
  vehicleCapacity?: number;
  jurisdiction?: {
    origin: string;
    destination: string;
  };
  paymentInformation?: string;
  walletBalance?: number;
  subscriptionStatus?: 'active' | 'frozen' | 'expired';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  fcmTokens?: string[];
}

export interface Trip {
  id: string;
  userId: string;
  carrierId?: string;
  carrierName?: string;
  origin: string;
  destination: string;
  departureDate: string; // ISO String
  status: 'Planned' | 'In-Transit' | 'Completed' | 'Cancelled' | 'Awaiting-Offers' | 'Pending-Carrier-Confirmation' | 'Pending-Payment';
  availableSeats?: number;
  vehicleCapacity?: number;
  vehicleCategory?: 'small' | 'bus';
  bookingIds?: string[];
  price?: number;
  currency?: string;
  estimatedDurationHours?: number;
  updatedAt?: Timestamp;
}

export interface Booking {
  id: string;
  tripId: string;
  userId: string;
  carrierId: string;
  seats: number;
  passengersDetails: PassengerDetails[];
  status: 'Confirmed' | 'Pending-Payment' | 'Cancelled' | 'Completed' | 'Pending-Carrier-Confirmation' | 'Rated';
  reviewStatus?: 'Pending' | 'Processing' | 'Completed'; 
  checkpointStatus?: 'ARMED' | 'AWAITING_RESPONSE' | 'VERIFIED_BY_USER' | 'FRAUD_REPORTED' | 'ESCALATED_TO_ADMIN';
  checkpointDeadline?: Timestamp;
  totalPrice: number;
  currency?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Offer {
  id: string;
  tripId: string;
  carrierId: string;
  carrierName?: string;
  price: number;
  currency: string;
  status: 'Pending' | 'Accepted' | 'Rejected';
  createdAt: Timestamp;
}

export interface Rating {
  id: string;
  bookingId: string;
  carrierId: string;
  userId: string;
  ratingValue: number;
  details: {
    priceAdherence: boolean;
    vehicleMatch: boolean;
    serviceStars: number;
    drivingQuality: number;
    comment?: string;
  };
  createdAt: Timestamp;
  processedAt?: Timestamp;
}

export interface TransferRequest {
  id: string;
  originalTripId: string;
  fromCarrierId: string;
  toCarrierId: string;
  status: 'pending' | 'accepted' | 'rejected';
  tripDetails: {
      origin: string;
      destination: string;
      departureDate: string;
      passengerCount: number;
  };
  createdAt: Timestamp;
}

export interface AdminLog {
  id: string;
  action: string;
  adminId: string;
  targetUserId?: string;
  reason?: string;
  timestamp: Timestamp;
}

export interface PricingRule {
  id: string;
  countryName: string;
  currency: string;
  travelerBookingFee: number;
  travelerDiscount: number;
  carrierSeatPrice: number;
  carrierMonthlySub: number;
  isActive: boolean;
}

export interface TopupRequest {
  id: string;
  carrierId: string;
  carrierName: string;
  amount: number;
  currency: string;
  method: 'CLIQ' | 'BANK_TRANSFER' | 'CASH_OFFICE';
  proofImageUrl: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: Timestamp;
}
