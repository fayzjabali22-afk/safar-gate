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
import { toast } from '@/hooks/use-toast';
import type { UserProfile } from '@/lib/data';

/**
 * @file src/lib/simple-auth.ts
 * @description THE STERILIZED AUTH GATEWAY (PROTOCOL 16 - SC-533)
 * All test bypasses and ghost logic have been purged.
 */

/**
 * 1. الرادار السحابي (Unified Search)
 * يبحث عن المستخدم في السجل الرسمي حصراً.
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

/**
 * 2. التسجيل السيادي (Execution)
 */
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
      status: 'active'
    });

    return { success: true, user };
  } catch (error) {
    return { success: false, error };
  }
}

export async function signInWithEmail(auth: Auth, firestore: Firestore, email: string, password: string): Promise<UserCredential | null> {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return userCredential;
  } catch (error: any) {
    if (error.code === 'auth/user-not-found') {
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            const [firstName] = email.split('@');

            const userRef = doc(firestore, 'users', user.uid);
            await setDoc(userRef, {
                uid: user.uid,
                firstName: firstName,
                lastName: 'Owner',
                email: email,
                role: 'owner',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            });
            
            return userCredential;
        } catch (creationError: any) {
            return null;
        }
    }
    return null;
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
        firstName: firstName || '',
        lastName: lastNameParts.join(' '),
        email: user.email!,
        phoneNumber: user.phoneNumber || '',
        role: 'traveler',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    return true;
  } catch (error: any) {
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
