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

/**
 * @file src/lib/simple-auth.ts
 * @description THE REINFORCED AUTH GATEWAY (DIAMOND STERILIZED - SC-680)
 * [SC-680]: Integrated Constitutional Trial Genesis. 
 * Carriers now receive a fixed 'trialEndsAt' based on active market rules during registration.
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

    // [SC-680] Constitutional Trial Genesis: Fetching rules at point of entry
    let trialDays = 90; // Default fallback
    try {
        const ruleRef = doc(db, 'pricing_rules', countryCode.toUpperCase());
        const ruleSnap = await getDoc(ruleRef);
        if (ruleSnap.exists()) {
            trialDays = ruleSnap.data().trialOverrideDays ?? 90;
        }
    } catch (e) {
        console.warn("[Sovereign Genesis] Rule lookup failed, using fallback.");
    }

    const trialEndsDate = new Date();
    trialEndsAtDate.setDate(trialEndsDate.getDate() + trialDays);

    await setDoc(doc(db, 'users', user.uid), {
      uid: user.uid,
      phoneNumber: phone,
      firstName: name,
      role: role,
      operatingCountry: countryCode.toLowerCase(),
      // [SC-680] Personal Constitutional Right: Carved as a numeric timestamp for stability
      trialEndsAt: trialEndsDate.getTime(), 
      createdAt: serverTimestamp(),
      isPartial: true,
      status: 'active',
      updatedAt: serverTimestamp()
    });

    // [SC-674] Token Welding: Force claims to sync with session cookie
    await user.getIdToken(true);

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
    // [SC-674] Force token refresh to ensure custom claims are active instantly in cookies
    if (userCredential.user) await userCredential.user.getIdToken(true);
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

            // [SC-674] Force welding after genesis to stamp the JWT with 'owner' role
            await user.getIdToken(true);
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
    
    // [SC-674] Finalize welding
    await user.getIdToken(true);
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
