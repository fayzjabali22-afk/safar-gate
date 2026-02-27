'use server';
import * as admin from 'firebase-admin';
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onDocumentCreated, onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { onSchedule } from "firebase-functions/v2/scheduler";
import { logger } from "firebase-functions";

/**
 * [SC-455-HARDENED] THE SOVEREIGN ENGINE CORE
 * Protocol 30 Implementation: Enforcing Backend-First Security.
 * Zero-Trust UI and $0 Reads Policy Verification.
 */
const getDb = () => {
  if (!admin.apps.length) admin.initializeApp();
  return admin.firestore();
};

const getAuth = () => {
  if (!admin.apps.length) admin.initializeApp();
  return admin.auth();
};

// --- SOVEREIGN POLICY ENFORCERS (SSOT) ---
const isUserBusy = (userDoc: admin.firestore.DocumentSnapshot) => !!userDoc.data()?.currentActiveTripId;

const applyUserLock = (t: admin.firestore.Transaction, userRef: admin.firestore.DocumentReference, tripId: string) => {
  t.update(userRef, { 
    currentActiveTripId: tripId, 
    updatedAt: admin.firestore.FieldValue.serverTimestamp() 
  });
};

const releaseUserLock = (t: admin.firestore.Transaction, userRef: admin.firestore.DocumentReference) => {
  t.update(userRef, { 
    currentActiveTripId: null, 
    updatedAt: admin.firestore.FieldValue.serverTimestamp() 
  });
};

/**
 * Protocol 30 Rule 2: The Sovereign Seal (Custom Claims).
 * Ensures roles are verified via auth token ($0 Reads).
 */
const applySovereignSeal = async (userId: string, role: string, context: string) => {
  try {
    await getAuth().setCustomUserClaims(userId, { role });
    logger.info(`[PROTOCOL-30] [${context}] Seal Applied: User ${userId} is now [${role}]`);
  } catch (error) {
    logger.error(`[PROTOCOL-30] [${context}] Critical Seal Failure: ${userId}`, error);
  }
};

/**
 * --- IDENTITY PROTECTORS (The Claims Vacuum) ---
 */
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

/**
 * --- THE SOVEREIGN VACUUM (Automated Cleanup) ---
 */
export const sovereignGhostWatchdog = onSchedule("*/5 * * * *", async () => {
  const db = getDb();
  const threshold = admin.firestore.Timestamp.fromMillis(Date.now() - (15 * 60 * 1000));
  try {
    const ghosts = await db.collection("trips").where("status", "==", "In-Transit").where("updatedAt", "<", threshold).limit(100).get();
    if (ghosts.empty) return;
    const batch = db.batch();
    for (const tDoc of ghosts.docs) {
      batch.update(tDoc.ref, { 
        status: "Cancelled", 
        cancellationReason: "SOV_ERR_GHOST_CARRIER_DETECTED", 
        updatedAt: admin.firestore.FieldValue.serverTimestamp() 
      });
      const carrierId = tDoc.data().carrierId;
      if (carrierId) batch.update(db.collection("users").doc(carrierId), { 
        currentActiveTripId: null, 
        lastGhostViolation: admin.firestore.FieldValue.serverTimestamp() 
      });
    }
    await batch.commit();
    logger.info(`[GHOST_PURGE] Executed ${ghosts.size} ghosts.`);
  } catch (e) { logger.error("[GHOST_CRISIS]", e); }
});

export const sovereignDigitalBurial = onSchedule("0 0 * * *", async () => {
  const db = getDb();
  const threshold = admin.firestore.Timestamp.fromMillis(Date.now() - (30 * 24 * 60 * 60 * 1000));
  try {
    const dead = await db.collection("trips").where("status", "in", ["Completed", "Cancelled"]).where("updatedAt", "<", threshold).limit(500).get();
    if (dead.empty) return;
    const batch = db.batch();
    for (const tDoc of dead.docs) {
      batch.delete(tDoc.ref);
      const offers = await tDoc.ref.collection('offers').get();
      offers.forEach(o => batch.delete(o.ref));
    }
    await batch.commit();
    logger.info(`[DIGITAL_BURIAL] Purged ${dead.size} records.`);
  } catch (e) { logger.error("[BURIAL_CRISIS]", e); }
});

/**
 * --- ATOMIC OPERATIONAL HANDSHAKES (Protected by Claims) ---
 */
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

      // Sovereign Rule: One Active Trip per User
      if (isUserBusy(travelerDoc) || isUserBusy(carrierDoc)) throw new Error('SOV_ERR_ONE_TRIP_RULE');

      t.update(tripRef, { 
        status: 'Pending-Carrier-Confirmation', 
        carrierId, 
        carrierName: offerDoc.data()?.carrierName, 
        acceptedOfferId: offerId, 
        price: offerDoc.data()?.price, 
        currency: offerDoc.data()?.currency, 
        updatedAt: admin.firestore.FieldValue.serverTimestamp() 
      });
      t.update(offerRef, { status: 'Accepted', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
      
      applyUserLock(t, carrierRef, tripId);
      applyUserLock(t, travelerRef, tripId);
      
      return { success: true };
    });
  } catch (error: any) { 
    throw new HttpsError('internal', error.message || 'SOV_ERR_INTERNAL_CRISIS'); 
  }
});

export const acceptBookingSafe = onCall(async (request) => {
    // Protocol 30 Rule 2: Token-based role verification
    if (request.auth?.token.role !== 'carrier') throw new HttpsError('permission-denied', 'SOV_ERR_AUTH_CARRIER_ONLY');
    
    const { bookingId } = request.data;
    const db = getDb();
    try {
        await db.runTransaction(async (t) => {
            const bookingRef = db.collection('bookings').doc(bookingId);
            const bSnap = await t.get(bookingRef);
            if (!bSnap.exists) throw new Error('BOOKING_NOT_FOUND');
            
            const travelerRef = db.collection('users').doc(bSnap.data()?.userId);
            const travelerDoc = await t.get(travelerRef);
            const tripRef = db.collection('trips').doc(bSnap.data()?.tripId);
            const tripDoc = await t.get(tripRef);

            // Seat Guard Policy
            const availableSeats = tripDoc.data()?.availableSeats || 0;
            const requestedSeats = bSnap.data()?.seats || 1;
            if (availableSeats < requestedSeats) throw new Error('SOV_ERR_RESOURCE_EXHAUSTED');

            if (isUserBusy(travelerDoc)) throw new Error('SOV_ERR_TRAVELER_BUSY');

            t.update(bookingRef, { status: 'Pending-Payment', updatedAt: admin.firestore.FieldValue.serverTimestamp() });
            t.update(tripRef, { 
              availableSeats: admin.firestore.FieldValue.increment(-requestedSeats),
              updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });
            applyUserLock(t, travelerRef, bSnap.data()?.tripId);
        });
        return { success: true };
    } catch (error: any) { 
      throw new HttpsError('internal', error.message || 'SOV_ERR_INTERNAL_CRISIS'); 
    }
});