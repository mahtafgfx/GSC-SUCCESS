import * as XLSX from 'xlsx';
import type { Submission } from '../types';

function submissionToRow(sub: Submission) {
  return {
    ID: sub.id,
    Status: sub.status,
    Name_English: sub.nameEn,
    Name_Bangla: sub.nameBn || '',
    HSC_Batch: sub.hscBatch,
    Admission_Year: sub.admissionYear,
    College: sub.college,
    Category: sub.category,
    Institution: sub.institution,
    Unit: sub.unit || '',
    Subject: sub.subject || '',
    Merit_Position: sub.meritPosition ?? '',
    Verified: sub.proofVerified ? 'Yes' : 'No',
    Consent: sub.consent ? 'Yes' : 'No',
    Phone: sub.phone,
    Email: sub.email,
    Facebook: sub.facebookUrl || '',
    Photo_URL: sub.photoUrl || '',
    Proof_URL: sub.proofUrl || '',
    Story: sub.story,
    Advice: sub.advice || '',
    Rejection_Note: sub.rejectionNote || '',
    Submitted_At: sub.submittedAt ? sub.submittedAt.toDate().toISOString() : '',
  };
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportSubmissionsCsv(submissions: Submission[], filename = 'gscitc-submissions.csv') {
  const rows = submissions.map(submissionToRow);
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(','),
    ...rows.map((row) => headers.map((h) => escapeCsvCell(row[h as keyof typeof row])).join(',')),
  ];
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename);
}

export function exportSubmissionsExcel(submissions: Submission[], filename = 'gscitc-submissions.xlsx') {
  const rows = submissions.map(submissionToRow);
  if (rows.length === 0) return;
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Submissions');
  XLSX.writeFile(workbook, filename);
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
