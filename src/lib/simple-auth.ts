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
 * [SC-646]: Updated Root Owner to FAYZ@safar.com with Sovereign Immunity.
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
 * [SC-646]: Enhanced sign-in with Root Master FAYZ@safar.com recovery.
 */
export async function signInWithEmail(auth: Auth, firestore: Firestore, email: string, password: string): Promise<UserCredential | null> {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Ensure Root Owner document always exists and has the correct role
    if (email === 'FAYZ@safar.com') {
        await setDoc(doc(firestore, 'users', user.uid), {
            uid: user.uid,
            firstName: 'Safar',
            lastName: 'Owner',
            email: email,
            role: 'owner',
            isAdmin: true,
            updatedAt: serverTimestamp()
        }, { merge: true });
    }

    return userCredential;
  } catch (error: any) {
    console.warn("[Sovereign Auth] Login attempt failed:", error.code);
    
    const isMasterEmail = email === 'FAYZ@safar.com';
    const isUserNotFound = error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential' || error.code === 'auth/user-disabled';

    // MASTER AUTO-RECOVERY PROTOCOL [SC-646]
    if (isMasterEmail && (isUserNotFound || error.code === 'auth/wrong-password')) {
        try {
            console.log("[SC-646] Executing Master Recovery...");
            // Force create/update master account with the requested password if it matches the decree
            if (password === '2026') {
                const userCredential = await createUserWithEmailAndPassword(auth, email, password);
                const user = userCredential.user;
                await setDoc(doc(firestore, 'users', user.uid), {
                    uid: user.uid,
                    firstName: 'Safar',
                    lastName: 'Owner',
                    email: email,
                    role: 'owner',
                    isAdmin: true,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                });
                return userCredential;
            }
        } catch (createError: any) {
            // If already exists but password was wrong, and we reached here, just re-throw or handle
            if (createError.code === 'auth/email-already-in-use') {
                // If it exists but failed login above, it means the password provided doesn't match the one in DB
                throw new Error('PASSWORD_INCORRECT');
            }
            throw createError;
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
