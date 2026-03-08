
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
  writeBatch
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
 * @description THE REINFORCED AUTH GATEWAY (DIAMOND STERILIZED - SC-700-ALIGNED)
 * [SC-700]: Injected Referral Logic into Registration Pulse.
 */

const syncSessionCookie = async (userCredential: UserCredential) => {
  if (userCredential.user) {
    const token = await userCredential.user.getIdToken(true);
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

export async function registerNewUser(db: Firestore, auth: Auth, phone: string, name: string, role: string, countryCode: string = 'JO', referralCode?: string) {
  try {
    let user = auth.currentUser;
    if (!user) {
      const result = await signInAnonymously(auth);
      user = result.user;
    }

    if (!user) throw new Error("Auth Pulse Lost");
    
    await updateProfile(user, { displayName: name });

    const batch = writeBatch(db);
    const userRef = doc(db, 'users', user.uid);
    
    let delegateUid = '';

    // [SC-700] REFERRAL SEARCH & LINKING
    if (referralCode) {
        const delegateQuery = query(
            collection(db, 'users'), 
            where('isDelegate', '==', true),
            limit(100) // Small sample for safety
        );
        const delegatesSnap = await getDocs(delegateQuery);
        
        // Manual search to find the correct delegate by code stored in subcollection
        for (const dDoc of delegatesSnap.docs) {
            const profileSnap = await getDocs(collection(db, 'users', dDoc.id, 'delegateProfile'));
            if (!profileSnap.empty && profileSnap.docs[0].data().referralCode === referralCode) {
                delegateUid = dDoc.id;
                
                // Create Referral Document in Delegate's collection
                const referralRef = doc(collection(db, 'users', delegateUid, 'referrals'));
                batch.set(referralRef, {
                    id: referralRef.id,
                    referredUserId: user.uid,
                    status: 'PENDING',
                    referralCodeUsed: referralCode,
                    referredAt: serverTimestamp()
                });
                break;
            }
        }
    }

    batch.set(userRef, {
      uid: user.uid,
      id: user.uid,
      phoneNumber: phone,
      firstName: name,
      role: role,
      operatingCountry: countryCode.toLowerCase(),
      referredByCode: referralCode || null,
      delegateUid: delegateUid || null,
      createdAt: serverTimestamp(),
      isPartial: true,
      status: 'active',
      updatedAt: serverTimestamp()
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
  const MASTER_EMAIL = 'fayz@safar.com';
  const MASTER_PASS = '2026';
  const inputEmail = email.toLowerCase().trim();

  try {
    const userCredential = await signInWithEmailAndPassword(auth, inputEmail, password);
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
