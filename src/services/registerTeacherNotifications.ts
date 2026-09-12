import type { User } from 'firebase/auth';

import {
  doc,
  serverTimestamp,
  setDoc,
  deleteDoc,
  getDocs,
  collection
} from 'firebase/firestore';

import { db } from '../lib/firebase';
import { requestNotificationPermission } from '../firebaseMessaging';

interface TeacherNotificationProfile {
  schoolId?: string;
  teacherId?: string;
  name?: string;
}

export async function registerTeacherNotifications(
  firebaseUser: User,
  profile: TeacherNotificationProfile
): Promise<string | null> {
  if (!db) {
    return null;
  }

  try {
    /*
     * This function requests permission and generates/retrieves
     * the FCM token using your existing firebaseMessaging.ts file.
     */
    if (typeof Notification !== 'undefined') {
      if (Notification.permission === 'denied') {
        return null;
      }
      if (Notification.permission === 'default') {
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
          return null;
        }
      }
    }

    const token = await requestNotificationPermission();

    if (!token) {
      return null;
    }

    /*
     * Keep one permanent browser/device ID.
     * Each teacher can therefore have multiple registered devices.
     */
    let deviceId = localStorage.getItem(
      'school_shuffle_device_id'
    );

    if (!deviceId) {
      deviceId = crypto.randomUUID();

      localStorage.setItem(
        'school_shuffle_device_id',
        deviceId
      );
    }

    const deviceReference = doc(
      db,
      'users',
      firebaseUser.uid,
      'devices',
      deviceId
    );

    // Clean up old device documents for this teacher
    try {
      const devicesCollectionRef = collection(db, 'users', firebaseUser.uid, 'devices');
      const existingDevices = await getDocs(devicesCollectionRef);
      for (const deviceDoc of existingDevices.docs) {
        if (deviceDoc.id !== deviceId) {
          await deleteDoc(deviceDoc.ref);
        }
      }
    } catch (cleanupError) {
      if (import.meta.env.DEV) console.warn('Could not clean up old device documents:', cleanupError);
    }

    await setDoc(
      deviceReference,
      {
        fcmToken: token,
        schoolId: profile.schoolId || '',
        teacherId: profile.teacherId || '',
        teacherName: profile.name || '',
        platform: 'web',
        enabled: true,
        permission: Notification.permission,
        userAgent: navigator.userAgent,
        updatedAt: serverTimestamp()
      },
      {
        merge: true
      }
    );

    return token;
  } catch (error) {
    if (import.meta.env.DEV) console.error(
      'Failed to register teacher notification token:',
      error
    );

    return null;
  }
}