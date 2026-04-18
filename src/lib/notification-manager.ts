
"use client";
import { getMessaging, getToken, onMessage } from "firebase/messaging";
import { getApp } from "firebase/app";
import { doc, updateDoc, arrayUnion, serverTimestamp } from "firebase/firestore";
import type { Firestore } from "firebase/firestore";
import type { User } from "firebase/auth";
import { toast } from "@/hooks/use-toast";
import React from "react";

/**
 * @file src/lib/notification-manager.ts
 * @description THE REINFORCED NOTIFICATION ENGINE (V3.1 - SCR-109)
 * [SCR-109]: Injected explicit Token logging for "Echo Maneuver" testing.
 * [P30]: Strict FCM Token registration in user document.
 */

export const setupNotifications = async (firestore: Firestore, user: User) => {
  if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("Notification" in window)) {
    console.warn("[Safar-Gate Notif] Environment does not support Push pulses.");
    return;
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    const app = getApp();
    const messaging = getMessaging(app);

    // [iOS BRIDGE]: Requesting permission explicitly
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      console.log("[Safar-Gate Notif] Permission denied by user.");
      return;
    }

    const currentToken = await getToken(messaging, {
      vapidKey: "BJEZ0yGvX3Jz1F2s5r7eYJ3Xz9J2Yc6kZ8fQ1vA0wS9nC3bH4lG5jK8dF7gT6hR1oP9iU7eW6xZ_0",
      serviceWorkerRegistration: registration,
    });

    if (currentToken) {
      // [SCR-109]: THE ECHO KEY - Print token for Owner testing
      console.log("%c[SOVEREIGN_ECHO_PULSE] Target Token Found:", "color: #beae77; font-weight: bold; font-size: 12px;");
      console.log(currentToken);

      const userDocRef = doc(firestore, "users", user.uid);
      // [PROTOCOL 88]: Atomic Token Injection
      await updateDoc(userDocRef, {
        fcmTokens: arrayUnion(currentToken),
        lastTokenUpdate: serverTimestamp(),
      }).catch((err) => {
        console.warn(`[Safar-Gate Notif] Token registry pulse failed:`, err.message);
      });

      console.log("[Safar-Gate Notif] Digital Seal (FCM Token) synchronized.");
    }

    // [FOREGROUND LISTENER]:
    onMessage(messaging, (payload) => {
      const isSovereign = payload.data?.isSovereign === "true" || payload.data?.type === "SOVEREIGN";

      toast({
        title: isSovereign ? "🏛️ بلاغ سيادي رسمي" : payload.notification?.title || "إشعار",
        description: payload.notification?.body,
        duration: isSovereign ? Infinity : 6000,
      });
    });
  } catch (error) {
    console.warn("[Safar-Gate Notif] System setup rupture:", error);
  }
};
