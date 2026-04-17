"use client";

import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { useUser, useFirebase } from "@/firebase/provider";
import { doc, onSnapshot, updateDoc, deleteField, serverTimestamp, type DocumentReference, type DocumentData } from "firebase/firestore";
import { signOut } from "firebase/auth";
import type { UserProfile } from "@/lib/data";
import { SOVEREIGN_MASTER_EMAIL } from "@/lib/constants";
import { logVisitorPulse } from "@/lib/analytics";

/**
 * @hook useUserProfile
 * @description THE REINFORCED SOVEREIGN SENSOR (V7.0 - ARCHITECTURAL HARDENING)
 * [SCR-074]: Total stabilization of the engagement reactor.
 */

export type PulseStatus = "BOOTING" | "VISITOR" | "IDENTIFIED" | "STABLE" | "ERR_RUPTURE";
export type SecurityLevel = "MASTER" | "ADMIN" | "STAFF" | "USER";
export type EngagementType = "NONE" | "ACTIVE_TRIP" | "BOOKING" | "INTENT";

export function useUserProfile() {
  const { user, isUserLoading, userError } = useUser();
  const { firestore, auth } = useFirebase();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [pulseStatus, setPulseStatus] = useState<PulseStatus>("BOOTING");
  const [profileError, setError] = useState<Error | null>(null);

  const [activeEngagement, setActiveEngagement] = useState<{ id: string; data: any } | null>(null);
  const [engagementType, setEngagementType] = useState<EngagementType>("NONE");

  const unsubProfile = useRef<(() => void) | null>(null);
  const unsubEngagement = useRef<(() => void) | null>(null);

  const lastId = useRef<string | null>(null);
  const lastType = useRef<EngagementType>("NONE");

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
    (key: string): boolean => {
      if (securityLevel === "MASTER") return true;
      if (!profile) return false;
      if (profile.role === "owner") return true;
      return !!profile?.permissions?.[key];
    },
    [profile, securityLevel],
  );

  const startEngagementPulse = useCallback(
    (id: string, type: EngagementType) => {
      if (id === lastId.current && type === lastType.current) return;

      if (unsubEngagement.current) unsubEngagement.current();
      lastId.current = id;
      lastType.current = type;

      if (!firestore || !id) {
        setActiveEngagement(null);
        setEngagementType("NONE");
        return;
      }

      const collectionName = type === "ACTIVE_TRIP" || type === "INTENT" ? "trips" : "bookings";
      unsubEngagement.current = onSnapshot(doc(firestore, collectionName, id), (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          const isStale = ["Completed", "Cancelled", "Rejected"].includes(data.status);

          if (isStale) {
            setActiveEngagement(null);
            setEngagementType("NONE");
            if (userProfileRef) {
                const field = type === "BOOKING" ? "activeBookingId" : type === "INTENT" ? "activeIntentId" : "currentActiveTripId";
                updateDoc(userProfileRef, { [field]: deleteField(), updatedAt: serverTimestamp() }).catch(() => {});
            }
          } else {
            setActiveEngagement({ id: snap.id, data });
            setEngagementType(type);
          }
        } else {
          setActiveEngagement(null);
          setEngagementType("NONE");
        }
      });
    },
    [firestore, userProfileRef],
  );

  useEffect(() => {
    if (unsubProfile.current) unsubProfile.current();

    if (isUserLoading) {
      setPulseStatus("BOOTING");
      return;
    }

    if (!user) {
      logVisitorPulse();
      setProfile(null);
      setPulseStatus("VISITOR");
      setActiveEngagement(null);
      setEngagementType("NONE");
      return;
    }

    if (!userProfileRef) return;

    setPulseStatus("IDENTIFIED");

    unsubProfile.current = onSnapshot(userProfileRef, async (snap) => {
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          if (data.isDeactivated) {
            signOut(auth).then(() => {
              document.cookie = `__session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict; Secure`;
              window.location.href = "/login";
            });
            return;
          }

          setProfile({ ...data, id: snap.id });

          if (data.currentActiveTripId) startEngagementPulse(data.currentActiveTripId, "ACTIVE_TRIP");
          else if (data.activeBookingId) startEngagementPulse(data.activeBookingId, "BOOKING");
          else if (data.activeIntentId) startEngagementPulse(data.activeIntentId, "INTENT");
          else {
            setActiveEngagement(null);
            setEngagementType("NONE");
            lastId.current = null;
            lastType.current = "NONE";
          }
          setPulseStatus("STABLE");
        } else {
          setProfile(null);
          setPulseStatus("STABLE");
        }
      },
      (err) => {
        console.error("[Profile Reactor] Rupture:", err.message);
        setError(err);
        setPulseStatus("ERR_RUPTURE");
      },
    );

    return () => {
      if (unsubProfile.current) unsubProfile.current();
      if (unsubEngagement.current) unsubEngagement.current();
    };
  }, [userProfileRef, isUserLoading, user, auth, startEngagementPulse]);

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
