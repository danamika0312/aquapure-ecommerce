// Server-side only (used by /pages/api). Never import this in client code.
import admin from 'firebase-admin';

if (!admin.apps.length) {
  const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  admin.initializeApp({ credential: admin.credential.cert(sa) });
}

export default admin;
