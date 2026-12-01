import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getStorage } from "firebase-admin/storage";

// Newer Firebase projects use "<project>.firebasestorage.app", older ones "<project>.appspot.com".
// Set FIREBASE_STORAGE_BUCKET to the exact name shown in Firebase Console -> Storage.
const bucketName =
  process.env.FIREBASE_STORAGE_BUCKET || `${process.env.FIREBASE_PROJECT_ID}.firebasestorage.app`;

const app = getApps().length
  ? getApps()[0]
  : initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
      }),
      storageBucket: bucketName,
    });

export const adminAuth = getAuth(app);
export const adminStorage = getStorage(app);
