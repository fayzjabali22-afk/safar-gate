
import * as admin from "firebase-admin";
import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { onCall, HttpsError } from "firebase/functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";

/**
 * @file functions/src/index.ts
 * @description THE REINFORCED SOVEREIGN BRAIN (STERILIZED - V17.5.0)
 * [V17.5.0]: Applied Diamond Sterilization to all reactors. 
 * Protocol 88: Resource Protection & Atomic Data Cleanup.
 */

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// --- 🚀 FIELD OPERATIONS ---

/**
 * [SCR-888] ATOMIC CANCELLATION REACTOR
 */
export const cancelBookingSovereign = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    
    const { bookingId, tripId, reason, cancelledBy } = request.data;
    const callerId = request.auth.uid;
    const callerEmail = request.auth.token.email || 'N/A';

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

            const logRef = db.collection('admin_logs').doc();
            transaction.set(logRef, {
                action: 'BOOKING_CANCELLED',
                targetUserId: bData.userId,
                reason: reason || 'إلغاء حجز',
                adminId: callerId,
                adminEmail: callerEmail,
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                snapshot: { bookingId, tripId: bData.tripId }
            });

            return { success: true, type: 'BOOKING' };
        }

        if (tripId) {
            const tripRef = db.collection('trips').doc(tripId);
            const tripSnap = await transaction.get(tripRef);
            if (!tripSnap.exists) throw new Error("TRIP_NOT_FOUND");

            const tData = tripSnap.data()!;

            transaction.update(tripRef, { 
                status: 'Cancelled', 
                cancelReason: reason || 'سحب الطلب من السوق',
                updatedAt: admin.firestore.FieldValue.serverTimestamp() 
            });

            if (tData.carrierId) {
                const carrierRef = db.collection('users').doc(tData.carrierId);
                transaction.update(carrierRef, { currentActiveTripId: null });
            }

            const bookingsSnap = await db.collection('bookings').where('tripId', '==', tripId).get();
            bookingsSnap.docs.forEach(bDoc => {
                transaction.update(bDoc.ref, { 
                    status: 'Cancelled', 
                    cancelReason: 'إلغاء الرحلة الأم',
                    updatedAt: admin.firestore.FieldValue.serverTimestamp() 
                });
            });

            const logRef = db.collection('admin_logs').doc();
            transaction.set(logRef, {
                action: 'TRIP_CANCELLED',
                targetUserId: tData.carrierId || tData.userId,
                reason: reason || 'سحب/إلغاء رحلة',
                adminId: callerId,
                adminEmail: callerEmail,
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                snapshot: { tripId }
            });

            return { success: true, type: 'TRIP' };
        }

        throw new Error("MISSING_TARGET_ID");
    });
});

