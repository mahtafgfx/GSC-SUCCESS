import { useMemo, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Upload, X } from 'lucide-react';
import { MEDICAL_INSTITUTIONS, getInstitutionShortName } from '../../data/catalogs';
import type { BulkStoryDraft } from '../../lib/firestore';
import type { Story, StoryCategory } from '../../types';
import { GlassCard } from '../ui/Primitives';

const PRESET_MEDICAL_2026_TSV = `1\tTanvir Hasan Hasib\tতানভীর হাসান হাসিব\t88\tDhaka Medical College
2\tKandokar Abdul Kader Miraj\tখন্দকার আব্দুল কাদের মিরাজ\t141\tDhaka Medical College
3\tJahidul Jahid\tজাহিদুল জাহিদ\t218*\tDhaka Medical College
4\tAbdur Rob\tআব্দুর রব\t744*\tRajshahi Medical College
5\tAjay Das\tঅজয় দাস\t784\tMugda Medical College
6\tMd. Mahin Islam\tমো. মাহিন ইসলাম\t897\tMugda Medical College
7\tNadim Raj Nobo\tনাদিম রাজ নব\t1305*\tChattogram Medical College
8\tAsib Hossen\tআসিব হোসেন\t2320\tJashore Medical College
9\tImtiyaz Rahman\tইমতিয়াজ রহমান\t2333\tKhulna Medical College
10\tSB Sompod\tএসবি সম্পদ\t3775\tManikganj Medical College
11\tAtik Khan\tআতিক খান\t3829\tNoakhali Medical College
12\tSalauddin Al Sakib\tসালাউদ্দিন আল সাকিব\t4020\tTangail Medical College
13\tNafis Al Wasi\tনাফিস আল ওয়াসি\t5037*\tChandpur Medical College
14\tJabid Hasnat Jawad\tজাবিদ হাসনাত জাওয়াদ\t5088\tNaogaon Medical College
15\tAbdullahel Mahmud Alvi\tআব্দুল্লাহেল মাহমুদ আলভী\t5419\tSir Salimullah Medical College (Dental Unit)
16\tFarhan Ahmed Omi\tফারহান আহমেদ অমি\t5557*\tRajshahi Medical College (Dental Unit)`;

function normalizeMedicalInstitution(raw: string): string {
  const trimmed = raw.trim();
  if (/\bdental\b/i.test(trimmed)) return trimmed;
  const lower = trimmed.toLowerCase();
  const match = MEDICAL_INSTITUTIONS.find((inst) => {
    const base = inst.toLowerCase().replace(/\s*\([^)]*\)\s*/g, '').trim();
    return base === lower || inst.toLowerCase() === lower;
  });
  return match ?? trimmed;
}

interface ParsedRow {
  rowNum: number;
  draft: BulkStoryDraft;
  rawMerit: string;
  isDuplicate: boolean;
  hasStar: boolean;
}

function parseRows(
  text: string,
  opts: {
    admissionYear: number;
    hscBatch: string;
    category: StoryCategory;
    existingKeys: Set<string>;
  }
): ParsedRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const seenInBatch = new Set<string>();
  const rows: ParsedRow[] = [];

  lines.forEach((line, idx) => {
    // Prefer tab-separated; fallback to 2+ spaces
    let parts = line.split('\t').map((p) => p.trim());
    if (parts.length < 4) {
      parts = line.split(/\s{2,}/).map((p) => p.trim());
    }
    if (parts.length < 4) return;

    // Optional leading serial column
    let offset = 0;
    if (/^\d+\.?$/.test(parts[0]) && parts.length >= 5) {
      offset = 1;
    }

    const nameEn = (parts[offset] || '').trim();
    const nameBn = (parts[offset + 1] || '').trim();
    const rawMerit = (parts[offset + 2] || '').trim();
    const rawInst = (parts[offset + 3] || '').trim();

    if (nameEn.length < 2 || rawInst.length < 2) return;

    const hasStar = rawMerit.includes('*');
    const numericMerit = Number.parseInt(rawMerit.replace(/[^\d]/g, ''), 10);
    const meritPosition =
      Number.isInteger(numericMerit) && numericMerit >= 1 && numericMerit <= 200000
        ? numericMerit
        : null;

    const isDental = /\bdental\b/i.test(rawInst);
    const institution =
      opts.category === 'Medical' ? normalizeMedicalInstitution(rawInst) : rawInst;
    const unit = opts.category === 'Medical' ? (isDental ? 'BDS' : 'MBBS') : '';
    const subject = opts.category === 'Medical' ? (isDental ? 'BDS' : 'MBBS') : '';

    const story = hasStar ? `Merit position listed as ${rawMerit}.` : '';

    const key = `${nameEn.toLowerCase()}|${opts.admissionYear}|${unit.toLowerCase()}`;
    const isDuplicate = opts.existingKeys.has(key) || seenInBatch.has(key);
    seenInBatch.add(key);

    rows.push({
      rowNum: idx + 1,
      rawMerit,
      hasStar,
      isDuplicate,
      draft: {
        nameEn,
        nameBn,
        hscBatch: opts.hscBatch.trim() || String(opts.admissionYear),
        admissionYear: opts.admissionYear,
        category: opts.category,
        institution,
        unit,
        subject,
        meritPosition,
        story,
        advice: '',
        submittedByName: '',
        selfSubmitted: false,
      },
    });
  });

  return rows;
}

