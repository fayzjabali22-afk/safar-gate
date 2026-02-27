'use server';
import * as admin from 'firebase-admin';
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onDocumentCreated, onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { onSchedule } from "firebase-functions/v2/scheduler";
import { logger } from "firebase-functions";

/**
 * [SC-460-STERILE] THE SOVEREIGN ENGINE CORE
 * Protocol 16: Master Sterilization. Protocol 88: High-Efficiency Resource Guard.
 * SSOT Policy: Single Core Logic for Locks, Seals, and Cleanups.
 */

const getDb = () => {
  if (!admin.apps.length) admin.initializeApp();
  return admin.firestore();
};

const getAuth = () => {
  if (!admin.apps.length) admin.initializeApp();
  return admin.auth();
};

// --- SOVEREIGN POLICY ENFORCERS (Atomic SSOT) ---
const isUserBusy = (userDoc: admin.firestore.DocumentSnapshot) => !!userDoc.data()?.currentActiveTripId;

const applyUserLock = (t: admin.firestore.Transaction, userRef: admin.firestore.DocumentReference, tripId: string | null) => {
  t.update(userRef, { 
    currentActiveTripId: tripId, 
    updatedAt: admin.firestore.FieldValue.serverTimestamp() 
  });
};

const applySovereignSeal = async (userId: string, role: string, context: string) => {
  try {
    await getAuth().setCustomUserClaims(userId, { role });
    logger.info(`[PROTOCOL-30] [${context}] Seal Applied: User ${userId} -> [${role}]`);
  } catch (error) {
    logger.error(`[PROTOCOL-30] [${context}] Critical Seal Failure: ${userId}`, error);
  }
};

// --- IDENTITY PROTECTORS ---
export const syncUserRoleToClaims = onDocumentUpdated('users/{userId}', async (event) => {
    const newData = event.data?.after.data();
    const oldData = event.data?.before.data();
    if (newData?.role === oldData?.role || !newData?.role) return; 
    await applySovereignSeal(event.params.userId, newData.role, 'SC-UPDATE');
});

export const syncUserRoleOnCreate = onDocumentCreated('users/{userId}', async (event) => {
    const data = event.data?.data();
    if (!data?.role) return;
    await applySovereignSeal(event.params.userId, data.role, 'SC-CREATE');
});

// --- AUTOMATED CLEANUP (The Sovereign Vacuum - Protocol 88 Optimized) ---
export const sovereignGhostWatchdog = onSchedule("*/10 * * * *", async () => {
  const db = getDb();
  const threshold = admin.firestore.Timestamp.fromMillis(Date.now() - (30 * 60 * 1000));
  try {
    const ghosts = await db.collection("trips")
      .where("status", "==", "In-Transit")
      .where("updatedAt", "<", threshold)
      .limit(50)
      .get();
    
    if (ghosts.empty) return;
    const batch = db.batch();
    for (const tDoc of ghosts.docs) {
      batch.update(tDoc.ref, { 
        status: "Cancelled", 
        cancellationReason: "SOV_ERR_GHOST_DETECTED", 
        updatedAt: admin.firestore.FieldValue.serverTimestamp() 
      });
      const cId = tDoc.data().carrierId;
      if (cId) batch.update(db.collection("users").doc(cId), { currentActiveTripId: null });
    }
    await batch.commit();
    logger.info(`[GHOST_CLEANUP] Exterminated ${ghosts.size} ghosts.`);
  } catch (e) { logger.error("[GHOST_CRISIS]", e); }
});

export const sovereignDigitalBurial = onSchedule("0 3 * * *", async () => {
  const db = getDb();
  const threshold = admin.firestore.Timestamp.fromMillis(Date.now() - (30 * 24 * 60 * 60 * 1000));
  try {
    const dead = await db.collection("trips")
      .where("status", "in", ["Completed", "Cancelled"])
      .where("updatedAt", "<", threshold)
      .limit(100)
      .get();
    
    if (dead.empty) return;
    const batch = db.batch();
    for (const tDoc of dead.docs) {
      batch.delete(tDoc.ref);
      // Protocol 88: Sub-collection cleanup is handled via TTL or recursive batch if needed
    }
    await batch.commit();
    logger.info(`[BURIAL_CLEANUP] Buried ${dead.size} ancient trips.`);
  } catch (e) { logger.error("[BURIAL_CRISIS]", e); }
});

// --- ATOMIC OPERATIONAL HANDSHAKES ---
export const acceptOfferSafe = onCall(async (request) => {
  const { tripId, offerId } = request.data;
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'SOV_ERR_AUTH_EXPIRED');

  const db = getDb();
  try {
    return await db.runTransaction(async (t) => {
      const tripRef = db.collection('trips').doc(tripId);
      const offerRef = tripRef.collection('offers').doc(offerId);
      const travelerRef = db.collection('users').doc(uid);
      
      const [tripDoc, offerDoc, travelerDoc] = await Promise.all([t.get(tripRef), t.get(offerRef), t.get(travelerRef)]);
      
      if (!tripDoc.exists || !offerDoc.exists) throw new Error('RESOURCE_NOT_FOUND');
      
      const carrierId = offerDoc.data()?.carrierId;
      const carrierRef = db.collection('users').doc(carrierId);
      const carrierDoc = await t.get(carrierRef);

      if (isUserBusy(travelerDoc) || isUserBusy(carrierDoc)) throw new Error('SOV_ERR_ONE_TRIP_RULE');

      t.update(tripRef, { 
        status: 'Pending-Carrier-Confirmation', 
        carrierId, 
        price: offerDoc.data()?.price, 
        updatedAt: admin.firestore.FieldValue.serverTimestamp() 
      });
      t.update(offerRef, { status: 'Accepted', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
      applyUserLock(t, carrierRef, tripId);
      applyUserLock(t, travelerRef, tripId);
      return { success: true };
    });
  } catch (error: any) { throw new HttpsError('internal', error.message); }
});

export const acceptBookingSafe = onCall(async (request) => {
    if (request.auth?.token.role !== 'carrier') throw new HttpsError('permission-denied', 'SOV_ERR_AUTH_CARRIER_ONLY');
    const { bookingId } = request.data;
    const db = getDb();
    try {
        await db.runTransaction(async (t) => {
            const bRef = db.collection('bookings').doc(bookingId);
            const bSnap = await t.get(bRef);
            if (!bSnap.exists) throw new Error('BOOKING_NOT_FOUND');
            
            const bData = bSnap.data();
            const travelerRef = db.collection('users').doc(bData?.userId);
            const travelerDoc = await t.get(travelerRef);
            const tripRef = db.collection('trips').doc(bData?.tripId);
            const tripDoc = await t.get(tripRef);

            if ((tripDoc.data()?.availableSeats || 0) < (bData?.seats || 1)) throw new Error('SOV_ERR_RESOURCE_EXHAUSTED');
            if (isUserBusy(travelerDoc)) throw new Error('SOV_ERR_TRAVELER_BUSY');

            t.update(bRef, { status: 'Pending-Payment', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
            t.update(tripRef, { availableSeats: admin.firestore.FieldValue.increment(-(bData?.seats || 1)) });
            applyUserLock(t, travelerRef, bData?.tripId);
        });
        return { success: true };
    } catch (error: any) { throw new HttpsError('internal', error.message); }
});
