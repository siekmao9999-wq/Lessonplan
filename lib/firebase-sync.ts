'use client';

import type { User } from 'firebase/auth';
import {
  doc,
  collection,
  getDoc,
  getDocs,
  query,
  where,
  limit,
  setDoc,
  updateDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/lib/firestore-errors';

export type CloudRecordKind = 'lesson_plan' | 'exam_package' | 'skill_history';

export interface CloudSyncSummary {
  uploaded: number;
  skipped: number;
  downloaded: number;
}

const MAX_PAYLOAD_BYTES = 750_000;

function sanitizeRecordId(raw: string, fallbackPrefix: string): string {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
  return cleaned.length > 0 ? cleaned : `${fallbackPrefix}_${Date.now()}`;
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((v) => stripUndefinedDeep(v)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function trimString(value: unknown, maxLen: number): string {
  return String(value ?? '').trim().slice(0, maxLen);
}

/**
 * Ensures the private teacher profile document exists and is up to date.
 */
export async function upsertFirebaseUserProfile(user: User): Promise<void> {
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const displayName =
    trimString(user.displayName, 150) ||
    trimString(user.email?.split('@')[0], 150) ||
    'គ្រូបង្រៀន';

  const profileFields: Record<string, unknown> = {
    displayName,
    updatedAt: serverTimestamp(),
  };
  if (user.email) profileFields.email = trimString(user.email, 320);
  if (user.photoURL) profileFields.photoURL = trimString(user.photoURL, 500);

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        ...profileFields,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, profileFields);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

/**
 * Uploads the current KrouPlan lesson plan, saved exam packages, and exam skill history
 * from localStorage to the authenticated teacher's Firestore subcollection.
 */
export async function pushLocalDataToFirestore(user: User): Promise<CloudSyncSummary> {
  const uid = user.uid;
  let uploaded = 0;
  let skipped = 0;

  const userRef = doc(db, 'users', uid);
  const recordsColPath = `users/${uid}/records`;

  // Collect records to write safely
  const pending: {
    id: string;
    kind: CloudRecordKind;
    title: string;
    subject: string;
    grade: string;
    payload: Record<string, unknown>;
  }[] = [];

  try {
    // 1. Current lesson plan
    const rawPlan = window.localStorage.getItem('krouplan_current_plan');
    if (rawPlan) {
      const parsed = JSON.parse(rawPlan) as Record<string, any>;
      if (parsed && typeof parsed === 'object') {
        const cleaned = stripUndefinedDeep(parsed);
        const gi = cleaned.generalInfo || {};
        pending.push({
          id: 'current_lesson_plan',
          kind: 'lesson_plan',
          title: trimString(gi.lessonTitle || gi.chapter || 'កិច្ចតែងការបច្ចុប្បន្ន', 300) || 'កិច្ចតែងការបច្ចុប្បន្ន',
          subject: trimString(gi.subject, 120),
          grade: trimString(gi.grade, 60),
          payload: cleaned,
        });
      }
    }

    // 2. Saved exam packages (up to 15 newest)
    const rawExams = window.localStorage.getItem('krouplan_saved_exam_packages_v1');
    if (rawExams) {
      const list = JSON.parse(rawExams);
      if (Array.isArray(list)) {
        for (const pkg of list.slice(0, 15)) {
          if (!pkg || typeof pkg !== 'object') continue;
          const cleaned = stripUndefinedDeep(pkg as Record<string, any>);
          const meta = cleaned.metadata || {};
          pending.push({
            id: sanitizeRecordId(`exam_${cleaned.id || meta.examTitle || uploaded}`, 'exam'),
            kind: 'exam_package',
            title: trimString(meta.examTitle || 'វិញ្ញាសាប្រឡង', 300) || 'វិញ្ញាសាប្រឡង',
            subject: trimString(meta.subject, 120),
            grade: trimString(meta.grade, 60),
            payload: cleaned,
          });
        }
      }
    }

    // 3. Exam skill history (up to 10 newest)
    const rawSkill = window.localStorage.getItem('krouplan_exam_skill_history');
    if (rawSkill) {
      const list = JSON.parse(rawSkill);
      if (Array.isArray(list)) {
        for (const entry of list.slice(0, 10)) {
          if (!entry || typeof entry !== 'object') continue;
          const cleaned = stripUndefinedDeep(entry as Record<string, any>);
          const meta = cleaned.pkg?.metadata || {};
          pending.push({
            id: sanitizeRecordId(`skill_${cleaned.id || uploaded}`, 'skill'),
            kind: 'skill_history',
            title: trimString(meta.examTitle || 'វិញ្ញាសា SKILL', 300) || 'វិញ្ញាសា SKILL',
            subject: trimString(meta.subject, 120),
            grade: trimString(meta.grade, 60),
            payload: cleaned,
          });
        }
      }
    }
  } catch (error) {
    console.warn('Skipping unreadable localStorage entry during Firebase sync:', error);
  }

  // Filter out oversized payloads (> 750 KB)
  const sized = pending.filter((rec) => {
    const bytes = new Blob([JSON.stringify(rec.payload)]).size;
    if (bytes > MAX_PAYLOAD_BYTES || Object.keys(rec.payload).length > 80) {
      skipped += 1;
      return false;
    }
    return true;
  });

  // Check existing record IDs in one bounded query so we preserve immutable createdAt
  const existingIds = new Set<string>();
  try {
    const existingSnap = await getDocs(
      query(collection(db, recordsColPath), where('ownerId', '==', uid), limit(50))
    );
    existingSnap.forEach((d) => existingIds.add(d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, recordsColPath);
  }

  // Ensure parent user doc exists atomically via batch with new records
  try {
    const userSnap = await getDoc(userRef);
    const batch = writeBatch(db);
    const displayName =
      trimString(user.displayName, 150) ||
      trimString(user.email?.split('@')[0], 150) ||
      'គ្រូបង្រៀន';
    const profileBase: Record<string, unknown> = {
      displayName,
      updatedAt: serverTimestamp(),
    };
    if (user.email) profileBase.email = trimString(user.email, 320);
    if (user.photoURL) profileBase.photoURL = trimString(user.photoURL, 500);

    if (!userSnap.exists()) {
      batch.set(userRef, {
        uid,
        ...profileBase,
        createdAt: serverTimestamp(),
      });
    } else {
      batch.update(userRef, profileBase);
    }

    for (const rec of sized) {
      const docRef = doc(db, recordsColPath, rec.id);
      const baseFields: Record<string, unknown> = {
        kind: rec.kind,
        title: rec.title,
        payload: rec.payload,
        updatedAt: serverTimestamp(),
      };
      if (rec.subject) baseFields.subject = rec.subject;
      if (rec.grade) baseFields.grade = rec.grade;

      if (existingIds.has(rec.id)) {
        batch.update(docRef, baseFields);
      } else {
        batch.set(docRef, {
          ownerId: uid,
          ...baseFields,
          createdAt: serverTimestamp(),
        });
      }
      uploaded += 1;
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, recordsColPath);
  }

  return { uploaded, skipped, downloaded: 0 };
}

/**
 * Pulls the authenticated teacher's cloud-synced records from Firestore into localStorage.
 */
export async function pullFirestoreDataToLocal(user: User): Promise<CloudSyncSummary> {
  const uid = user.uid;
  const recordsColPath = `users/${uid}/records`;
  let downloaded = 0;

  try {
    const snap = await getDocs(
      query(collection(db, recordsColPath), where('ownerId', '==', uid), limit(50))
    );
    const exams: unknown[] = [];
    const skills: unknown[] = [];

    snap.forEach((d) => {
      const data = d.data();
      if (!data || !data.payload) return;
      if (data.kind === 'lesson_plan') {
        window.localStorage.setItem('krouplan_current_plan', JSON.stringify(data.payload));
        downloaded += 1;
      } else if (data.kind === 'exam_package') {
        exams.push(data.payload);
        downloaded += 1;
      } else if (data.kind === 'skill_history') {
        skills.push(data.payload);
        downloaded += 1;
      }
    });

    if (exams.length > 0) {
      window.localStorage.setItem('krouplan_saved_exam_packages_v1', JSON.stringify(exams));
    }
    if (skills.length > 0) {
      window.localStorage.setItem('krouplan_exam_skill_history', JSON.stringify(skills));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, recordsColPath);
  }

  return { uploaded: 0, skipped: 0, downloaded };
}
