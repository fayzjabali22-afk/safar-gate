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
 * @description THE REINFORCED AUTH GATEWAY (DIAMOND STERILIZED - V9.6)
 * [PROTOCOL 30]: Dictatorship of the Token.
 * [SCR-2026-086]: Multi-Portal Support - Carriers are sandboxed as 'pending_approval'.
 * [PROTOCOL 20]: Forensic reporting of DB failures in existence check.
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
    // [PROTOCOL 20]: Explicit criminal reporting of DB failures
    console.error("[Sovereign Auth] Database Connection Rupture:", error);
    throw new Error("DATABASE_CONNECTION_FAILED");
  }
}

/**
 * registerNewUser
 * [SOVEREIGN MULTI-PORTAL LOGIC]: Travelers are active immediately. 
 * Carriers are sandboxed as 'pending_approval' for Admin vetting.
 */
export async function registerNewUser(
  db: Firestore,
  auth: Auth,
  phone: string,
  name: string,
  requestedRole: string,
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

    // [SOVEREIGN SEAL]: Smart Role Assignment with Sandbox Guard
    const safeRole = requestedRole?.toLowerCase() === "carrier" ? "carrier" : "traveler";
    
    // Travelers get instant access. Carriers must be vetted by Admin (Constitutional Requirement).
    const initialStatus = safeRole === "carrier" ? "pending_approval" : "active";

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
      status: initialStatus, 
      termsAgreed: true,
      termsVersion: "1.5",
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    // Ensure session is synchronized for Middleware boundary
    await syncSessionCookie({ user } as UserCredential);

    return { success: true, user, role: safeRole, status: initialStatus };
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
    // [PROTOCOL 30]: Force token refresh to capture latest administrative claims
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
          status: "active",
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
        status: "active",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        isPartial: true,
      });
    }

    await syncSessionCookie(result);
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