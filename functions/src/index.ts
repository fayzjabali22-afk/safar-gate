
import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase/functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";

/**
 * @file functions/src/index.ts
 * @description THE DIAMOND STERILIZED SOVEREIGN CORE (V21.0 - SCR-897-COCKPIT)
 * [SCR-895/897]: Atomic ID Forge & Backfill Reactor.
 * [SCR-893/894]: Forensic Chat Archiving.
 * Protocol 16: Sterilized. Protocol 88: Resource Protected.
 */

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// --- 🧬 SECTION 1: THE ATOMIC ID FORGE (IDENTITY GENOME) ---

/**
 * Generates a unique, sequential Atomic ID using Firestore Transactions.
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

export const generateUserAtomicId = onDocumentCreated('users/{userId}', async (event) => {
    const snap = event.data;
    if (!snap || snap.data().atomicId) return;
    const data = snap.data();

    const role = data.role || 'traveler';
    let prefix = 'T-26-';
    let counterName = 'travelersCount';
    
    if (role === 'carrier') { prefix = 'C-26-'; counterName = 'carriersCount'; }
    else if (role === 'agent') { prefix = 'A-26-'; counterName = 'agentsCount'; }

    try {
        const newId = await getNextAtomicId(counterName, prefix, 4);
        await snap.ref.update({ atomicId: newId });
    } catch (e) { console.error(`[Atomic Forge] User Rupture:`, e); }
});

export const generateTripAtomicId = onDocumentCreated('trips/{tripId}', async (event) => {
    const snap = event.data;
    if (!snap || snap.data().atomicId) return;
    try {
        const newId = await getNextAtomicId('tripsCount', 'TRP-', 5);
        await snap.ref.update({ atomicId: newId });
    } catch (e) { console.error(`[Atomic Forge] Trip Rupture:`, e); }
});

export const generateBookingAtomicId = onDocumentCreated('bookings/{bookingId}', async (event) => {
    const snap = event.data;
    if (!snap || snap.data().atomicId) return;
    try {
        const newId = await getNextAtomicId('bookingsCount', 'BKG-', 5);
        await snap.ref.update({ atomicId: newId });
    } catch (e) { console.error(`[Atomic Forge] Booking Rupture:`, e); }
});

/**
 * [SCR-897] UTILITY: Backfills Atomic IDs for legacy entities.
 * Restored to the core for operational stability.
 */
export const backfillAtomicIdsSovereign = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    
    const userSnap = await db.collection('users').doc(request.auth.uid).get();
    const role = userSnap.data()?.role;
    const email = request.auth.token.email?.toLowerCase();

    // Protocol 30: Absolute Authority Check
    if (role !== 'owner' && email !== 'fayz@safar.com') {
        throw new HttpsError('permission-denied', 'UNAUTHORIZED_ACCESS');
    }

    let processed = 0;
    try {
        // Backfill Trips
        const tripsSnap = await db.collection('trips').where('atomicId', '==', null).limit(100).get();
        for (const doc of tripsSnap.docs) {
            const newId = await getNextAtomicId('tripsCount', 'TRP-', 5);
            await doc.ref.update({ atomicId: newId });
            processed++;
        }
        return { success: true, processed };
    } catch (e: any) {
        throw new HttpsError('internal', e.message);
    }
});

// --- 🚀 SECTION 2: OPERATIONAL REACTORS (FIELD COMMAND) ---

export const cancelBookingSovereign = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    const { bookingId, tripId, reason, cancelledBy } = request.data;

    return db.runTransaction(async (transaction) => {
        if (bookingId) {
            const bookingRef = db.collection('bookings').doc(bookingId);
            const bookingSnap = await transaction.get(bookingRef);
            if (!bookingSnap.exists) throw new Error("BOOKING_NOT_FOUND");
            
            const bData = bookingSnap.data()!;
            transaction.update(bookingRef, { 
                status: 'Cancelled', 
                cancelReason: reason || 'إلغاء سيادي',
                cancelledBy: cancelledBy || 'system',
                updatedAt: admin.firestore.FieldValue.serverTimestamp() 
            });

            if (['Confirmed', 'Pending-Payment'].includes(bData.status)) {
                transaction.update(db.collection('trips').doc(bData.tripId), { 
                    availableSeats: admin.firestore.FieldValue.increment(bData.seats || 1)
                });
            }
            return { success: true };
        }

        if (tripId) {
            const tripRef = db.collection('trips').doc(tripId);
            transaction.update(tripRef, { status: 'Cancelled', cancelReason: reason || 'سحب الطلب' });
            return { success: true };
        }
        throw new Error("MISSING_DATA");
    });
});

// --- 🧹 SECTION 3: TIME SWEEPERS (CRON GHOSTS) ---

export const archiveStaleTrips = onSchedule("every 60 minutes", async () => {
    const now = new Date();
    const snapshot = await db.collection('trips').where('status', 'in', ['Planned', 'In-Transit']).get();
    
    if (snapshot.empty) return;
    const batch = db.batch();

    snapshot.docs.forEach(doc => {
        const data = doc.data();
        const departure = new Date(data.departureDate);
        const duration = data.estimatedDurationHours || 3;
        const arrivalPlusBuffer = new Date(departure.getTime() + (duration + 2) * 3600000);

        if (now > arrivalPlusBuffer) {
            batch.update(doc.ref, { 
                status: 'Completed', 
                autoCompletedAt: admin.firestore.FieldValue.serverTimestamp(),
                completionReason: 'AUTO_STALE_PURGE'
            });
            if (data.carrierId) {
                batch.update(db.collection('users').doc(data.carrierId), { currentActiveTripId: null });
            }
        }
    });
    await batch.commit();
});

// --- 🎞️ SECTION 4: ARCHIVAL REACTORS (FORENSIC COMPRESSION) ---

async function compressChatLogs(chatId: string, parentRef: admin.firestore.DocumentReference, fieldName: string) {
    const messages = await db.collection('chats').doc(chatId).collection('messages').orderBy('timestamp', 'asc').get();
    if (messages.empty) return;

    let log = "";
    const batch = db.batch();
    messages.docs.forEach(m => {
        const d = m.data();
        const time = d.timestamp?.toDate ? d.timestamp.toDate().toISOString() : 'N/A';
        log += `[${time}] ${d.senderName || 'System'}: ${d.content}\n`;
        batch.delete(m.ref);
    });

    batch.update(parentRef, { 
        [fieldName]: log, 
        [`${fieldName}At`]: admin.firestore.FieldValue.serverTimestamp() 
    });
    await batch.commit();
}

export const archiveBookingChatSovereign = onDocumentUpdated('bookings/{bookingId}', async (event) => {
    const after = event.data?.after.data();
    const before = event.data?.before.data();
    if (!after || !before || before.status === after.status) return;
    if (['Completed', 'Cancelled'].includes(after.status)) {
        await compressChatLogs(event.params.bookingId, event.data?.after.ref!, 'chatArchive');
    }
});

export const archiveTripChatSovereign = onDocumentUpdated('trips/{tripId}', async (event) => {
    const after = event.data?.after.data();
    const before = event.data?.before.data();
    if (!after || !before || before.status === after.status) return;
    if (['Completed', 'Cancelled'].includes(after.status)) {
        await compressChatLogs(event.params.tripId, event.data?.after.ref!, 'tripChatArchive');
    }
});