interface BulkImportModalProps {
  existingStories: Story[];
  onClose: () => void;
  onPublish: (
    drafts: BulkStoryDraft[],
    options: { verified: boolean }
  ) => Promise<{ addedCount: number; skippedCount: number }>;
}

export function BulkImportModal({ existingStories, onClose, onPublish }: BulkImportModalProps) {
  const [rawText, setRawText] = useState(PRESET_MEDICAL_2026_TSV);
  const [admissionYear, setAdmissionYear] = useState(2026);
  const [hscBatch, setHscBatch] = useState('2026');
  const [category, setCategory] = useState<StoryCategory>('Medical');
  const [markVerified, setMarkVerified] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const existingKeys = useMemo(() => {
    const s = new Set<string>();
    for (const item of existingStories) {
      s.add(
        `${item.nameEn.trim().toLowerCase()}|${item.admissionYear}|${(item.unit || '').trim().toLowerCase()}`
      );
    }
    return s;
  }, [existingStories]);

  const parsedRows = useMemo(
    () =>
      parseRows(rawText, {
        admissionYear,
        hscBatch,
        category,
        existingKeys,
      }),
    [rawText, admissionYear, hscBatch, category, existingKeys]
  );

  const newRows = useMemo(() => parsedRows.filter((r) => !r.isDuplicate), [parsedRows]);
  const dupCount = parsedRows.length - newRows.length;

  const handlePublish = async () => {
    if (newRows.length === 0) return;
    setErrorMsg('');
    if (!/^\d{4}(-\d{2,4})?$/.test(hscBatch.trim())) {
      setErrorMsg('HSC Batch must look like 2026 or 2025-26.');
      return;
    }
    setPublishing(true);
    try {
      await onPublish(
        newRows.map((r) => r.draft),
        { verified: markVerified }
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to publish stories.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-[#090216]/85 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-import-title"
    >
      <GlassCard className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden p-0">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#B794F6]/15 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#B794F6]/25 bg-[#2A1450] text-[#D3BCFF]">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 id="bulk-import-title" className="text-lg font-semibold text-[#F5F0FF]">
                Bulk Import Stories
              </h2>
              <p className="text-xs text-[#C6B6E8]">
                Pre-loaded with your 16 Medical &amp; Dental students. Paste tab-separated rows anytime.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bulk import modal"
            className="rounded-lg p-1.5 text-[#C6B6E8] hover:bg-[#2A1450] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <label className="block">
              <span className="text-xs font-medium text-[#C6B6E8]">Admission Year</span>
              <input
                type="number"
                min={2000}
                max={2040}
                value={admissionYear}
                onChange={(e) => setAdmissionYear(Number(e.target.value) || 2026)}
                className="cosmic-input mt-1 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#C6B6E8]">HSC Batch</span>
              <input
                type="text"
                value={hscBatch}
                onChange={(e) => setHscBatch(e.target.value)}
                placeholder="2026"
                className="cosmic-input mt-1 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#C6B6E8]">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as StoryCategory)}
                className="cosmic-input mt-1 text-sm"
              >
                <option value="Medical">Medical</option>
                <option value="Engineering">Engineering</option>
                <option value="University">University</option>
                <option value="Abroad University">Abroad University</option>
                <option value="Agriculture University">Agriculture University</option>
                <option value="Other">Other</option>
              </select>
            </label>
            <label className="flex items-end pb-2.5 gap-2 text-xs text-[#E8DCFF] cursor-pointer">
              <input
                type="checkbox"
                checked={markVerified}
                onChange={(e) => setMarkVerified(e.target.checked)}
                className="h-4 w-4 accent-[#B794F6]"
              />
              <span>Mark as Verified</span>
            </label>
          </div>

          <label className="block">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#C6B6E8]">
                Rows (tab-separated: <span className="text-[#D3BCFF]"># | Name EN | Name BN | Merit | Institution</span>)
              </span>
              <button
                type="button"
                onClick={() => setRawText(PRESET_MEDICAL_2026_TSV)}
                className="text-[11px] font-medium text-[#B794F6] hover:text-[#D3BCFF]"
              >
                Reset 16 students
              </button>
            </div>
            <textarea
              rows={6}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              spellCheck={false}
              className="cosmic-input mt-1.5 font-mono text-xs leading-relaxed"
            />
          </label>

          {/* Preview table */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#F5F0FF]">
                Preview ({parsedRows.length} parsed)
              </span>
              <div className="flex items-center gap-3 tabular-nums">
                <span className="text-emerald-300">{newRows.length} new</span>
                {dupCount > 0 && (
                  <span className="text-amber-300">{dupCount} duplicate (will skip)</span>
                )}
              </div>
            </div>

            <div className="max-h-64 overflow-auto rounded-xl border border-[#B794F6]/15 bg-[#120526]/80">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-[#1E0C3D] text-[11px] uppercase tracking-wider text-[#C6B6E8]">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">English Name</th>
                    <th className="px-3 py-2">Bangla Name</th>
                    <th className="px-3 py-2">Merit</th>
                    <th className="px-3 py-2">Unit</th>
                    <th className="px-3 py-2">Institution</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#B794F6]/10 text-[#E8DCFF]">
                  {parsedRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-3 py-6 text-center text-[#9884BF]">
                        No valid rows found. Separate columns with tabs or double spaces.
                      </td>
                    </tr>
                  ) : (
                    parsedRows.map((row) => (
                      <tr
                        key={`${row.rowNum}-${row.draft.nameEn}`}
                        className={row.isDuplicate ? 'opacity-50' : ''}
                      >
                        <td className="px-3 py-2 tabular-nums text-[#9884BF]">{row.rowNum}</td>
                        <td className="px-3 py-2 font-medium whitespace-nowrap">{row.draft.nameEn}</td>
                        <td className="px-3 py-2 font-bengali whitespace-nowrap">
                          {row.draft.nameBn || '—'}
                        </td>
                        <td className="px-3 py-2 tabular-nums whitespace-nowrap">
                          {row.draft.meritPosition ?? '—'}
                          {row.hasStar && (
                            <span className="ml-1 text-amber-300" title="Asterisk note saved in story">
                              *
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-[#D3BCFF]">
                          {row.draft.unit || '—'}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          <span>{row.draft.institution}</span>
                          <span className="ml-1.5 text-[10px] text-[#9884BF]">
                            ({getInstitutionShortName(row.draft.institution)})
                          </span>
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          {row.isDuplicate ? (
                            <span className="text-amber-300">Skip</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" />
                              Ready
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {errorMsg && (
            <p className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#B794F6]/15 bg-[#16082E]/80 px-6 py-4">
          <p className="text-[11px] text-[#9884BF]">
            Merit positions marked with <span className="text-amber-300">*</span> keep their original note inside each story.
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={publishing}
              className="rounded-xl px-4 py-2 text-xs font-medium text-[#C6B6E8] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handlePublish()}
              disabled={publishing || newRows.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#B794F6] px-4 py-2 text-xs font-semibold text-[#14062B] hover:bg-[#D3BCFF] disabled:opacity-50 transition-colors"
            >
              <Upload className="h-3.5 w-3.5" />
              {publishing
                ? 'Publishing...'
                : `Publish ${newRows.length} ${newRows.length === 1 ? 'story' : 'stories'}`}
            </button>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
