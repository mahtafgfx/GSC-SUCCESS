import type { Timestamp } from 'firebase/firestore';

export type StoryCategory =
  | 'Medical'
  | 'University'
  | 'Abroad University'
  | 'Private University'
  | 'Engineering'
  | 'Other';
export type SubmissionStatus = 'pending' | 'approved' | 'rejected' | 'deleted';
export type ReportType = 'mistake' | 'removal' | 'other';
export type ReportStatus = 'open' | 'resolved' | 'dismissed';
export type Language = 'en' | 'bn';

export interface Story {
  id: string;
  nameEn: string;
  nameBn?: string;
  photoUrl?: string;
  hscBatch: string;
  admissionYear: number;
  college: string;
  category: StoryCategory;
  institution: string;
  unit?: string;
  subject?: string;
  meritPosition?: number | null;
  story: string;
  advice?: string;
  whatsappNumber?: string;
  facebookUrl?: string;
  publicEmail?: string;
  submittedByName?: string;
  selfSubmitted?: boolean;
  consent: boolean;
  verified: boolean;
  featuredPin: boolean;
  featuredHidden: boolean;
  viewCount?: number;
  publishedAt: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Submission {
  id: string;
  nameEn: string;
  nameBn?: string;
  photoUrl?: string;
  hscBatch: string;
  admissionYear: number;
  college: string;
  category: StoryCategory;
  institution: string;
  unit?: string;
  subject?: string;
  meritPosition?: number | null;
  story: string;
  advice?: string;
  whatsappNumber?: string;
  facebookUrl?: string;
  publicEmail?: string;
  phone: string;
  email: string;
  proofUrl?: string;
  proofVerified?: boolean;
  submittedByName?: string;
  selfSubmitted?: boolean;
  consent: boolean;
  status: SubmissionStatus;
  rejectionNote?: string;
  storyId?: string;
  submittedAt: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SiteSettings {
  featuredYear: number;
  featuredLimitPerGroup: number;
  institutions: string[];
  institutionsByCategory?: Partial<Record<StoryCategory, string[]>>;
  units: string[];
  colleges: string[];
  years: number[];
  siteDomain?: string;
  updatedAt?: Timestamp | null;
}

export interface VisitDay {
  date: string; // YYYY-MM-DD in Asia/Dhaka
  count: number;
}

export interface ReportItem {
  id: string;
  storyId?: string;
  storyTitle?: string;
  reporterName: string;
  reporterEmail: string;
  type: ReportType;
  message: string;
  status: ReportStatus;
  createdAt: Timestamp | null;
}

export interface StoryComment {
  id: string;
  uid: string;
  name: string;
  batch: string;
  text: string;
  createdAt: Timestamp | null;
}

export type PosterSize = 'square' | 'portrait';
export type PosterTemplate =
  | 'purple-night'
  | 'clean-light'
  | 'gold-celebration'
  | 'royal-navy-gold'
  | 'emerald-luxe'
  | 'rose-gold'
  | 'midnight-silver'
  | 'ocean-teal'
  | 'university-custom';
export type PageLogo = 'none' | 'gsc-planet' | 'gscian-system' | 'gsc-radiantz';
export type PosterPerPage = 'auto' | 1 | 4 | 6 | 9 | 12 | 16;
