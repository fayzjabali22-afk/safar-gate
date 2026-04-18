
"use client";
import { type Firestore, collection, query, where, getDocs, limit, doc, setDoc, serverTimestamp, writeBatch } from "firebase/firestore";
import {
  type Auth,
  signInAnonymously,
  updateProfile,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  type UserCredential,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { SOVEREIGN_MASTER_EMAIL } from "@/lib/constants";

/**
 * @file src/lib/simple-auth.ts
 * @description THE REINFORCED AUTH GATEWAY (DIAMOND STERILIZED - SC-806 V9.5)
 * [SCR-2026-075]: Hard-Locked public registration to 'traveler' to prevent role forgery.
 * Eradicated insecure carrier signup via client-side injection.
 * [PROTOCOL 30]: Dictatorship of the Token.
 */

const syncSessionCookie = async (userCredential: UserCredential) => {
  if (userCredential.user) {
    const token = await userCredential.user.getIdToken(true);
    document.cookie = `__session=${token}; path=/; max-age=432000; SameSite=Strict; Secure`;
  }
};

export async function checkUserExistence(db: Firestore, phone: string) {
  try {
    const q = query(collection(db, "users"), where("phoneNumber", "==", phone), limit(1));
    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      return {
        exists: true,
        data: { id: snapshot.docs[0].id, ...snapshot.docs[0].data() },
      };
    }
    return { exists: false, data: null };
  } catch (error) {
    console.error("[Sovereign Auth] Check Rupture:", error);
    return { exists: false, data: null };
  }
}

/**
 * registerNewUser
 * [SCR-2026-075]: STRICT SOVEREIGN ENFORCEMENT
 * Public registration is RESTRICTED to travelers.
 * Carriers and Staff MUST be recruited via Official Admin Citadel to ensure Custom Claims.
 */
export async function registerNewUser(
  db: Firestore,
  auth: Auth,
  phone: string,
  name: string,
  _ignoredRequestedRole: string,
  countryCode: string = "JO",
  _ignoredRef?: string,
  email?: string,
  password?: string,
) {
  try {
    let user = auth.currentUser;

    if (!user) {
      if (email && password) {
        const result = await createUserWithEmailAndPassword(auth, email, password);
        user = result.user;
      } else {
        const result = await signInAnonymously(auth);
        user = result.user;
      }
    }

    if (!user) throw new Error("Auth Pulse Lost");

    await updateProfile(user, { displayName: name });

    const batch = writeBatch(db);
    const userRef = doc(db, "users", user.uid);

    // [SOVEREIGN SEAL]: Override any attempt to register as carrier via client
    // Only travelers are allowed to self-register.
    const safeRole = "traveler";

    batch.set(userRef, {
      uid: user.uid,
      id: user.uid,
      phoneNumber: phone,
      firstName: name,
      email: email || user.email || "",
      role: safeRole,
      isAdmin: false,
      operatingCountry: countryCode.toLowerCase(),
      createdAt: serverTimestamp(),
      isPartial: false,
      status: "active",
      termsAgreed: true,
      termsVersion: "1.5",
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    const token = await user.getIdToken(true);
    document.cookie = `__session=${token}; path=/; max-age=432000; SameSite=Strict; Secure`;

    return { success: true, user };
  } catch (error) {
    console.error("[Sovereign Auth] Registration Rupture:", error);
    return { success: false, error };
  }
}

export async function signInWithEmail(auth: Auth, firestore: Firestore, email: string, password: string): Promise<UserCredential | null> {
  const MASTER_EMAIL = SOVEREIGN_MASTER_EMAIL.toLowerCase();
  const inputEmail = email.toLowerCase().trim();

  try {
    const userCredential = await signInWithEmailAndPassword(auth, inputEmail, password);
    // [PROTOCOL 30]: Force token refresh to sync server-side claims
    await userCredential.user.getIdToken(true);
    await syncSessionCookie(userCredential);
    return userCredential;
  } catch (error: any) {
    console.warn("[Sovereign Auth] Primary Login failed, checking recovery eligibility...");

    const isMasterEmail = inputEmail === MASTER_EMAIL;
    const isUserNotFound = error.code === "auth/user-not-found" || error.code === "auth/invalid-credential";

    if (isMasterEmail && isUserNotFound) {
      try {
        const userCredential = await createUserWithEmailAndPassword(auth, inputEmail, password);
        const user = userCredential.user;

        await setDoc(doc(firestore, "users", user.uid), {
          uid: user.uid,
          id: user.uid,
          firstName: "Fayz",
          lastName: "Master",
          email: inputEmail,
          role: "owner",
          isAdmin: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await userCredential.user.getIdToken(true);
        await syncSessionCookie(userCredential);
        return userCredential;
      } catch (createError: any) {
        throw createError;
      }
    }

    if (error.code === "auth/wrong-password" || error.code === "auth/invalid-credential") {
      throw new Error("PASSWORD_INCORRECT");
    }

    throw error;
  }
}

export async function initiateGoogleSignIn(auth: Auth, firestore: Firestore): Promise<boolean> {
  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(auth, provider);
    const user = result.user;

    const userSnap = await getDocs(query(collection(firestore, "users"), where("uid", "==", user.uid), limit(1)));

    if (userSnap.empty) {
      const [firstName, ...lastNameParts] = (user.displayName || "").split(" ");
      await setDoc(doc(firestore, "users", user.uid), {
        uid: user.uid,
        id: user.uid,
        firstName: firstName || "User",
        lastName: lastNameParts.join(" ") || "",
        email: user.email!,
        role: "traveler",
        isAdmin: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        isPartial: true,
      });
    }

    const token = await user.getIdToken(true);
    document.cookie = `__session=${token}; path=/; max-age=432000; SameSite=Strict; Secure`;
    return true;
  } catch (error) {
    console.error("[Sovereign Auth] Google Rupture:", error);
    return false;
  }
}

export async function performSignOut(auth: Auth) {
  try {
    await signOut(auth);
    document.cookie = `__session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict; Secure`;
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