export const createProxyBooking = onCall(async (request) => {
    if (!request.auth || !['agent', 'owner', 'admin'].includes(request.auth.token.role)) {
        throw new HttpsError('permission-denied', 'UNAUTHORIZED_ACCESS');
    }

    const { 
        passengers, originCountry, originCity, destCountry, destCity, travelDate, totalSeats,
        agentFee, targetCarrierId 
    } = request.data;

    const agentId = request.auth.uid;
    const tripRef = db.collection('trips').doc();

    const payload: any = {
        id: tripRef.id,
        passengerName: passengers[0].passengerName || passengers[0].name,
        passengerPhone: passengers[0].passengerPhone || passengers[0].phone,
        passengersDetails: passengers,
        passengers: Number(totalSeats) || passengers.length,
        originCountry: originCountry || null,
        origin: originCity,
        destCountry: destCountry || null,
        destination: destCity,
        departureDate: travelDate || null,
        agentId,
        agentFee: Number(agentFee) || 0,
        status: targetCarrierId ? 'Pending-Carrier-Confirmation' : 'Awaiting-Offers',
        requestType: targetCarrierId ? 'Direct' : 'General',
        targetCarrierId: targetCarrierId || null,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    await tripRef.set(payload);
    return { success: true, magicLink: `https://safar-gate.com/ticket/${tripRef.id}` };
});

// --- 🧹 SOVEREIGN TIME SWEEPERS ---

/**
 * [SCR-890-A] EXPIRED PAYMENT SWEEPER
 */
export const sweepExpiredBookings = onSchedule("every 15 minutes", async (event) => {
    const now = new Date();
    const expiryThreshold = new Date(now.getTime() - 60 * 60 * 1000); 

    try {
        const snapshot = await db.collection('bookings')
            .where('status', '==', 'Pending-Payment')
            .where('createdAt', '<', admin.firestore.Timestamp.fromDate(expiryThreshold))
            .get();

        if (snapshot.empty) return;

        const batch = db.batch();
        const tripUpdates: Record<string, number> = {};

        snapshot.docs.forEach(doc => {
            const data = doc.data();
            batch.update(doc.ref, { 
                status: 'Cancelled', 
                cancelReason: 'AUTO_EXPIRED_PAYMENT',
                updatedAt: admin.firestore.FieldValue.serverTimestamp() 
            });

            if (data.tripId) {
                tripUpdates[data.tripId] = (tripUpdates[data.tripId] || 0) + (data.seats || 0);
            }

            const logRef = db.collection('admin_logs').doc();
            batch.set(logRef, {
                action: 'AUTO_BOOKING_PURGE',
                targetUserId: data.userId,
                reason: 'تجاوز مهلة الدفع (60 دقيقة)',
                adminId: 'SYSTEM_REACTOR',
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                snapshot: { bookingId: doc.id, tripId: data.tripId }
            });
        });

        Object.entries(tripUpdates).forEach(([tripId, seats]) => {
            const tripRef = db.collection('trips').doc(tripId);
            batch.update(tripRef, { 
                availableSeats: admin.firestore.FieldValue.increment(seats),
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
        });

        await batch.commit();
        console.log(`[Reactor SCR-890-A] Purged ${snapshot.size} expired bookings.`);
    } catch (error: any) {
        console.error("[Reactor SCR-890-A] Critical Rupture:", error);
    }
});

/**
 * [SCR-890-B] NOTIFICATION PURGE REACTOR
 */
export const purgeOldNotifications = onSchedule("every 15 days", async (event) => {
    const now = new Date();
    const purgeThreshold = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); 

    try {
        const snapshot = await db.collectionGroup('notifications')
            .where('createdAt', '<', admin.firestore.Timestamp.fromDate(purgeThreshold))
            .limit(500) 
            .get();

        if (snapshot.empty) return;

        const batch = db.batch();
        snapshot.docs.forEach(doc => {
            batch.delete(doc.ref);
        });

        await batch.commit();
        console.log(`[Reactor SCR-890-B] Eradicated ${snapshot.size} ancient notifications.`);
    } catch (error: any) {
        console.error("[Reactor SCR-890-B] Critical Rupture:", error);
    }
});

/**
 * [SCR-892] STALE TRIP ARCHIVE REACTOR (STERILIZED)
 */
export const archiveStaleTrips = onSchedule("every 60 minutes", async (event) => {
    const now = new Date();
    const departureThreshold = new Date(now.getTime() - 2 * 60 * 60 * 1000);

    try {
        const snapshot = await db.collection('trips')
            .where('status', 'in', ['Planned', 'Pending-Carrier-Confirmation', 'In-Transit'])
            .where('departureDate', '<=', departureThreshold.toISOString())
            .get();

        if (snapshot.empty) return;

        const batch = db.batch();
        let processedCount = 0;

        for (const tripDoc of snapshot.docs) {
            const tripData = tripDoc.data();
            const departureDate = new Date(tripData.departureDate);
            const duration = tripData.estimatedDurationHours || 3;
            const buffer = 2; // Hours
            
            const estimatedArrival = new Date(departureDate.getTime() + (duration + buffer) * 60 * 60 * 1000);

            if (now > estimatedArrival) {
                batch.update(tripDoc.ref, {
                    status: 'Completed',
                    autoCompletedAt: admin.firestore.FieldValue.serverTimestamp(),
                    completionReason: 'AUTO_STALE_PURGE',
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                });

                if (tripData.carrierId) {
                    const carrierRef = db.collection('users').doc(tripData.carrierId);
                    batch.update(carrierRef, { 
                        currentActiveTripId: null,
                        updatedAt: admin.firestore.FieldValue.serverTimestamp()
                    });
                }

                const bookingsSnap = await db.collection('bookings')
                    .where('tripId', '==', tripDoc.id)
                    .where('status', '==', 'Confirmed')
                    .get();
                
                bookingsSnap.docs.forEach(bDoc => {
                    batch.update(bDoc.ref, { 
                        status: 'Completed', 
                        updatedAt: admin.firestore.FieldValue.serverTimestamp() 
                    });
                });

                processedCount++;
            }
        }

        if (processedCount > 0) {
            const logRef = db.collection('admin_logs').doc();
            batch.set(logRef, {
                action: 'AUTO_TRIP_ARCHIVE',
                reason: `أرشفة آلية لـ ${processedCount} رحلة عالقة`,
                adminId: 'SYSTEM_REACTOR_892',
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                snapshot: { count: processedCount }
            });
            await batch.commit();
            console.log(`[Reactor SCR-892] Purged ${processedCount} stale trips.`);
        }
    } catch (error: any) {
        console.error("[Reactor SCR-892] Critical Rupture:", error);
    }
});

/**
 * [SCR-893] BOOKING CHAT ARCHIVE REACTOR (FORENSIC CLEANUP)
 */
export const archiveBookingChatSovereign = onDocumentUpdated('bookings/{bookingId}', async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();

    if (!before || !after) return;

    const wasClosed = ['Completed', 'Cancelled'].includes(before.status);
    const isClosed = ['Completed', 'Cancelled'].includes(after.status);

    if (!wasClosed && isClosed) {
        const bookingId = event.params.bookingId;
        
        try {
            const messagesRef = db.collection('chats').doc(bookingId).collection('messages').orderBy('timestamp', 'asc');
            const snapshot = await messagesRef.get();

            if (snapshot.empty) return;

            let archiveText = "";
            const batch = db.batch();

            snapshot.docs.forEach(doc => {
                const m = doc.data();
                const time = m.timestamp?.toDate ? m.timestamp.toDate().toISOString() : 'N/A';
                archiveText += `[${time}] ${m.senderName}: ${m.content}\n`;
                batch.delete(doc.ref);
            });

            batch.update(event.data?.after.ref!, { 
                chatArchive: archiveText,
                chatArchivedAt: admin.firestore.FieldValue.serverTimestamp(),
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });

            await batch.commit();
            console.log(`[Reactor SCR-893] Forensic Archive Complete for Booking ${bookingId}.`);
            
        } catch (error: any) {
            console.error(`[Reactor SCR-893] Rupture during Chat Archive:`, error);
        }
    }
});

/**
 * [SCR-894] TRIP GROUP CHAT ARCHIVE REACTOR (FORENSIC CLEANUP)
 */
export const archiveTripChatSovereign = onDocumentUpdated('trips/{tripId}', async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();

    if (!before || !after) return;

    const wasClosed = ['Completed', 'Cancelled'].includes(before.status);
    const isClosed = ['Completed', 'Cancelled'].includes(after.status);

    if (!wasClosed && isClosed) {
        const tripId = event.params.tripId;

        try {
            const messagesRef = db.collection('chats').doc(tripId).collection('messages').orderBy('timestamp', 'asc');
            const snapshot = await messagesRef.get();

            if (snapshot.empty) return;

            let archiveText = "";
            const batch = db.batch();

            snapshot.docs.forEach(doc => {
                const m = doc.data();
                const time = m.timestamp?.toDate ? m.timestamp.toDate().toISOString() : 'N/A';
                const sender = m.senderName || m.senderId || 'Unknown';
                archiveText += `[${time}] ${sender}: ${m.content}\n`;
                batch.delete(doc.ref);
            });

            batch.update(event.data?.after.ref!, {
                tripChatArchive: archiveText,
                tripChatArchivedAt: admin.firestore.FieldValue.serverTimestamp(),
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });

            await batch.commit();
            console.log(`[Reactor SCR-894] Forensic Group Chat Archive Complete for Trip ${tripId}.`);

        } catch (error: any) {
            console.error(`[Reactor SCR-894] Rupture during Trip Group Chat Archive:`, error);
        }
    }
});

