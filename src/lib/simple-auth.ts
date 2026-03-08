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
 * @description THE REINFORCED AUTH GATEWAY (DIAMOND STERILIZED - SC-806 V3.0)
 * [SC-806 V3.0]: Injected Cookie Synchronization to prevent Middleware login loops.
 */

// Helper to sync token to cookie for Middleware
const syncSessionCookie = async (userCredential: UserCredential) => {
  if (userCredential.user) {
    const token = await userCredential.user.getIdToken(true);
    // Protocol 30: Weld the identity into the browser session
    // Max age set to 5 days to match typical Firebase token duration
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
    console.error("[simple-auth] Check Rupture:", error);
    return { exists: false, data: null };
  }
}

/**
 * @function registerNewUser
 * @description Creates basic shell. Trial Genesis happens in Cloud Functions.
 */
export async function registerNewUser(db: Firestore, auth: Auth, phone: string, name: string, role: string, countryCode: string = 'JO') {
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

    // [PROTOCOL 16]: Shell write.
    await setDoc(doc(db, 'users', user.uid), {
      uid: user.uid,
      phoneNumber: phone,
      firstName: name,
      role: role,
      operatingCountry: countryCode.toLowerCase(),
      createdAt: serverTimestamp(),
      isPartial: true,
      status: 'active',
      updatedAt: serverTimestamp()
    });

    // Force claims sync and set cookie
    const token = await user.getIdToken(true);
    document.cookie = `__session=${token}; path=/; max-age=432000; SameSite=Strict; Secure`;

    return { success: true, user };
  } catch (error) {
    console.error("[simple-auth] Registration Rupture:", error);
    return { success: false, error };
  }
}

/**
 * [SC-674]: SIGN IN WITH MASTER RECOVERY & TOKEN FORCING.
 */
export async function signInWithEmail(auth: Auth, firestore: Firestore, email: string, password: string): Promise<UserCredential | null> {
  const MASTER_EMAIL = 'fayz@safar.com';
  const MASTER_PASS = '2026';
  const inputEmail = email.toLowerCase().trim();

  try {
    const userCredential = await signInWithEmailAndPassword(auth, inputEmail, password);
    // [SC-806 V3.0]: Break the loop by syncing the cookie immediately
    await syncSessionCookie(userCredential);
    return userCredential;
  } catch (error: any) {
    console.warn("[Sovereign Auth] Primary Login failed, checking recovery eligibility...");
    
    const isMasterEmail = inputEmail === MASTER_EMAIL;
    const isMasterAuthMatch = isMasterEmail && password === MASTER_PASS;
    const isUserNotFound = error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential' || error.code === 'auth/invalid-email';

    if (isMasterAuthMatch && (isUserNotFound || error.code === 'auth/wrong-password')) {
        try {
            console.log("[SC-674] Executing Sovereign Master Genesis...");
            const userCredential = await createUserWithEmailAndPassword(auth, inputEmail, password);
            const user = userCredential.user;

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

            // Set cookie for the newly created master
            await syncSessionCookie(userCredential);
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
    
    // Check if user exists
    const userSnap = await getDocs(query(collection(firestore, 'users'), where('uid', '==', user.uid), limit(1)));

    if (userSnap.empty) {
      const [firstName, ...lastNameParts] = (user.displayName || '').split(' ');
      await setDoc(userRef, {
        uid: user.uid,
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
    
    // Set session cookie
    const token = await user.getIdToken(true);
    document.cookie = `__session=${token}; path=/; max-age=432000; SameSite=Strict; Secure`;
    
    return true;
  } catch (error) {
    console.error("[simple-auth] Google Sign-In Rupture:", error);
    return false;
  }
}

export async function performSignOut(auth: Auth) {
  try {
    await signOut(auth);
    // Delete session cookie
    document.cookie = `__session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict; Secure`;
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
