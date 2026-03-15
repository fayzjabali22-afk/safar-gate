
import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase/functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (STERILIZED - V18.0)
 * [SCR-895]: Integrated Atomic ID Forge with Transaction Protection.
 * Protocol 16: Diamond Sterilization. Protocol 88: Resource Protection.
 */

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// --- 🧬 [SCR-895] ATOMIC ID FORGE (SOVEREIGN NAMING CONVENTION) ---

/**
 * Securely generates the next Atomic ID using a Firestore Transaction.
 * Protocol 88: Zero Race-Conditions, minimal reads.
 */
async function getNextAtomicId(counterName: string, prefix: string, padding: number): Promise<string> {
    const counterRef = db.collection('system_config').doc('counters');
    return db.runTransaction(async (t) => {
        const doc = await t.get(counterRef);
        let current = 0;
        if (doc.exists) {
            current = doc.data()?.[counterName] || 0;
        }
        const next = current + 1;
        t.set(counterRef, { [counterName]: next }, { merge: true });
        return `${prefix}${String(next).padStart(padding, '0')}`;
    });
}

/**
 * Trigger: Assigns Atomic ID to new Users based on their role.
 */
export const generateUserAtomicId = onDocumentCreated('users/{userId}', async (event) => {
    const snap = event.data;
    if (!snap) return;
    const data = snap.data();
    if (data.atomicId) return;

    const role = data.role || 'traveler';
    let prefix = 'T-26-';
    let counterName = 'travelersCount';
    
    if (role === 'carrier') { prefix = 'C-26-'; counterName = 'carriersCount'; }
    else if (role === 'agent') { prefix = 'A-26-'; counterName = 'agentsCount'; }

    try {
        const newId = await getNextAtomicId(counterName, prefix, 4);
        await snap.ref.update({ atomicId: newId });
    } catch (error) {
        console.error(`[Atomic Forge Rupture] User ${event.params.userId}:`, error);
    }
});

/**
 * Trigger: Assigns Atomic ID to new Trips.
 */
export const generateTripAtomicId = onDocumentCreated('trips/{tripId}', async (event) => {
    const snap = event.data;
    if (!snap || snap.data().atomicId) return;

    try {
        const newId = await getNextAtomicId('tripsCount', 'TRP-', 5);
        await snap.ref.update({ atomicId: newId });
    } catch (error) {
        console.error(`[Atomic Forge Rupture] Trip ${event.params.tripId}:`, error);
    }
});

/**
 * Trigger: Assigns Atomic ID to new Bookings.
 */
export const generateBookingAtomicId = onDocumentCreated('bookings/{bookingId}', async (event) => {
    const snap = event.data;
    if (!snap || snap.data().atomicId) return;

    try {
        const newId = await getNextAtomicId('bookingsCount', 'BKG-', 5);
        await snap.ref.update({ atomicId: newId });
    } catch (error) {
        console.error(`[Atomic Forge Rupture] Booking ${event.params.bookingId}:`, error);
    }
});

// --- 🚀 FIELD OPERATIONS ---

export const cancelBookingSovereign = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    const { bookingId, tripId, reason, cancelledBy } = request.data;

    return db.runTransaction(async (transaction) => {
        if (bookingId) {
            const bookingRef = db.collection('bookings').doc(bookingId);
            const bookingSnap = await transaction.get(bookingRef);
            if (!bookingSnap.exists) throw new Error("BOOKING_NOT_FOUND");
            
            const bData = bookingSnap.data()!;
            const tripRef = db.collection('trips').doc(bData.tripId);
            
            transaction.update(bookingRef, { 
                status: 'Cancelled', 
                cancelReason: reason || 'إلغاء نظامي',
                cancelledBy: cancelledBy || 'system',
                updatedAt: admin.firestore.FieldValue.serverTimestamp() 
            });

            if (bData.status === 'Confirmed' || bData.status === 'Pending-Payment') {
                transaction.update(tripRef, { 
                    availableSeats: admin.firestore.FieldValue.increment(bData.seats),
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                });
            }
            return { success: true };
        }

        if (tripId) {
            const tripRef = db.collection('trips').doc(tripId);
            const tripSnap = await transaction.get(tripRef);
            if (!tripSnap.exists) throw new Error("TRIP_NOT_FOUND");

            transaction.update(tripRef, { 
                status: 'Cancelled', 
                cancelReason: reason || 'سحب الطلب',
                updatedAt: admin.firestore.FieldValue.serverTimestamp() 
            });
            return { success: true };
        }
        throw new Error("MISSING_ID");
    });
});

