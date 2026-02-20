'use client';

/**
 * @file src/lib/data.ts
 * @description DATA CONSTITUTION [STERILIZED SC-408]
 * Enforces SSOT for all system entities. Red Zone Protected.
 * [SC-408] Added reviewStatus to Booking entity for Document-based Sync.
 */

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

export type UserProfile = {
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
  createdAt?: any;
  updatedAt?: any;
  fcmTokens?: string[];
  lastTokenUpdate?: any;
  isPartial?: boolean;
  savedTemplates?: {name: string, price: number, notes: string}[];
  officeName?: string;
  officePhone?: string;
  sidePanelNumber?: string;
  walletBalance?: number;
  subscriptionStatus?: 'active' | 'frozen' | 'expired';
  isFinancialFrozen?: boolean;
};

export type Trip = {
  id: string;
  userId: string;
  carrierId?: string;
  carrierName?: string;
  origin: string;
  destination: string;
  departureDate: string;
  status: 'Planned' | 'In-Transit' | 'Completed' | 'Cancelled' | 'Awaiting-Offers' | 'Pending-Carrier-Confirmation' | 'Pending-Payment';
  passengers?: number;
  price?: number;
  currency?: string;
  availableSeats?: number;
  bookingIds?: string[];
  vehicleType?: string;
  vehicleCategory?: 'small' | 'bus';
  meetingPoint?: string;
  createdAt?: any;
  updatedAt?: any;
};

export type Booking = {
  id: string;
  tripId: string;
  userId: string;
  carrierId: string;
  seats: number;
  passengersDetails: PassengerDetails[];
  status: 'Confirmed' | 'Pending-Payment' | 'Cancelled' | 'Completed' | 'Pending-Carrier-Confirmation' | 'Rated';
  reviewStatus?: 'Pending' | 'Processing' | 'Completed'; // [SC-408] Sovereign Document Lock Field
  totalPrice: number;
  currency?: 'JOD' | 'SAR' | 'USD';
  createdAt?: any;
  updatedAt?: any;
};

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
  processedAt?: any;
  createdAt: string;
}

export type Chat = {
  id: string;
  isGroupChat: boolean;
  participants: string[];
  lastMessage?: string;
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
};

export type TransferRequest = {
  id: string;
  originalTripId: string;
  fromCarrierId: string;
  toCarrierId: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: any;
  tripDetails: {
      origin: string;
      destination: string;
      departureDate: string;
      passengerCount: number;
  };
};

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
  createdAt: any;
}