// --- 🧬 [SCR-895] ATOMIC ID REACTORS (SOVEREIGN NAMING CONVENTION) ---

/**
 * Helper function: Securely generates the next Atomic ID using a Firestore Transaction.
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
    
    // Skip if already assigned (prevents infinite loops or overwrites)
    if (data.atomicId) return;

    const role = data.role || 'traveler';
    let prefix = 'T-26-';
    let counterName = 'travelersCount';
    
    if (role === 'carrier') { prefix = 'C-26-'; counterName = 'carriersCount'; }
    else if (role === 'agent') { prefix = 'A-26-'; counterName = 'agentsCount'; }

    try {
        const newId = await getNextAtomicId(counterName, prefix, 4);
        await snap.ref.update({ atomicId: newId });
        console.log(`[Atomic Forge] Assigned ${newId} to User ${event.params.userId}`);
    } catch (error: any) {
        console.error(`[Atomic Forge Rupture] Failed to assign ID to User ${event.params.userId}:`, error);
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
        console.log(`[Atomic Forge] Assigned ${newId} to Trip ${event.params.tripId}`);
    } catch (error: any) {
        console.error(`[Atomic Forge Rupture] Failed to assign ID to Trip:`, error);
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
        console.log(`[Atomic Forge] Assigned ${newId} to Booking ${event.params.bookingId}`);
    } catch (error: any) {
        console.error(`[Atomic Forge Rupture] Failed to assign ID to Booking:`, error);
    }
});

/**
 * [ONE-TIME SCRIPT] Backfills Atomic IDs for legacy data.
 */
