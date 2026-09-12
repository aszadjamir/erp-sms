import {
  getMessaging,
  getToken,
  isSupported,
  onMessage
} from 'firebase/messaging';

import { app } from './lib/firebase';

export async function requestNotificationPermission(): Promise<string | null> {
  try {
    const supported = await isSupported();

    if (!supported) {
      return null;
    }

    if (!app) {
      return null;
    }

    if (!('serviceWorker' in navigator)) {
      return null;
    }

    const permission = await Notification.requestPermission();

    if (permission !== 'granted') {
      return null;
    }

    const registration = await navigator.serviceWorker.register(
      '/firebase-messaging-sw.js'
    );

    await navigator.serviceWorker.ready;

    if (!registration.active) {
      await new Promise<void>((resolve) => {
        const worker = registration.installing || registration.waiting;

        if (!worker) {
          resolve();
          return;
        }

        worker.addEventListener('statechange', () => {
          if (worker.state === 'activated') {
            resolve();
          }
        });
      });
    }

    const messaging = getMessaging(app);

    const token = await getToken(messaging, {
      vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
      serviceWorkerRegistration: registration
    });

    if (!token) {
      return null;
    }

    return token;
  } catch (error) {
    if (import.meta.env.DEV) console.error('Firebase notification setup failed:', error);
    return null;
  }
}
export async function listenForForegroundMessages(): Promise<void> {
  const supported = await isSupported();

  if (!supported) return;

  const messaging = getMessaging(app!);

  onMessage(messaging, (payload) => {
    const title =
      payload.notification?.title || 'School Shuffle';

    const body =
      payload.notification?.body || 'You have a new notification.';

    if (Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: '/favicon.ico'
      });
    }
  });
}