'use client';
// src/lib/data.ts

export type CarrierTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';

export type PassengerDetails = {
  name: string;
  nationality: string;
  documentNumber: string;
  type: 'adult' | 'child';
};

export type UserProfile = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  role?: 'traveler' | 'carrier' | 'admin' | 'owner'; // Added 'owner'
  isDeactivated?: boolean; // Added for account freezing
  
  // Carrier-specific rating stats
  ratingStats?: {
    average: number;
    count: number;
    tier: CarrierTier;
  };
  
  vehicleType?: string;
  vehicleModel?: string;
  vehicleYear?: string;
  vehiclePlateNumber?: string;
  vehicleCapacity?: number;
  vehicleImageUrls?: string[];
  primaryRoute?: {
    origin: string;
    destination: string;
  };
  paymentInformation?: string; 
  bagsPerSeat?: number;
  numberOfStops?: number;
  createdAt?: any;
  updatedAt?: any;
};

export type CarrierSpecialization = {
    from: string;
    to: string;
}

export type CarrierProfile = {
  id:string;
  name: string;
  contactEmail: string;
  phoneNumber?: string;
  averageRating?: number;
  photoURL?: string;
  vehicleType?: string;
  vehiclePlateNumber?: string;
  vehicleCategory?: 'small' | 'bus';
  vehicleCapacity?: number;
  vehicleImageUrls?: string[];
  primaryRoute?: CarrierSpecialization;
  paymentInformation?: string;
  createdAt?: any;
  updatedAt?: any;
};

export type Trip = {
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
  availableSeats?: number;
  depositPercentage?: number;
  acceptedOfferId?: string | null;
  bookingIds?: string[];
  createdAt?: any;
  updatedAt?: any;
  durationHours?: number;
  conditions?: string;
  vehicleType?: string;
  vehiclePlateNumber?: string;
  vehicleImageUrls?: string[];
  meetingPoint?: string;
  meetingPointLink?: string;
  vehicleCategory?: 'small' | 'bus';
  requestType?: 'General' | 'Direct';
  targetCarrierId?: string;
  preferredVehicle?: 'any' | 'small' | 'bus';
  isShared?: boolean;
  targetPrice?: number;
  notes?: string;
  bagsPerSeat?: number;
  numberOfStops?: number;
  cancellationReason?: string;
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
        drivingProfessionalism: number;
        specificationCredibility: number;
        driverCourtesy: number;
        vehicleQuality: number;
        vehicleCleanliness: number;
    };
    comment?: string;
    createdAt: string;
};

export type Chat = {
  id: string;
  tripId: string;
  isGroupChat: boolean;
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
  tripDetails: {
      origin: string;
      destination: string;
      departureDate: string;
      passengerCount: number;
  };
};
    

    