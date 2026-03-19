"use client";

import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { useUser, useFirebase } from "@/firebase/provider";
import { doc, onSnapshot, type DocumentReference, type DocumentData } from "firebase/firestore";
import { signOut } from "firebase/auth";
import type { UserProfile, Trip, Booking } from "@/lib/data";
import { SOVEREIGN_MASTER_EMAIL } from "@/lib/constants";

export type PulseStatus = "BOOTING" | "ANONYMOUS" | "IDENTIFIED" | "STABLE" | "ERR_RUPTURE";
export type SecurityLevel = "MASTER" | "ADMIN" | "STAFF" | "USER";
export type EngagementType = "NONE" | "ACTIVE_TRIP" | "BOOKING" | "INTENT";

/**
 * @hook useUserProfile
 * @description THE REINFORCED SECURITY & ENGAGEMENT REACTOR (DIAMOND STERILIZED - SC-806 V5.6)
 * [SC-806 V5.6]: Injected "Pulse Guard" to eradicate Network Chattiness.
 * Prevents redundant listener restarts when metadata changes but ID remains constant.
 * Protocol 16: Sterilized. Protocol 30: Dictatorship of the Token.
 * Protocol 88: Zero-Waste (Chattiness Eradication).
 */
export function useUserProfile() {
  const { user, isUserLoading, userError } = useUser();
  const { firestore, auth } = useFirebase();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [pulseStatus, setPulseStatus] = useState<PulseStatus>("BOOTING");
  const [profileError, setProfileError] = useState<Error | null>(null);

  // Engagement State (The Heart of Truth)
  const [activeEngagement, setActiveEngagement] = useState<{ id: string; data: any } | null>(null);
  const [engagementType, setEngagementType] = useState<EngagementType>("NONE");

  const unsubscribeProfile = useRef<(() => void) | null>(null);
  const unsubscribeEngagement = useRef<(() => void) | null>(null);

  // [PROTOCOL 88]: Pulse Guard Refs to prevent redundant listener restarts
  const lastEngagementId = useRef<string | null>(null);
  const lastEngagementType = useRef<EngagementType>("NONE");

  // [PROTOCOL 30]: Authority Sensor with Centralized Master DNA
  const isMaster = useMemo(() => user?.email?.toLowerCase() === SOVEREIGN_MASTER_EMAIL.toLowerCase(), [user?.email]);

  const securityLevel = useMemo<SecurityLevel>(() => {
    if (isMaster) return "MASTER";
    if (profile?.role === "owner" || profile?.role === "admin" || profile?.isAdmin) return "ADMIN";
    if (["operations_manager", "support", "developer"].includes(profile?.role || "")) return "STAFF";
    return "USER";
  }, [isMaster, profile?.role, profile?.isAdmin]);

  // [PROTOCOL 88]: Stable Arterial Reference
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

  // --- 🛰️ THE ENGAGEMENT REACTOR WITH PULSE GUARD ---
  const startEngagementPulse = useCallback(
    (id: string, type: EngagementType) => {
      // [SC-806 V5.6] PULSE GUARD: If ID and Type haven't changed, silence the network call.
      if (id === lastEngagementId.current && type === lastEngagementType.current) return;

      if (unsubscribeEngagement.current) unsubscribeEngagement.current();

      // Update tracking markers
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

            // [SC-806 V5.4] FORENSIC HEALTH CHECK: Auto-sever engagement if status is terminal
            const isStale = data.status === "Completed" || data.status === "Cancelled" || data.status === "Rejected";

            if (isStale) {
              setActiveEngagement(null);
              setEngagementType("NONE");
              // Reset markers to allow re-engagement later
              lastEngagementId.current = null;
              lastEngagementType.current = "NONE";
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
    [firestore],
  );

  useEffect(() => {
    if (unsubscribeProfile.current) unsubscribeProfile.current();

    if (isUserLoading) {
      setPulseStatus("BOOTING");
      return;
    }

    if (!user) {
      setProfile(null);
      setPulseStatus("ANONYMOUS");
      setActiveEngagement(null);
      setEngagementType("NONE");
      lastEngagementId.current = null;
      lastEngagementType.current = "NONE";
      return;
    }

    setPulseStatus("IDENTIFIED");

    unsubscribeProfile.current = onSnapshot(
      userProfileRef!,
      (docSnapshot) => {
        if (docSnapshot.exists()) {
          const data = docSnapshot.data() as UserProfile;

          if (data.isDeactivated) {
            signOut(auth).then(() => {
              document.cookie = `__session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict; Secure`;
              if (typeof window !== "undefined") window.location.href = "/login";
            });
            return;
          }

          // setProfile({ id: docSnapshot.id, ...data });
          setProfile({ ...data, id: docSnapshot.id } as UserProfile);
          // ✅ أضف هنا
          // console.log("[Profile] user uid:", user?.uid);
          // console.log("[Profile] providerData:", user?.providerData);
          // console.log("[Profile] activeIntentId:", (data as any).activeIntentId);
          // console.log("[Profile] activeBookingId:", (data as any).activeBookingId);
          // console.log("[Profile] currentActiveTripId:", data.currentActiveTripId);
          // [SC-806] REACTIVE TRUTH: Trigger engagement sync based on profile pointers
          // if (data.currentActiveTripId) {
          //   startEngagementPulse(data.currentActiveTripId, "ACTIVE_TRIP");
          // } else if ((data as any).activeBookingId) {
          //   startEngagementPulse((data as any).activeBookingId, "BOOKING");
          // } else if ((data as any).activeIntentId) {
          //   startEngagementPulse((data as any).activeIntentId, "INTENT");
          // }
          if (data.currentActiveTripId) {
            startEngagementPulse(data.currentActiveTripId, "ACTIVE_TRIP");
          } else if ((data as any).activeIntentId) {
            startEngagementPulse((data as any).activeIntentId, "INTENT"); // ✅ أولوية أعلى
          } else if ((data as any).activeBookingId) {
            startEngagementPulse((data as any).activeBookingId, "BOOKING");
          } else {
            // No engagement pointers found, clean up if needed
            if (lastEngagementId.current) {
              setActiveEngagement(null);
              setEngagementType("NONE");
              lastEngagementId.current = null;
              lastEngagementType.current = "NONE";
              if (unsubscribeEngagement.current) unsubscribeEngagement.current();
            }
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
  }, [userProfileRef, isUserLoading, user, auth, startEngagementPulse]);

  return {
    user,
    profile,
    pulseStatus,
    securityLevel,
    isMaster,
    isLoading: pulseStatus === "BOOTING" || pulseStatus === "IDENTIFIED",
    isEngaged: engagementType !== "NONE",
    engagementType,
    activeEngagement,
    error: userError || profileError,
    userProfileRef,
    checkPermission,
  };
}
