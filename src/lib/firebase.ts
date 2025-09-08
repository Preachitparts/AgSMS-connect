// Import the functions you need from the SDKs you need
import { initializeApp, getApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "TODO: Add your API key",
  authDomain: "agchurch-sms.firebaseapp.com",
  projectId: "agchurch-sms",
  storageBucket: "agchurch-sms.appspot.com",
  messagingSenderId: "TODO: Add your messaging sender ID",
  appId: "TODO: Add your app ID",
  measurementId: "TODO: Add your measurement ID"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth };
