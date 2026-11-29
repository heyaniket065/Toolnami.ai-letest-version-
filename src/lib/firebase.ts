import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import {
  getAnalytics,
  isSupported as isAnalyticsSupported,
  type Analytics,
} from "firebase/analytics";
import { getAuth, GoogleAuthProvider, type Auth } from "firebase/auth";
import { initializeFirestore, getFirestore, type Firestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBujiTwmHi29nwnDRqzRAoFqdmSGvtWdHc",
  authDomain: "toolnami-a7b3b.firebaseapp.com",
  projectId: "toolnami-a7b3b",
  storageBucket: "toolnami-a7b3b.firebasestorage.app",
  messagingSenderId: "161500531077",
  appId: "1:161500531077:web:631f72149afc40bc0d9cec",
  measurementId: "G-DRPWC46R1S",
};

let app: FirebaseApp;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

export const auth: Auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export const db: Firestore = (() => {
  try {
    return initializeFirestore(app, {
      experimentalForceLongPolling: true,
    });
  } catch {
    return getFirestore(app);
  }
})();

export let analytics: Analytics | null = null;
if (typeof window !== "undefined") {
  void isAnalyticsSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(app);
      }
    })
    .catch(() => {
      // Ignore analytics init errors in restricted or ad-blocked browsers
    });
}

export { app };
