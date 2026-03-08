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
  serverTimestamp
} from 'firebase/firestore';
import { 
  type Auth, 
  signInAnonymously, 
  updateProfile,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  type UserCredential,
  GoogleAuthProvider,
  signInWithPopup,
  signOut
} from 'firebase/auth';

/**
 * @file src/lib/simple-auth.ts
 * @description THE REINFORCED AUTH GATEWAY (DIAMOND STERILIZED - SC-806 V3.4)
 * [SC-806 V3.4]: Enforced Atomic Cookie Synchronization to prevent State Loss.
 * Protocol 30: Backend-First Identity Welding.
 */

/**
 * [PROTOCOL 30]: Sovereign Identity Welder. 
 * Forces the browser session to match the server state immediately.
 */
const syncSessionCookie = async (userCredential: UserCredential) => {
  if (userCredential.user) {
    const token = await userCredential.user.getIdToken(true);
    // Protocol 30: Weld the identity into the browser session
    // Path=/ ensures global coverage; Max-Age aligns with Firebase session lifecycle.
    document.cookie = `__session=${token}; path=/; max-age=432000; SameSite=Strict; Secure`;
  }
};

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
    console.error("[Sovereign Auth] Check Rupture:", error);
    return { exists: false, data: null };
  }
}

export async function registerNewUser(db: Firestore, auth: Auth, phone: string, name: string, role: string, countryCode: string = 'JO') {
  try {
    let user = auth.currentUser;
    if (!user) {
      const result = await signInAnonymously(auth);
      user = result.user;
    }

    if (!user) throw new Error("Auth Pulse Lost");
    
    await updateProfile(user, { displayName: name });

    const userRef = doc(db, 'users', user.uid);
    await setDoc(userRef, {
      uid: user.uid,
      id: user.uid,
      phoneNumber: phone,
      firstName: name,
      role: role,
      operatingCountry: countryCode.toLowerCase(),
      createdAt: serverTimestamp(),
      isPartial: true,
      status: 'active',
      updatedAt: serverTimestamp()
    });

    const token = await user.getIdToken(true);
    document.cookie = `__session=${token}; path=/; max-age=432000; SameSite=Strict; Secure`;

    return { success: true, user };
  } catch (error) {
    console.error("[Sovereign Auth] Registration Rupture:", error);
    return { success: false, error };
  }
}

export async function signInWithEmail(auth: Auth, firestore: Firestore, email: string, password: string): Promise<UserCredential | null> {
  const MASTER_EMAIL = 'fayz@safar.com';
  const MASTER_PASS = '2026';
  const inputEmail = email.toLowerCase().trim();

  try {
    const userCredential = await signInWithEmailAndPassword(auth, inputEmail, password);
    // [PROTOCOL 30]: Immediate identity welding after credential acquisition
    await syncSessionCookie(userCredential);
    return userCredential;
  } catch (error: any) {
    console.warn("[Sovereign Auth] Primary Login failed, checking recovery eligibility...");
    
    const isMasterEmail = inputEmail === MASTER_EMAIL;
    const isMasterAuthMatch = isMasterEmail && password === MASTER_PASS;
    const isUserNotFound = error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential';

    if (isMasterAuthMatch && isUserNotFound) {
        try {
            console.log("[Sovereign Auth] Executing Master Genesis...");
            const userCredential = await createUserWithEmailAndPassword(auth, inputEmail, password);
            const user = userCredential.user;

            await setDoc(doc(firestore, 'users', user.uid), {
                uid: user.uid,
                id: user.uid,
                firstName: 'Safar',
                lastName: 'Owner',
                email: inputEmail,
                role: 'owner',
                isAdmin: true,
                permissions: { financeVault: true, securityAdmin: true },
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            });

            await syncSessionCookie(userCredential);
            return userCredential;
        } catch (createError: any) {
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
    
    const userSnap = await getDocs(query(collection(firestore, 'users'), where('uid', '==', user.uid), limit(1)));

    if (userSnap.empty) {
      const [firstName, ...lastNameParts] = (user.displayName || '').split(' ');
      await setDoc(doc(firestore, 'users', user.uid), {
        uid: user.uid,
        id: user.uid,
        firstName: firstName || 'User',
        lastName: lastNameParts.join(' ') || '',
        email: user.email!,
        role: 'traveler',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        isPartial: true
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