export const createProxyBooking = onCall(async (request) => {
    if (!request.auth || !['agent', 'owner', 'admin'].includes(request.auth.token.role)) {
        throw new HttpsError('permission-denied', 'UNAUTHORIZED_ACCESS');
    }
    const { passengers, originCity, destCity, travelDate, totalSeats } = request.data;
    const tripRef = db.collection('trips').doc();

    await tripRef.set({
        id: tripRef.id,
        passengerName: passengers[0].passengerName,
        passengerPhone: passengers[0].passengerPhone,
        passengersDetails: passengers,
        passengers: Number(totalSeats),
        origin: originCity,
        destination: destCity,
        departureDate: travelDate,
        agentId: request.auth.uid,
        status: 'Awaiting-Offers',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return { success: true, magicLink: `https://safar-gate.com/ticket/${tripRef.id}` };
});

// --- 🧹 TIME SWEEPERS ---

export const sweepExpiredBookings = onSchedule("every 15 minutes", async () => {
    const expiryThreshold = new Date(Date.now() - 60 * 60 * 1000); 
    const snapshot = await db.collection('bookings')
        .where('status', '==', 'Pending-Payment')
        .where('createdAt', '<', admin.firestore.Timestamp.fromDate(expiryThreshold))
        .get();

    if (snapshot.empty) return;
    const batch = db.batch();
    snapshot.docs.forEach(doc => {
        batch.update(doc.ref, { status: 'Cancelled', cancelReason: 'AUTO_EXPIRED', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    });
    await batch.commit();
});

export const purgeOldNotifications = onSchedule("every 15 days", async () => {
    const purgeThreshold = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); 
    const snapshot = await db.collectionGroup('notifications').where('createdAt', '<', admin.firestore.Timestamp.fromDate(purgeThreshold)).limit(500).get();
    const batch = db.batch();
    snapshot.docs.forEach(doc => batch.delete(doc.ref));
    await batch.commit();
});

export const archiveStaleTrips = onSchedule("every 60 minutes", async () => {
    const now = new Date();
    const snapshot = await db.collection('trips').where('status', 'in', ['Planned', 'In-Transit']).get();
    const batch = db.batch();
    snapshot.docs.forEach(doc => {
        const data = doc.data();
        const arrival = new Date(new Date(data.departureDate).getTime() + ((data.estimatedDurationHours || 3) + 2) * 3600000);
        if (now > arrival) {
            batch.update(doc.ref, { status: 'Completed', autoCompletedAt: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        }
    });
    await batch.commit();
});

export const archiveBookingChatSovereign = onDocumentUpdated('bookings/{bookingId}', async (event) => {
    const after = event.data?.after.data();
    const before = event.data?.before.data();
    if (!after || !before || before.status === after.status) return;
    if (!['Completed', 'Cancelled'].includes(after.status)) return;

    const messages = await db.collection('chats').doc(event.params.bookingId).collection('messages').orderBy('timestamp', 'asc').get();
    if (messages.empty) return;

    let log = "";
    const batch = db.batch();
    messages.docs.forEach(m => {
        const d = m.data();
        log += `[${d.timestamp?.toDate().toISOString()}] ${d.senderName}: ${d.content}\n`;
        batch.delete(m.ref);
    });
    batch.update(event.data?.after.ref!, { chatArchive: log, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    await batch.commit();
});

export const archiveTripChatSovereign = onDocumentUpdated('trips/{tripId}', async (event) => {
    const after = event.data?.after.data();
    const before = event.data?.before.data();
    if (!after || !before || before.status === after.status) return;
    if (!['Completed', 'Cancelled'].includes(after.status)) return;

    const messages = await db.collection('chats').doc(event.params.tripId).collection('messages').orderBy('timestamp', 'asc').get();
    if (messages.empty) return;

    let log = "";
    const batch = db.batch();
    messages.docs.forEach(m => {
        const d = m.data();
        log += `[${d.timestamp?.toDate().toISOString()}] ${d.senderName}: ${d.content}\n`;
        batch.delete(m.ref);
    });
    batch.update(event.data?.after.ref!, { tripChatArchive: log, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
    await batch.commit();
});
