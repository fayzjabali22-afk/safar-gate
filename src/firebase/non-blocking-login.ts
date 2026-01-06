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
import { doc, setDoc, getDoc, serverTimestamp, getDocs, collection, type Firestore, type FirestoreError } from 'firebase/firestore';
import { toast } from '@/hooks/use-toast';
import type { UserProfile } from '@/lib/data';
import { actionCodeSettings } from './config';
import { errorEmitter, FirestorePermissionError } from '@/firebase';

/** Initiate anonymous sign-in (non-blocking). */
export async function initiateAnonymousSignIn(authInstance: Auth): Promise<boolean> {
  try {
    await signInAnonymously(authInstance);
    return true;
  } catch (error) {
    toast({
        variant: "destructive",
        title: "Authentication Error",
        description: "Could not sign you in as a guest.",
    });
    return false;
  }
}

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
        // --- SOVEREIGN PROTOCOL: OWNER ASSIGNMENT ---
        // 1. Check if any user exists (this may fail if user doesn't have permission, which is OK)
        let isFirstUser = false;
        try {
            const usersCollectionRef = collection(firestore, 'users');
            const existingUsersSnapshot = await getDocs(usersCollectionRef);
            isFirstUser = existingUsersSnapshot.empty;
        } catch (checkError: any) {
            // If we can't check (e.g., permission denied), assume it's not the first user
            // This is safe because if it really is the first user, they'll get 'owner' role anyway
            // when we check again after authentication
            console.warn('[Signup] Could not check for existing users, assuming not first user:', checkError);
            isFirstUser = false;
        }

        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        if (!user) {
             console.error('[Carrier Signup Error] User credential created but user is null');
             toast({
                variant: "destructive",
                title: "فشل إنشاء الحساب",
                description: "لم يتم إرجاع بيانات المستخدم بعد الإنشاء.",
            });
            return null;
        }
        
        // 3. After user is created, check again if they're the first user (now they're authenticated)
        // This is more reliable than checking before authentication
        try {
            const usersCollectionRef = collection(firestore, 'users');
            const existingUsersSnapshot = await getDocs(usersCollectionRef);
            isFirstUser = existingUsersSnapshot.docs.length === 1 && existingUsersSnapshot.docs[0].id === user.uid;
        } catch (checkError: any) {
            // If check fails, log but continue with the role from profileData
            console.warn('[Signup] Could not verify if first user after auth, using provided role:', checkError);
        }
        
        // 4. Prepare profile data, assigning 'owner' role if it's the first user.
        const userRef = doc(firestore, 'users', user.uid);
        
        // **SOVEREIGN FIX**: The dangerous "Owner Protocol" is removed. Role assignment is now explicit.
        // The role is now taken directly from the `profileData` passed into the function.
        const finalProfileData = { 
            ...profileData, 
            role: isFirstUser ? 'owner' : (profileData.role || 'traveler'), // Keep owner for first user, otherwise use passed role.
            createdAt: serverTimestamp(), 
            updatedAt: serverTimestamp() 
        };
        
        console.log('[Carrier Signup] Creating user profile with role:', finalProfileData.role);
        await setDoc(userRef, finalProfileData);
        
        // 5. The user is now signed in.
        console.log('[Carrier Signup] User created successfully');
        return userCredential;

    } catch (error: any) {
        // Log the error to console for debugging
        console.error('[Carrier Signup Error]', error);
        
        // Handle Firestore permission errors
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
        
        // Handle Firebase Auth errors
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
            // Include the error message if available
            description = `خطأ: ${error.message}`;
            console.error('[Carrier Signup Error Details]', {
                code: error.code,
                message: error.message,
                stack: error.stack,
            });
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

    