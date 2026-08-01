import type { User } from 'firebase/auth';

import {
  doc,
  serverTimestamp,
  setDoc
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
    console.error('Firestore has not been initialized.');
    return null;
  }

  try {
    /*
     * This function requests permission and generates/retrieves
     * the FCM token using your existing firebaseMessaging.ts file.
     */
    const token = await requestNotificationPermission();

    if (!token) {
      console.warn(
        'Notification permission was denied or no FCM token was generated.'
      );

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

    console.log(
      'Teacher notification token saved successfully:',
      firebaseUser.uid
    );

    return token;
  } catch (error) {
    console.error(
      'Failed to register teacher notification token:',
      error
    );

    return null;
  }
}