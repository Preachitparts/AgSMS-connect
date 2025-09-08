// Import the functions you need from the SDKs you need
import { initializeApp, getApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  "projectId": "studio-8294738477-34b27",
  "appId": "1:715141946624:web:11b9006af080ce5c2967e5",
  "storageBucket": "studio-8294738477-34b27.firebasestorage.app",
  "apiKey": "AIzaSyBeqDEM2aiRLpMOxIhKa9rgMEleCO0-oQY",
  "authDomain": "studio-8294738477-34b27.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "715141946624"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth };
