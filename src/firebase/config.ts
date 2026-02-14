'use client';
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

export const firebaseConfig = {
  apiKey: "AIzaSyDPonZuJ2vcfl4jsrtwkpnb6mJWq0b5DFg",
  authDomain: "studio-9145223887-757dc.firebaseapp.com",
  projectId: "studio-9145223887-757dc",
  storageBucket: "studio-9145223887-757dc.appspot.com",
  messagingSenderId: "154400695338",
  appId: "1:154400695338:web:04e371c9f1946cac490f53"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
