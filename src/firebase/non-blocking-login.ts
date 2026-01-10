'use client';
import {
  signInAnonymously,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  GoogleAuthProvider,
  signInWithPopup,
  type Auth,
  type UserCredential,
} from 'firebase/auth';
import { collection, query, where, getDocs, setDoc, doc, serverTimestamp, getDoc, type Firestore, type FirestoreError } from 'firebase/firestore';
import { toast } from '@/hooks/use-toast';
import type { UserProfile } from '@/lib/data';
import { errorEmitter, FirestorePermissionError } from '@/firebase';

// 1. Silent Auth (Engine Starter)
export async function ensureAnonymousAuth(auth: Auth) {
  if (!auth.currentUser) {
    try {
      await signInAnonymously(auth);
    } catch (e) {
      console.error("Silent Auth Failed", e);
    }
  }
  return auth.currentUser;
}

// 2. Direct Search (The Key)
export async function getUserByPhone(firestore: Firestore, phoneNumber: string) {
  // Strict query: phone number must match exactly
  const q = query(collection(firestore, 'users'), where('phoneNumber', '==', phoneNumber));
  const snapshot = await getDocs(q);
  
  if (!snapshot.empty) {
    const userDoc = snapshot.docs[0];
    return { uid: userDoc.id, ...userDoc.data() };
  }
  return null; // User not found
}

// 3. Register Logic (The Setup)
export async function registerDirectUser(firestore: Firestore, auth: Auth, data: { phone: string, name: string, role: string }) {
  const user = auth.currentUser;
  if (!user) throw new Error("System Error: No Session");
  
  const userRef = doc(firestore, 'users', user.uid);

  const profileData = {
    firstName: data.name,
    lastName: '', 
    phoneNumber: data.phone,
    email: `${data.phone}@safar.local`, // Placeholder to satisfy schema
    role: data.role,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  // SOVEREIGN FIX: Implement contextual error handling for permission errors.
  try {
    await setDoc(userRef, profileData);
    return user.uid;
  } catch (err: any) {
    // Check if it's a Firestore permission error
    if (err.code === 'permission-denied') {
      const permissionError = new FirestorePermissionError({
        path: userRef.path,
        operation: 'create',
        requestResourceData: profileData,
      });
      // Emit the contextual error instead of a generic one.
      errorEmitter.emit('permission-error', permissionError);
    }
    // Re-throw the original error to be caught by the calling function.
    throw err;
  }
}


// --- Legacy Functions (Kept for other parts of the system if needed) ---

type UserProfileCreation = Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>;

/** Initiate email/password sign-up and create user profile document. Returns UserCredential on success. */
export async function initiateEmailSignUp(
    auth: Auth, 
    firestore: Firestore,
    email: string, 
    password: string,
    profileData: UserProfileCreation,
    signOutAfter: boolean = true
): Promise<UserCredential | null> {
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        if (!user) {
             console.error('[Signup Error] User credential created but user is null');
             toast({
                variant: "destructive",
                title: "فشل إنشاء الحساب",
                description: "لم يتم إرجاع بيانات المستخدم بعد الإنشاء.",
            });
            return null;
        }
        
        const userRef = doc(firestore, 'users', user.uid);
        
        const finalProfileData = { 
            ...profileData,
            role: profileData.role || 'traveler',
            createdAt: serverTimestamp(), 
            updatedAt: serverTimestamp() 
        };
        
        await setDoc(userRef, finalProfileData);
        
        return userCredential;

    } catch (error: any) {
        console.error('[Signup Error]', error);
        
        if (error.code === 'permission-denied' || (error as FirestoreError)?.code === 'permission-denied') {
            const permissionError = new FirestorePermissionError({
                path: 'users',
                operation: 'create',
            });
            errorEmitter.emit('permission-error', permissionError);
            
            toast({
                variant: "destructive",
                title: "فشل إنشاء الحساب",
                description: "لا توجد صلاحيات كافية لإنشاء الحساب. يرجى التحقق من إعدادات الأمان.",
            });
            return null;
        }
        
        let description = "حدث خطأ غير متوقع أثناء إنشاء الحساب.";
        if (error.code === 'auth/email-already-in-use') {
            description = "هذا البريد الإلكتروني مسجل بالفعل. الرجاء تسجيل الدخول بدلاً من ذلك.";
        } else if (error.code === 'auth/weak-password') {
            description = "كلمة المرور ضعيفة جدًا. يجب أن تتكون من 6 أحرف على الأقل.";
        } else if (error.code === 'auth/invalid-email') {
            description = "البريد الإلكتروني غير صالح.";
        } else if (error.code === 'auth/operation-not-allowed') {
            description = "عملية إنشاء الحساب غير مسموحة. يرجى الاتصال بالدعم.";
        } else if (error.message) {
            description = `خطأ: ${error.message}`;
        }
        
        toast({
            variant: "destructive",
            title: "فشل إنشاء الحساب",
            description: description,
        });
        return null;
    }
}

/** Initiate email/password sign-in (non-blocking). Returns UserCredential on success, null on failure. */
export async function initiateEmailSignIn(authInstance: Auth, email: string, password: string): Promise<UserCredential | null> {
  try {
    const userCredential = await signInWithEmailAndPassword(authInstance, email, password);
    return userCredential;
  } catch (error: any) {
    if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
         toast({
            variant: "destructive",
            title: "فشل تسجيل الدخول",
            description: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
        });
    } else {
        toast({
            variant: "destructive",
            title: "فشل تسجيل الدخول",
            description: "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.",
        });
    }
    return null;
  }
}

/** Initiate Google Sign-In flow. Returns a boolean indicating success. */
export async function initiateGoogleSignIn(auth: Auth, firestore: Firestore): Promise<boolean> {
  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(auth, provider);
    const user = result.user;

    const userRef = doc(firestore, 'users', user.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      const [firstName, ...lastNameParts] = (user.displayName || '').split(' ');
      const newUserProfile: UserProfileCreation = {
        firstName: firstName || '',
        lastName: lastNameParts.join(' '),
        email: user.email!,
        phoneNumber: user.phoneNumber || '',
        role: 'traveler' // Default role for new Google sign-ups
      };
      await setDoc(userRef, { ...newUserProfile, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    }
    
    return true;
  } catch (error: any) {
    if (error.code === 'auth/operation-not-allowed') {
        toast({
            variant: 'destructive',
            title: 'Configuration Error',
            description: 'Google Sign-In is not enabled. Please check Firebase settings.',
        });
    } else {
        toast({
          variant: 'destructive',
          title: 'Google Sign-In Failed',
          description: error.message || 'An unexpected error occurred. Please try again.',
        });
    }
    return false;
  }
}
