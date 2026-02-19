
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
 * @description IDENTITY ENGINE [STERILIZED CMD-351]
 * Enforces SSOT for user creation and existence checks.
 * Protocol 88: Strictly limited reads.
 */

/**
 * 1. الرادار (Check Only)
 * وظيفتها: استطلاع الوجود فقط.
 * النتيجة: صفر تكديس في Auth.
 */
export async function checkUserExistence(db: Firestore, phone: string) {
  try {
    const q = query(collection(db, 'users'), where('phoneNumber', '==', phone), limit(1));
    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      return { exists: true, data: snapshot.docs[0].data() };
    }
    return { exists: false, data: null };
  } catch (error) {
    console.error("Check Error:", error);
    return { exists: false, data: null };
  }
}

/**
 * 2. التسجيل الفعلي (Execution)
 * وظيفتها: إنشاء وثيقة المستخدم النهائية.
 * Protocol 12: Enforces isPartial flag for incremental onboarding.
 */
export async function registerNewUser(db: Firestore, auth: Auth, phone: string, name: string, role: string) {
  try {
    let user = auth.currentUser;
    if (!user) {
      const result = await signInAnonymously(auth);
      user = result.user;
    }

    if (!user) throw new Error("Auth Failure");
    
    await updateProfile(user, { displayName: name });

    const userRef = doc(db, 'users', user.uid);
    await setDoc(userRef, {
      id: user.uid,
      phoneNumber: phone,
      firstName: name,
      role: role,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      isPartial: true, // Requires further setup (Jurisdiction/Vehicle)
      status: 'active'
    }, { merge: true });

    return { success: true, user };
  } catch (error) {
    return { success: false, error };
  }
}

export async function signInWithEmail(auth: Auth, firestore: Firestore, email: string, password: string): Promise<UserCredential | null> {
  try {
    return await signInWithEmailAndPassword(auth, email, password);
  } catch (error: any) {
    if (error.code === 'auth/user-not-found') {
        // Safe creation path for missing admin/owner profiles
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        const [firstName] = email.split('@');
        await setDoc(doc(firestore, 'users', user.uid), {
            id: user.uid,
            firstName,
            lastName: 'Owner',
            email,
            role: 'owner',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        });
        return userCredential;
    }
    toast({ variant: "destructive", title: "فشل الدخول", description: "البيانات غير صحيحة." });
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
        id: user.uid,
        firstName: firstName || '',
        lastName: lastNameParts.join(' '),
        email: user.email!,
        role: 'traveler',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    return true;
  } catch (error: any) {
    toast({ variant: 'destructive', title: 'فشل الدخول عبر Google' });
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