export const backfillAtomicIdsSovereign = onCall(async (request) => {
    if (!request.auth || !['owner', 'admin'].includes(request.auth.token.role)) {
        throw new HttpsError('permission-denied', 'UNAUTHORIZED_ACCESS');
    }

    let processedCount = 0;
    try {
        const tripsSnap = await db.collection('trips').where('atomicId', '==', null).limit(100).get();
        for (const tripDoc of tripsSnap.docs) {
            const newId = await getNextAtomicId('tripsCount', 'TRP-', 5);
            await tripDoc.ref.update({ atomicId: newId });
            processedCount++;
        }
        return { success: true, message: `Successfully backfilled ${processedCount} records.` };
    } catch (error: any) {
        throw new HttpsError('internal', `Backfill Failed: ${error.message}`);
    }
});

// --- 🛡️ [SCR-856] AGENT REWARD REACTOR ---
export const onTripStatusChangedSovereign = onDocumentUpdated('trips/{tripId}', async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();

    if (!before || !after) return;

    if (before.status !== 'Confirmed' && after.status === 'Confirmed' && after.agentId) {
        const staffRef = db.collection('staff_registry').doc(after.agentId);
        try {
            await staffRef.update({
                currentBalance: admin.FieldValue.increment(1),
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
        } catch (error: any) {
            console.error("[Target Shield] Failed to reward agent:", error);
        }
    }
});

export const onUserCreated = onDocumentCreated('users/{userId}', async (event) => {
    const snap = event.data;
    if (!snap) return;
    const userData = snap.data();
    if (userData?.role !== 'carrier' && userData?.role !== 'agent') return;
    
    const country = (userData?.operatingCountry || 'JO').toUpperCase();
    let trialDays = 90; 
    try {
        const ruleSnap = await db.collection('pricing_rules').doc(country).get();
        if (ruleSnap.exists) trialDays = ruleSnap.data()?.trialOverrideDays || 90;
    } catch (e) { console.warn(`[Trial Sensor] Rule lookup failed for ${country}.`); }
    
    const trialEnd = new Date();
    trialEnd.setDate(trialEnd.getDate() + trialDays);
    
    return snap.ref.update({
        trialEndsAt: admin.firestore.Timestamp.fromDate(trialEnd),
        subscriptionStatus: 'trial',
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
});

export const recruitSovereignStaff = onCall(async (request) => {
    if (!request.auth || !['owner', 'admin'].includes(request.auth.token.role)) {
        throw new HttpsError('permission-denied', 'UNAUTHORIZED_ACCESS');
    }
    const data = request.data;
    const { email, tempPassword, fullName, role } = data;
    if (!email || !tempPassword || !fullName) throw new HttpsError('invalid-argument', 'MISSING_DATA');
    try {
        const userRecord = await admin.auth().createUser({ email, password: tempPassword, displayName: fullName });
        await admin.auth().setCustomUserClaims(userRecord.uid, { role: role, isAdmin: role === 'admin' || role === 'owner' });
        const staffRef = db.collection('staff_registry').doc(userRecord.uid);
        const userRef = db.collection('users').doc(userRecord.uid);
        await db.runTransaction(async (transaction) => {
            transaction.set(staffRef, { ...data, id: userRecord.uid, authUid: userRecord.uid, isActive: true, isFirstLogin: true, currentBalance: 0, lifetimeEarnings: 0, createdAt: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp() });
            transaction.set(userRef, { id: userRecord.uid, uid: userRecord.uid, email, firstName: fullName.split(' ')[0], lastName: fullName.split(' ').slice(1).join(' '), role, isAdmin: role === 'admin' || role === 'owner', createdAt: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        });
        return { success: true, uid: userRecord.uid };
    } catch (error: any) { throw new HttpsError('internal', error.message); }
});

export const confirmArrivalSovereign = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    const { tripId } = request.data;
    const tripRef = db.collection('trips').doc(tripId);
    try {
        await db.runTransaction(async (transaction) => {
            const tripSnap = await transaction.get(tripRef);
            if (!tripSnap.exists) throw new Error("TRIP_NOT_FOUND");
            const tripData = tripSnap.data()!;
            const carrierRef = db.collection('users').doc(tripData.carrierId);
            transaction.update(tripRef, { status: 'Completed', actualArrivalTime: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp() });
            transaction.update(carrierRef, { currentActiveTripId: null, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
            const bookingsSnap = await db.collection('bookings').where('tripId', '==', tripId).where('status', '==', 'Confirmed').get();
            for (const bookingDoc of bookingsSnap.docs) { transaction.update(bookingDoc.ref, { status: 'Completed', updatedAt: admin.firestore.FieldValue.serverTimestamp() }); }
        });
        return { success: true };
    } catch (e: any) { throw new HttpsError('internal', e.message); }
});

export const verifySovereignPin = onCall(async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'AUTH_REQUIRED');
    const { pin } = request.data;
    const isMatch = pin === '9000';
    await db.collection('admin_logs').add({ action: isMatch ? 'VAULT_ACCESS_GRANTED' : 'VAULT_ACCESS_DENIED', adminId: request.auth.uid, timestamp: admin.firestore.FieldValue.serverTimestamp(), targetUserId: 'SYSTEM_VAULT' });
    return { success: isMatch };
});
