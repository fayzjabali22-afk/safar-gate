
'use client';

/**
 * @file src/lib/data.ts
 * @description DATA CONSTITUTION [STERILIZED SC-416]
 * Enforces SSOT for all system entities. Zero 'any' policy.
 * Red Zone Protected. Protocol 16, 18 & 416 (Contracts).
 */

import { type Timestamp } from 'firebase/firestore';

export type VehicleClass = 'BUS' | 'MINIBUS' | 'VAN' | 'SEDAN' | 'SUV';
export type CarrierTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';
export type TrendDirection = 'up' | 'down' | 'stable';

export interface RatingStats {
  average: number;       
  count: number;         
  tier: CarrierTier;     
  priceScore: number;    
  drivingScore: number;  
  vehicleScore: number;  
  serviceScore: number;  
  trends: {
    price: TrendDirection;
    driving: TrendDirection;
    vehicle: TrendDirection;
    service: TrendDirection;
  };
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
  fullName?: string;
  email: string;
  phoneNumber?: string;
  photoURL?: string;
  role?: 'traveler' | 'carrier' | 'admin' | 'owner';
  isDeactivated?: boolean;
  isVerifiedCarrier?: boolean;
  ratingStats?: RatingStats;
  currentActiveTripId?: string | null;
  currentActiveRequestId?: string | null;
  vehicleType?: string;
  vehicleYear?: string;
  plateNumber?: string;
  vehicleCapacity?: number;
  vehicleImageUrls?: string[];
  vehicleCategory?: 'small' | 'bus';
  jurisdiction?: {
    origin: string;
    destination: string;
  };
  paymentInformation?: string;
  bagsPerSeat?: number;
  numberOfStops?: number;
  usualDurationHours?: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  fcmTokens?: string[];
  lastTokenUpdate?: Timestamp;
  isPartial?: boolean;
  savedTemplates?: Array<{name: string, price: number, notes: string}>;
  officeName?: string;
  officePhone?: string;
  sidePanelNumber?: string;
  walletBalance?: number;
  subscriptionStatus?: 'active' | 'frozen' | 'expired';
  isFinancialFrozen?: boolean;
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
  passengers?: number;
  price?: number;
  currency?: string;
  availableSeats?: number;
  bookingIds?: string[];
  vehicleType?: string;
  vehicleCategory?: 'small' | 'bus';
  meetingPoint?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  actualDepartureTime?: Timestamp;
  targetPrice?: number;
  notes?: string;
  preferredVehicle?: 'any' | 'small' | 'bus';
  requestType?: 'General' | 'Direct';
  targetCarrierId?: string | null;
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
  totalPrice: number;
  currency?: 'JOD' | 'SAR' | 'USD';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  consentTimestamp?: Timestamp;
  cancelledBy?: 'traveler' | 'carrier' | 'admin';
  cancellationReason?: string;
}

export interface Rating {
  id: string;
  tripId: string;
  carrierId: string;
  userId: string;
  bookingId: string;
  ratingValue: number;
  details: {
    priceAdherence: boolean;
    vehicleMatch: boolean;
    serviceStars: number;
    drivingQuality: number;
    comment?: string;
  };
  finalCalculatedScore?: number;
  processedAt?: Timestamp;
  createdAt: Timestamp;
}

export interface Chat {
  id: string;
  isGroupChat: boolean;
  participants: string[];
  lastMessage?: string;
  lastMessageSenderId?: string;
  lastMessageTimestamp?: Timestamp;
  unreadCounts?: { [userId: string]: number };
  isClosed?: boolean;
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: Timestamp;
}

export interface TransferRequest {
  id: string;
  originalTripId: string;
  fromCarrierId: string;
  toCarrierId: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: Timestamp;
  updatedAt: Timestamp;
  tripDetails: {
      origin: string;
      destination: string;
      departureDate: string;
      passengerCount: number;
  };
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

/**
 * --- SOVEREIGN DATA CONTRACTS [SC-416] ---
 * Unified source of truth for UI-ready data payloads.
 */

export interface SovereignUser {
  uid: string;
  displayName: string;
  phoneNumber: string;
  role: 'traveler' | 'carrier' | 'admin' | 'owner';
  isVerified: boolean;
  createdAt: string; 
}

export interface CarrierMetrics {
  carrierId: string;
  averageRating: number;
  tier: CarrierTier;
  totalTrips: number;
  scores: {
    price: number;
    driving: number;
    vehicle: number;
    service: number;
  };
}

export interface TripContract {
  tripId: string;
  status: Trip['status'];
  origin: string;
  destination: string;
  fare: {
    raw: number;
    display: string; 
  };
  scheduledTime: string; 
}
