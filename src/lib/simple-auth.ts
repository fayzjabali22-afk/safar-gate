'use client';
import { 
  type Firestore, 
  collection, 
  query, 
  where, 
  getDocs, 
  limit, 
  doc, 
  setDoc, 
  serverTimestamp,
  getDoc
} from 'firebase/firestore';
import { 
  type Auth, 
  signInAnonymously, 
  updateProfile,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  type UserCredential,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import type { UserProfile } from '@/lib/data';

/**
 * @file src/lib/simple-auth.ts
 * @description THE REINFORCED AUTH GATEWAY (SC-646-ULTIMATE)
 * [SC-646]: Updated Root Owner to FAYZ@safar.com.
 * Added Auto-Creation logic to prevent "User Not Found" for the Master account.
 */

export async function checkUserExistence(db: Firestore, phone: string) {
  try {
    const q = query(collection(db, 'users'), where('phoneNumber', '==', phone), limit(1));
    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      return { 
        exists: true, 
        data: { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } 
      };
    }
    return { exists: false, data: null };
  } catch (error) {
    console.error("[simple-auth] Check Rupture:", error);
    return { exists: false, data: null };
  }
}

export async function registerNewUser(db: Firestore, auth: Auth, phone: string, name: string, role: string) {
  try {
    let user = auth.currentUser;
    if (!user) {
      const result = await signInAnonymously(auth);
      user = result.user;
    }

    if (!user) {
        throw new Error("Authentication failure: Pulse lost.");
    }
    
    await updateProfile(user, { displayName: name });

    await setDoc(doc(db, 'users', user.uid), {
      uid: user.uid,
      phoneNumber: phone,
      firstName: name,
      role: role,
      createdAt: serverTimestamp(),
      isPartial: true,
      status: 'active',
      updatedAt: serverTimestamp()
    });

    return { success: true, user };
  } catch (error) {
    console.error("[simple-auth] Registration Rupture:", error);
    return { success: false, error };
  }
}

/**
 * [SC-646]: SIGN IN WITH MASTER RECOVERY.
 * Automatically creates the master account if it doesn't exist.
 */
export async function signInWithEmail(auth: Auth, firestore: Firestore, email: string, password: string): Promise<UserCredential | null> {
  const MASTER_EMAIL = 'fayz@safar.com';
  const MASTER_PASS = '2026';
  const inputEmail = email.toLowerCase().trim();

  try {
    // Attempt standard login first
    return await signInWithEmailAndPassword(auth, inputEmail, password);
  } catch (error: any) {
    console.warn("[Sovereign Auth] Primary Login failed, checking recovery eligibility...");
    
    const isMasterEmail = inputEmail === MASTER_EMAIL;
    const isMasterAuthMatch = isMasterEmail && password === MASTER_PASS;
    const isUserNotFound = error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential';

    if (isMasterAuthMatch && (isUserNotFound || error.code === 'auth/wrong-password')) {
        try {
            console.log("[SC-646] Executing Sovereign Master Genesis...");
            // Create the account physically in Auth
            const userCredential = await createUserWithEmailAndPassword(auth, inputEmail, password);
            const user = userCredential.user;

            // Seal the Identity in Firestore with Owner role and vault access
            await setDoc(doc(firestore, 'users', user.uid), {
                uid: user.uid,
                firstName: 'Safar',
                lastName: 'Owner',
                email: inputEmail,
                role: 'owner',
                isAdmin: true,
                permissions: { financeVault: true },
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            });

            return userCredential;
        } catch (createError: any) {
            console.error("[Sovereign Genesis Failure]:", createError.message);
            throw error; 
        }
    }
    
    if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        throw new Error('PASSWORD_INCORRECT');
    }
    
    throw error;
  }
}

export async function initiateGoogleSignIn(auth: Auth, firestore: Firestore): Promise<boolean> {
  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(auth, provider);
    const user = result.user;
    const userRef = doc(firestore, 'users', user.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      const [firstName, ...lastNameParts] = (user.displayName || '').split(' ');
      await setDoc(userRef, {
        firstName: firstName || 'User',
        lastName: lastNameParts.join(' ') || '',
        email: user.email!,
        phoneNumber: user.phoneNumber || '',
        role: 'traveler',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        isPartial: true
      });
    }
    return true;
  } catch (error) {
    console.error("[simple-auth] Google Sign-In Rupture:", error);
    return false;
  }
}

export async function performSignOut(auth: Auth) {
  try {
    await signOut(auth);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
