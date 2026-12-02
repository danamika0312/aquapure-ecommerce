// Called by the admin panel after an order status changes.
// Sends: push (FCM, if the user has a token), email (EmailJS), SMS (TextBee).
// Every channel is optional: if its env vars are missing it is skipped.
import admin from '../../lib/firebaseAdmin';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  try {
    // 1) Only a logged-in admin may call this route
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const decoded = await admin.auth().verifyIdToken(token);
    const caller = await admin.firestore().doc(`users/${decoded.uid}`).get();
    if (!caller.exists || caller.data().role !== 'admin') {
      return res.status(403).json({ error: 'Admins only' });
    }

    const { uid, title, body } = req.body;
    const snap = await admin.firestore().doc(`users/${uid}`).get();
    if (!snap.exists) return res.status(404).json({ error: 'User not found' });
    const user = snap.data();
    const result = { push: 'skipped', email: 'skipped', sms: 'skipped' };

    // 2) Push (needs a real FCM token, i.e. the built APK, not Expo Go)
    if (user.fcmToken) {
      try {
        await admin.messaging().send({ token: user.fcmToken, notification: { title, body } });
        result.push = 'sent';
      } catch (e) { result.push = 'failed: ' + e.message; }
    }

    // 3) Email via EmailJS REST API
    if (process.env.EMAILJS_SERVICE_ID && user.email) {
      try {
        const r = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            service_id: process.env.EMAILJS_SERVICE_ID,
            template_id: process.env.EMAILJS_TEMPLATE_ID,
            user_id: process.env.EMAILJS_PUBLIC_KEY,
            accessToken: process.env.EMAILJS_PRIVATE_KEY,
            template_params: { to_email: user.email, to_name: user.name, subject: title, message: body },
          }),
        });
        result.email = r.ok ? 'sent' : 'failed: ' + (await r.text());
      } catch (e) { result.email = 'failed: ' + e.message; }
    }

    // 4) SMS via TextBee (your Android phone is the gateway)
    if (process.env.TEXTBEE_API_KEY && user.phone) {
      try {
        const r = await fetch(
          `https://api.textbee.dev/api/v1/gateway/devices/${process.env.TEXTBEE_DEVICE_ID}/send-sms`,
          {
            method: 'POST',
            headers: { 'x-api-key': process.env.TEXTBEE_API_KEY, 'Content-Type': 'application/json' },
            body: JSON.stringify({ recipients: [user.phone], message: `${title}: ${body}` }),
          }
        );
        result.sms = r.ok ? 'sent' : 'failed: ' + (await r.text());
      } catch (e) { result.sms = 'failed: ' + e.message; }
    }

    return res.status(200).json({ ok: true, result });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
