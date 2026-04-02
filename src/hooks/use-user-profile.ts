
"use client";

import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { useUser, useFirebase } from "@/firebase/provider";
import { doc, onSnapshot, getDoc, updateDoc, deleteField, serverTimestamp, type DocumentReference, type DocumentData } from "firebase/firestore";
import { signOut } from "firebase/auth";
import type { UserProfile, Trip, Booking } from "@/lib/data";
import { SOVEREIGN_MASTER_EMAIL } from "@/lib/constants";
import { logVisitorPulse } from "@/lib/analytics";

export type PulseStatus = "BOOTING" | "VISITOR" | "IDENTIFIED" | "STABLE" | "ERR_RUPTURE";
export type SecurityLevel = "MASTER" | "ADMIN" | "STAFF" | "USER";
export type EngagementType = "NONE" | "ACTIVE_TRIP" | "BOOKING" | "INTENT";

/**
 * @hook useUserProfile
 * @description THE REINFORCED SOVEREIGN SENSOR (V6.0 - SCR-954 GENESIS)
 * [SCR-954]: Implemented Visitor Mode. Prevents account bloat by detecting non-action users.
 * Logic: Only initializes full artery if a valid auth pulse exists.
 */
export function useUserProfile() {
  const { user, isUserLoading, userError } = useUser();
  const { firestore, auth } = useFirebase();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [pulseStatus, setPulseStatus] = useState<PulseStatus>("BOOTING");
  const [profileError, setProfileError] = useState<Error | null>(null);

  const [activeEngagement, setActiveEngagement] = useState<{ id: string; data: any } | null>(null);
  const [engagementType, setEngagementType] = useState<EngagementType>("NONE");

  const unsubscribeProfile = useRef<(() => void) | null>(null);
  const unsubscribeEngagement = useRef<(() => void) | null>(null);

  const lastEngagementId = useRef<string | null>(null);
  const lastEngagementType = useRef<EngagementType>("NONE");

  const isMaster = useMemo(() => user?.email?.toLowerCase() === SOVEREIGN_MASTER_EMAIL.toLowerCase(), [user?.email]);

  const securityLevel = useMemo<SecurityLevel>(() => {
    if (isMaster) return "MASTER";
    if (profile?.role === "owner" || profile?.role === "admin" || profile?.isAdmin) return "ADMIN";
    if (["operations_manager", "support", "developer"].includes(profile?.role || "")) return "STAFF";
    return "USER";
  }, [isMaster, profile?.role, profile?.isAdmin]);

  const userProfileRef = useMemo<DocumentReference<DocumentData> | null>(() => {
    if (user?.uid && firestore) return doc(firestore, "users", user.uid);
    return null;
  }, [user?.uid, !!firestore]);

  const checkPermission = useCallback(
    (permissionKey: string): boolean => {
      if (securityLevel === "MASTER") return true;
      if (!profile) return false;
      if (profile.role === "owner") return true;
      return !!(profile?.permissions as any)?.[permissionKey];
    },
    [profile, securityLevel],
  );

  const startEngagementPulse = useCallback(
    (id: string, type: EngagementType) => {
      if (id === lastEngagementId.current && type === lastEngagementType.current) return;

      if (unsubscribeEngagement.current) unsubscribeEngagement.current();

      lastEngagementId.current = id;
      lastEngagementType.current = type;

      if (!firestore || !id) {
        setActiveEngagement(null);
        setEngagementType("NONE");
        return;
      }

      const collectionName = type === "ACTIVE_TRIP" || type === "INTENT" ? "trips" : "bookings";
      const docRef = doc(firestore, collectionName, id);

      unsubscribeEngagement.current = onSnapshot(
        docRef,
        (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            const isStale = data.status === "Completed" || data.status === "Cancelled" || data.status === "Rejected";

            if (isStale) {
              setActiveEngagement(null);
              setEngagementType("NONE");
              lastEngagementId.current = null;
              lastEngagementType.current = "NONE";

              if (firestore && userProfileRef) {
                const fieldToDelete =
                  type === "BOOKING"
                    ? "activeBookingId"
                    : type === "INTENT"
                      ? "activeIntentId"
                      : type === "ACTIVE_TRIP"
                        ? "currentActiveTripId"
                        : null;
                if (fieldToDelete) {
                  updateDoc(userProfileRef, {
                    [fieldToDelete]: deleteField(),
                    updatedAt: serverTimestamp(),
                  }).catch(() => {});
                }
              }
            } else {
              setActiveEngagement({ id: snap.id, data: data });
              setEngagementType(type);
            }
          } else {
            setActiveEngagement(null);
            setEngagementType("NONE");
            lastEngagementId.current = null;
            lastEngagementType.current = "NONE";
          }
        },
        (err) => {
          console.warn(`[Engagement Pulse] Rupture for ${id}:`, err.message);
        },
      );
    },
    [firestore, userProfileRef],
  );

  useEffect(() => {
    if (unsubscribeProfile.current) unsubscribeProfile.current();

    if (isUserLoading) {
      setPulseStatus("BOOTING");
      return;
    }

    if (!user) {
      // [SCR-954] Visitor Pulse: Log visit without creating account bloat
      logVisitorPulse();
      setProfile(null);
      setPulseStatus("VISITOR");
      setActiveEngagement(null);
      setEngagementType("NONE");
      return;
    }

    setPulseStatus("IDENTIFIED");

    unsubscribeProfile.current = onSnapshot(
      userProfileRef!,
      async (docSnapshot) => {
        if (docSnapshot.exists()) {
          const data = docSnapshot.data() as UserProfile;

          if (data.isDeactivated) {
            signOut(auth).then(() => {
              document.cookie = `__session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict; Secure`;
              if (typeof window !== "undefined") window.location.href = "/login";
            });
            return;
          }

          setProfile({ ...data, id: docSnapshot.id } as UserProfile);

          if (data.currentActiveTripId) {
            startEngagementPulse(data.currentActiveTripId, "ACTIVE_TRIP");
          } else if (data.activeBookingId) {
            const bookingId = data.activeBookingId;
            try {
              const bookingSnap = await getDoc(doc(firestore!, "bookings", bookingId));
              const isStaleBooking = !bookingSnap.exists() || ["Completed", "Cancelled", "Rejected"].includes(bookingSnap.data()?.status);

              if (isStaleBooking) {
                await updateDoc(userProfileRef!, {
                  activeBookingId: deleteField(),
                  updatedAt: serverTimestamp(),
                }).catch(() => {});

                if (data.activeIntentId) {
                  startEngagementPulse(data.activeIntentId, "INTENT");
                }
              } else {
                startEngagementPulse(bookingId, "BOOKING");
              }
            } catch {
              startEngagementPulse(bookingId, "BOOKING");
            }
          } else if (data.activeIntentId) {
            startEngagementPulse(data.activeIntentId, "INTENT");
          } else {
            setActiveEngagement(null);
            setEngagementType("NONE");
          }

          setPulseStatus("STABLE");
        } else {
          setProfile(null);
          setPulseStatus("STABLE");
        }
      },
      (error) => {
        console.warn("[Pulse Artery] Rupture detected:", error.message);
        setProfileError(error);
        setPulseStatus("ERR_RUPTURE");
      },
    );

    return () => {
      if (unsubscribeProfile.current) unsubscribeProfile.current();
      if (unsubscribeEngagement.current) unsubscribeEngagement.current();
    };
  }, [userProfileRef, isUserLoading, user, auth, startEngagementPulse, firestore]);

  return {
    user,
    profile,
    pulseStatus,
    securityLevel,
    isMaster,
    isLoading: pulseStatus === "BOOTING" || pulseStatus === "IDENTIFIED",
    isVisitor: pulseStatus === "VISITOR",
    isEngaged: engagementType !== "NONE",
    engagementType,
    activeEngagement,
    error: userError || profileError,
    userProfileRef,
    checkPermission,
  };
}
