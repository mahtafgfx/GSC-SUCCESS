import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from '../config/firebase';
import {
  DEFAULT_SETTINGS,
  FIXED_COLLEGE,
  getDhakaDateString,
  getLastNDhakaDates,
} from '../data/catalogs';
import type {
  ReportItem,
  ReportStatus,
  SiteSettings,
  Story,
  StoryComment,
  Submission,
  SubmissionStatus,
  VisitDay,
} from '../types';
import type { StoryCategory } from '../types';
import type { ReportFormValues, SubmissionFormValues } from './validation';

function normalizeLegacyCategory<T extends { category: string }>(
  record: T
): Omit<T, 'category'> & { category: StoryCategory } {
  return {
    ...record,
    category:
      record.category === 'Agriculture University'
        ? 'Private University'
        : (record.category as StoryCategory),
  };
}

// ---------------------------------------------------------------------------
// Public Reads
// ---------------------------------------------------------------------------
export async function fetchSiteSettings(): Promise<SiteSettings> {
  const path = 'settings/global';
  try {
    const snap = await getDoc(doc(db, 'settings', 'global'));
    if (!snap.exists()) return DEFAULT_SETTINGS;
    const data = snap.data() as Partial<SiteSettings>;
    return {
      featuredYear: data.featuredYear ?? DEFAULT_SETTINGS.featuredYear,
      featuredLimitPerGroup: data.featuredLimitPerGroup ?? DEFAULT_SETTINGS.featuredLimitPerGroup,
      institutionsByCategory: data.institutionsByCategory ?? {},
      institutions:
        Array.isArray(data.institutions) && data.institutions.length > 0
          ? data.institutions
          : DEFAULT_SETTINGS.institutions,
      units:
        Array.isArray(data.units) && data.units.length > 0 ? data.units : DEFAULT_SETTINGS.units,
      colleges:
        Array.isArray(data.colleges) && data.colleges.length > 0
          ? data.colleges
          : DEFAULT_SETTINGS.colleges,
      years:
        Array.isArray(data.years) && data.years.length > 0 ? data.years : DEFAULT_SETTINGS.years,
      siteDomain: typeof data.siteDomain === 'string' ? data.siteDomain.trim() : '',
      updatedAt: data.updatedAt ?? null,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function fetchPublishedStories(maxCount = 500): Promise<Story[]> {
  const path = 'stories';
  try {
    const q = query(
      collection(db, path),
      where('consent', '==', true),
      orderBy('publishedAt', 'desc'),
      limit(maxCount)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) =>
      normalizeLegacyCategory({ id: d.id, ...(d.data() as Omit<Story, 'id'>) })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchStoryById(id: string): Promise<Story | null> {
  const path = `stories/${id}`;
  try {
    const snap = await getDoc(doc(db, 'stories', id));
    if (!snap.exists()) return null;
    return normalizeLegacyCategory({ id: snap.id, ...(snap.data() as Omit<Story, 'id'>) });
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function recordStoryVisit(storyId: string): Promise<number | null> {
  const path = `stories/${storyId}`;
  try {
    const storyRef = doc(db, 'stories', storyId);
    return await runTransaction(db, async (transaction) => {
      const storySnapshot = await transaction.get(storyRef);
      if (!storySnapshot.exists() || storySnapshot.data().consent !== true) return null;

      const currentCount: unknown = storySnapshot.data().viewCount;
      let nextCount: number;
      if (currentCount === undefined) {
        nextCount = 1;
      } else if (
        typeof currentCount === 'number'
        && Number.isSafeInteger(currentCount)
        && currentCount >= 0
        && currentCount < Number.MAX_SAFE_INTEGER
      ) {
        nextCount = currentCount + 1;
      } else {
        throw new Error(`Invalid visit count stored for ${path}.`);
      }

      transaction.update(storyRef, { viewCount: nextCount });
      return nextCount;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

async function ensurePublicUser(): Promise<string> {
  if (auth.currentUser) return auth.currentUser.uid;
  const credential = await signInAnonymously(auth);
  return credential.user.uid;
}

function getBrowserVoterId(): string {
  const storageKey = 'gsc-story-voter-id';
  const storedId = localStorage.getItem(storageKey);
  if (storedId && /^[a-zA-Z0-9_-]{1,128}$/.test(storedId)) return storedId;

  const randomBytes = crypto.getRandomValues(new Uint8Array(16));
  const voterId = Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  localStorage.setItem(storageKey, voterId);
  return voterId;
}

export async function fetchStoryVoteInfo(
  storyId: string
): Promise<{ count: number; voted: boolean }> {
  const path = `stories/${storyId}/votes`;
  try {
    const voterId = getBrowserVoterId();
    const votesRef = collection(db, 'stories', storyId, 'votes');
    const [countSnapshot, voteSnapshot] = await Promise.all([
      getCountFromServer(votesRef),
      getDoc(doc(votesRef, voterId)),
    ]);
    return { count: countSnapshot.data().count, voted: voteSnapshot.exists() };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upvoteStory(storyId: string): Promise<boolean> {
  const path = `stories/${storyId}/votes`;
  try {
    const voterId = getBrowserVoterId();
    const voteRef = doc(db, 'stories', storyId, 'votes', voterId);
    return await runTransaction(db, async (transaction) => {
      const vote = await transaction.get(voteRef);
      if (vote.exists()) return false;
      transaction.set(voteRef, { createdAt: serverTimestamp() });
      return true;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeStoryComments(
  storyId: string,
  onComments: (comments: StoryComment[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = `stories/${storyId}/comments`;
  return onSnapshot(
    query(collection(db, 'stories', storyId, 'comments'), orderBy('createdAt', 'desc'), limit(100)),
    (snapshot) => {
      onComments(
        snapshot.docs.map((comment) => ({
          id: comment.id,
          ...(comment.data() as Omit<StoryComment, 'id'>),
        }))
      );
    },
    (error) => {
      console.error(`Firestore listener error at ${path}:`, error);
      onError(error);
    }
  );
}

export async function addStoryComment(
  storyId: string,
  values: Pick<StoryComment, 'name' | 'batch' | 'text'>
): Promise<void> {
  const path = `stories/${storyId}/comments`;
  try {
    const uid = await ensurePublicUser();
    await addDoc(collection(db, 'stories', storyId, 'comments'), {
      uid,
      name: values.name.trim(),
      batch: values.batch.trim(),
      text: values.text.trim(),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteStoryComment(storyId: string, commentId: string): Promise<void> {
  const path = `stories/${storyId}/comments/${commentId}`;
  try {
    await deleteDoc(doc(db, 'stories', storyId, 'comments', commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Public Writes
// ---------------------------------------------------------------------------
export async function createSubmission(
  values: SubmissionFormValues,
  photoUrl: string,
  proofUrl: string
): Promise<string> {
  const path = 'submissions';
  try {
    const payload = {
      nameEn: values.nameEn.trim(),
      nameBn: (values.nameBn || '').trim(),
      photoUrl: photoUrl || '',
      hscBatch: values.hscBatch.trim(),
      admissionYear: Number(values.admissionYear),
      college: FIXED_COLLEGE,
      category: values.category,
      institution: values.institution.trim(),
      unit: (values.unit || '').trim(),
      subject: (values.subject || '').trim(),
      meritPosition: values.meritPosition ?? null,
      story: (values.story || '').trim(),
      advice: (values.advice || '').trim(),
      whatsappNumber: (values.whatsappNumber || '').trim(),
      facebookUrl: (values.facebookUrl || '').trim(),
      publicEmail: (values.publicEmail || '').trim().toLowerCase(),
      phone: (values.phone || '').trim(),
      email: (values.email || '').trim().toLowerCase(),
      proofUrl: proofUrl || '',
      proofVerified: false,
      submittedByName: values.selfSubmitted ? '' : (values.submittedByName || '').trim(),
      selfSubmitted: Boolean(values.selfSubmitted),
      consent: true,
      status: 'pending' as const,
      submittedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, path), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createReport(values: ReportFormValues): Promise<string> {
  const path = 'reports';
  try {
    const ref = await addDoc(collection(db, path), {
      storyId: (values.storyId || '').trim(),
      storyTitle: (values.storyTitle || '').trim(),
      reporterName: values.reporterName.trim(),
      reporterEmail: values.reporterEmail.trim().toLowerCase(),
      type: values.type,
      message: values.message.trim(),
      status: 'open' as const,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------------------------------------------------------------------------
// Visit Counter (once per browser per hour, Asia/Dhaka date)
// ---------------------------------------------------------------------------
const VISIT_COOLDOWN_MS = 60 * 60 * 1000;
const LAST_VISIT_STORAGE_KEY = 'gscitc_last_visit_at';

export function subscribeTodayVisits(onCount: (count: number) => void): Unsubscribe {
  const today = getDhakaDateString();
  const ref = doc(db, 'visits', today);
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as { count?: number };
        onCount(typeof data.count === 'number' ? data.count : 0);
      } else {
        onCount(0);
      }
    },
    (error) => {
      console.warn('Visit listener error:', error.message);
    }
  );
}

export async function recordSessionVisit(): Promise<void> {
  const today = getDhakaDateString();
  const now = Date.now();
  try {
    const lastVisitAt = Number(localStorage.getItem(LAST_VISIT_STORAGE_KEY));
    if (Number.isFinite(lastVisitAt) && now - lastVisitAt < VISIT_COOLDOWN_MS) return;
    localStorage.setItem(LAST_VISIT_STORAGE_KEY, String(now));
  } catch {
    console.warn('Could not check visit cooldown because browser storage is unavailable.');
    return;
  }

  const ref = doc(db, 'visits', today);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        tx.set(ref, {
          count: 1,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.update(ref, {
          count: increment(1),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    console.warn('Could not record visit:', error);
  }
}

export async function fetchLast30DaysVisits(): Promise<VisitDay[]> {
  const dates = getLastNDhakaDates(30);
  const path = 'visits';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('count', '>=', 0), limit(60))
    );
    const map = new Map<string, number>();
    for (const d of snap.docs) {
      const data = d.data() as { count?: number };
      map.set(d.id, typeof data.count === 'number' ? data.count : 0);
    }
    return dates.map((date) => ({ date, count: map.get(date) ?? 0 }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---------------------------------------------------------------------------
// Admin Operations (protected by Firestore rules + isAdmin())
// ---------------------------------------------------------------------------
export async function fetchAllSubmissions(maxCount = 400): Promise<Submission[]> {
  const path = 'submissions';
  try {
    const q = query(collection(db, path), orderBy('submittedAt', 'desc'), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) =>
      normalizeLegacyCategory({ id: d.id, ...(d.data() as Omit<Submission, 'id'>) })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllAdminStories(maxCount = 400): Promise<Story[]> {
  const path = 'stories';
  try {
    const q = query(collection(db, path), orderBy('publishedAt', 'desc'), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) =>
      normalizeLegacyCategory({ id: d.id, ...(d.data() as Omit<Story, 'id'>) })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchStoryUpvoteCount(storyId: string): Promise<number> {
  const path = `stories/${storyId}/votes`;
  try {
    const snapshot = await getCountFromServer(collection(db, 'stories', storyId, 'votes'));
    return snapshot.data().count;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllReports(maxCount = 200): Promise<ReportItem[]> {
  const path = 'reports';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReportItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveSiteSettings(settings: Omit<SiteSettings, 'updatedAt'>): Promise<void> {
  const path = 'settings/global';
  try {
    await setDoc(doc(db, 'settings', 'global'), {
      featuredYear: Number(settings.featuredYear),
      featuredLimitPerGroup: Number(settings.featuredLimitPerGroup),
      institutions: settings.institutions,
      institutionsByCategory: settings.institutionsByCategory ?? {},
      units: settings.units,
      colleges: [FIXED_COLLEGE],
      years: settings.years.map(Number).sort((a, b) => b - a),
      siteDomain: (settings.siteDomain || '').trim().slice(0, 200),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function approveSubmission(
  sub: Submission,
  overrides?: Partial<Submission> & { verified?: boolean }
): Promise<string> {
  const merged = { ...sub, ...overrides };
  const targetStoryId = merged.storyId || sub.id;
  const storyRef = doc(db, 'stories', targetStoryId);
  const subRef = doc(db, 'submissions', sub.id);

  try {
    const existingStory = await getDoc(storyRef);
    const storyPayload = {
      nameEn: merged.nameEn.trim(),
      nameBn: (merged.nameBn || '').trim(),
      photoUrl: merged.photoUrl || '',
      hscBatch: merged.hscBatch.trim(),
      admissionYear: Number(merged.admissionYear),
      college: FIXED_COLLEGE,
      category: merged.category,
      institution: merged.institution.trim(),
      unit: (merged.unit || '').trim(),
      subject: (merged.subject || '').trim(),
      meritPosition: merged.meritPosition ?? null,
      story: (merged.story || '').trim(),
      advice: (merged.advice || '').trim(),
      whatsappNumber: (merged.whatsappNumber || '').trim(),
      facebookUrl: (merged.facebookUrl || '').trim(),
      publicEmail: (merged.publicEmail || '').trim().toLowerCase(),
      submittedByName: merged.selfSubmitted ? '' : (merged.submittedByName || '').trim(),
      selfSubmitted: Boolean(merged.selfSubmitted),
      consent: Boolean(merged.consent),
      verified: Boolean(overrides?.verified ?? merged.proofVerified ?? false),
      featuredPin: existingStory.exists()
        ? Boolean((existingStory.data() as Story).featuredPin)
        : false,
      featuredHidden: existingStory.exists()
        ? Boolean((existingStory.data() as Story).featuredHidden)
        : false,
      viewCount: existingStory.exists()
        ? (existingStory.data() as Story).viewCount ?? 0
        : 0,
      publishedAt: existingStory.exists()
        ? (existingStory.data() as Story).publishedAt ?? serverTimestamp()
        : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const batch = writeBatch(db);
    batch.set(storyRef, storyPayload);
    batch.update(subRef, {
      ...buildSubmissionEditableFields({ ...merged, college: FIXED_COLLEGE }),
      proofVerified: Boolean(overrides?.verified ?? merged.proofVerified ?? false),
      status: 'approved' as SubmissionStatus,
      rejectionNote: '',
      storyId: targetStoryId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return targetStoryId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `submissions/${sub.id}`);
  }
}

function buildSubmissionEditableFields(sub: Submission) {
  return {
    nameEn: sub.nameEn.trim(),
    nameBn: (sub.nameBn || '').trim(),
    photoUrl: sub.photoUrl || '',
    hscBatch: sub.hscBatch.trim(),
    admissionYear: Number(sub.admissionYear),
    college: sub.college.trim() || FIXED_COLLEGE,
    category: sub.category,
    institution: sub.institution.trim(),
    unit: (sub.unit || '').trim(),
    subject: (sub.subject || '').trim(),
    meritPosition: sub.meritPosition ?? null,
    story: (sub.story || '').trim(),
    advice: (sub.advice || '').trim(),
    whatsappNumber: (sub.whatsappNumber || '').trim(),
    facebookUrl: (sub.facebookUrl || '').trim(),
    publicEmail: (sub.publicEmail || '').trim().toLowerCase(),
    phone: (sub.phone || '').trim(),
    email: (sub.email || '').trim(),
    proofUrl: sub.proofUrl || '',
    submittedByName: sub.selfSubmitted ? '' : (sub.submittedByName || '').trim(),
    selfSubmitted: Boolean(sub.selfSubmitted),
    consent: Boolean(sub.consent),
  };
}

export async function updateSubmissionDetails(
  sub: Submission,
  updates: Partial<Submission>
): Promise<void> {
  const path = `submissions/${sub.id}`;
  const merged = { ...sub, ...updates };
  try {
    await updateDoc(doc(db, 'submissions', sub.id), {
      ...buildSubmissionEditableFields(merged),
      proofVerified: Boolean(merged.proofVerified ?? false),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function rejectSubmission(subId: string, note: string): Promise<void> {
  const path = `submissions/${subId}`;
  try {
    await updateDoc(doc(db, 'submissions', subId), {
      status: 'rejected' as SubmissionStatus,
      rejectionNote: note.trim().slice(0, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function softDeleteSubmission(sub: Submission): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'submissions', sub.id), {
    status: 'deleted' as SubmissionStatus,
    updatedAt: serverTimestamp(),
  });
  if (sub.storyId) {
    batch.delete(doc(db, 'stories', sub.storyId));
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `submissions/${sub.id}`);
  }
}

export async function restoreSubmission(subId: string): Promise<void> {
  const path = `submissions/${subId}`;
  try {
    await updateDoc(doc(db, 'submissions', subId), {
      status: 'pending' as SubmissionStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function permanentlyDeleteSubmission(sub: Submission): Promise<void> {
  try {
    await deleteDoc(doc(db, 'submissions', sub.id));
    if (sub.storyId) {
      await deleteDoc(doc(db, 'stories', sub.storyId));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `submissions/${sub.id}`);
  }
}

export async function updateStoryFields(
  storyId: string,
  updates: Partial<Pick<Story, 'featuredPin' | 'featuredHidden' | 'verified' | 'nameEn' | 'nameBn' | 'college' | 'institution' | 'unit' | 'subject' | 'meritPosition' | 'admissionYear' | 'category' | 'story' | 'advice' | 'whatsappNumber' | 'photoUrl' | 'publicEmail' | 'submittedByName' | 'selfSubmitted'>>
): Promise<void> {
  const path = `stories/${storyId}`;
  try {
    await updateDoc(doc(db, 'stories', storyId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function unpublishStory(storyId: string, linkedSubmissionId?: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'stories', storyId));
    if (linkedSubmissionId) {
      await updateDoc(doc(db, 'submissions', linkedSubmissionId), {
        status: 'pending' as SubmissionStatus,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `stories/${storyId}`);
  }
}

export async function updateReportStatus(reportId: string, status: ReportStatus): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'reports', reportId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface BulkStoryDraft {
  nameEn: string;
  nameBn?: string;
  hscBatch: string;
  admissionYear: number;
  category: Story['category'];
  institution: string;
  unit?: string;
  subject?: string;
  meritPosition?: number | null;
  story?: string;
  advice?: string;
  submittedByName?: string;
  selfSubmitted?: boolean;
}

export async function bulkPublishStories(
  drafts: BulkStoryDraft[],
  existingStories: Story[],
  options: { verified?: boolean } = {}
): Promise<{ addedCount: number; skippedCount: number }> {
  const makeKey = (nameEn: string, admissionYear: number, unit?: string) =>
    `${nameEn.trim().toLowerCase()}|${admissionYear}|${(unit || '').trim().toLowerCase()}`;

  const existingKeys = new Set<string>(
    existingStories.map((s) => makeKey(s.nameEn, s.admissionYear, s.unit))
  );

  const toCreate: BulkStoryDraft[] = [];
  let skippedCount = 0;

  for (const d of drafts) {
    const cleanName = d.nameEn.trim();
    const cleanInst = d.institution.trim();
    if (cleanName.length < 2 || cleanInst.length < 2) {
      skippedCount += 1;
      continue;
    }
    const key = makeKey(cleanName, Number(d.admissionYear), d.unit);
    if (existingKeys.has(key)) {
      skippedCount += 1;
      continue;
    }
    existingKeys.add(key);
    toCreate.push(d);
  }

  const CHUNK_SIZE = 400;
  try {
    for (let i = 0; i < toCreate.length; i += CHUNK_SIZE) {
      const chunk = toCreate.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const item of chunk) {
        const ref = doc(collection(db, 'stories'));
        const merit =
          typeof item.meritPosition === 'number' &&
          Number.isInteger(item.meritPosition) &&
          item.meritPosition >= 1 &&
          item.meritPosition <= 200000
            ? item.meritPosition
            : null;
        batch.set(ref, {
          nameEn: item.nameEn.trim().slice(0, 100),
          nameBn: (item.nameBn || '').trim().slice(0, 120),
          photoUrl: '',
          hscBatch: item.hscBatch.trim(),
          admissionYear: Number(item.admissionYear),
          college: FIXED_COLLEGE,
          category: item.category,
          institution: item.institution.trim().slice(0, 140),
          unit: (item.unit || '').trim().slice(0, 80),
          subject: (item.subject || '').trim().slice(0, 140),
          meritPosition: merit,
          story: (item.story || '').trim().slice(0, 6000),
          advice: (item.advice || '').trim().slice(0, 2500),
          facebookUrl: '',
          submittedByName: item.selfSubmitted ? '' : (item.submittedByName || '').trim().slice(0, 100),
          selfSubmitted: Boolean(item.selfSubmitted),
          consent: true,
          verified: Boolean(options.verified),
          featuredPin: false,
          featuredHidden: false,
          viewCount: 0,
          publishedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
    return { addedCount: toCreate.length, skippedCount };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'stories');
  }
}

/**
 * Simple client-side duplicate detector warning admins about likely matching submissions.
 */
export function findDuplicateSubmissionIds(submissions: Submission[]): Set<string> {
  const seen = new Map<string, string[]>();
  const duplicates = new Set<string>();

  for (const s of submissions) {
    if (s.status === 'deleted') continue;
    const emailKey = s.email.trim().toLowerCase();
    const phoneKey = s.phone.replace(/\D/g, '');
    const keys = [
      ...(emailKey ? [`e:${emailKey}|${s.admissionYear}`] : []),
      ...(phoneKey ? [`p:${phoneKey}|${s.admissionYear}`] : []),
      `n:${s.nameEn.trim().toLowerCase()}|${s.institution.trim().toLowerCase()}|${s.admissionYear}`,
    ];
    for (const k of keys) {
      const list = seen.get(k) ?? [];
      list.push(s.id);
      seen.set(k, list);
    }
  }

  for (const list of seen.values()) {
    if (list.length > 1) {
      for (const id of list) duplicates.add(id);
    }
  }
  return duplicates;
}
