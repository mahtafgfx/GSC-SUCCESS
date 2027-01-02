import { useEffect, useState, type ChangeEvent, type DragEvent } from 'react';
import { AlertTriangle, CheckCircle2, Save, Upload, X, XCircle } from 'lucide-react';
import { isCloudinaryConfigured, uploadToCloudinary } from '../../config/cloudinary';
import { FIXED_COLLEGE, getInstitutionsByCategory } from '../../data/catalogs';
import { cropAndCompressImage, type CropResult } from '../../lib/imageProcessor';
import type { SiteSettings, Story, StoryCategory, Submission } from '../../types';

interface AdminEditModalCommonProps {
  settings: SiteSettings;
  onClose: () => void;
}

type AdminEditModalProps = AdminEditModalCommonProps &
  (
    | {
        mode?: 'submission';
        submission: Submission;
        onSaveOnly: (draft: Partial<Submission>) => Promise<void>;
        onApprove: (draft: Partial<Submission> & { verified: boolean }) => Promise<void>;
        onReject?: (submission: Submission) => void;
      }
    | {
        mode: 'published-story';
        submission: Story;
        onSaveStory: (draft: Partial<Story>) => Promise<void>;
      }
  );

export function AdminEditModal(props: AdminEditModalProps) {
  const { submission, settings, onClose } = props;
  const isPublishedStory = props.mode === 'published-story';
  const submissionStatus = 'status' in submission ? submission.status : undefined;
  const proofUrl = 'proofUrl' in submission ? submission.proofUrl : undefined;
  const subtitle =
    'phone' in submission
      ? `${submission.phone || 'No phone'} · ${submission.email || 'No email'}`
      : `${submission.institution} · ${submission.category}`;
  const [nameEn, setNameEn] = useState(submission.nameEn);
  const [nameBn, setNameBn] = useState(submission.nameBn || '');
  const [photoUrl, setPhotoUrl] = useState(submission.photoUrl || '');
  const [hscBatch, setHscBatch] = useState(submission.hscBatch);
  const [admissionYear, setAdmissionYear] = useState(submission.admissionYear);
  const isLegacyOtherCollege = submission.college.trim() !== FIXED_COLLEGE;
  const [category, setCategory] = useState<StoryCategory>(submission.category);
  const [institution, setInstitution] = useState(submission.institution);
  const [unit, setUnit] = useState(submission.unit || '');
  const [subject, setSubject] = useState(submission.subject || '');
  const [meritPosition, setMeritPosition] = useState(
    typeof submission.meritPosition === 'number' ? String(submission.meritPosition) : ''
  );
  const [story, setStory] = useState(submission.story);
  const [advice, setAdvice] = useState(submission.advice || '');
  const [whatsappNumber, setWhatsappNumber] = useState(submission.whatsappNumber || '');
  const [facebookUrl, setFacebookUrl] = useState(submission.facebookUrl || '');
  const [publicEmail, setPublicEmail] = useState(submission.publicEmail || '');
  const [submittedByName, setSubmittedByName] = useState(submission.submittedByName || '');
  const [selfSubmitted, setSelfSubmitted] = useState(Boolean(submission.selfSubmitted));
  const [proofVerified, setProofVerified] = useState(
    'status' in submission ? Boolean(submission.proofVerified) : submission.verified
  );
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [photoDragOver, setPhotoDragOver] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoCrop, setPhotoCrop] = useState<CropResult | null>(null);
  const [photoProcessing, setPhotoProcessing] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offsetY, setOffsetY] = useState(-0.3);

  useEffect(() => {
    if (!photoFile) return;
    let active = true;
    setPhotoProcessing(true);
    setPhotoCrop(null);
    void cropAndCompressImage(photoFile, {
      square: true,
      maxDimension: 640,
      quality: 0.84,
      zoom,
      offsetY,
    })
      .then((result) => {
        if (!active) {
          URL.revokeObjectURL(result.previewUrl);
          return;
        }
        setPhotoCrop((previous) => {
          if (previous) URL.revokeObjectURL(previous.previewUrl);
          return result;
        });
        setUploadError('');
      })
      .catch((err) => {
        if (active) setUploadError(err instanceof Error ? err.message : 'Could not process photo');
      })
      .finally(() => {
        if (active) setPhotoProcessing(false);
      });
    return () => {
      active = false;
    };
  }, [photoFile, zoom, offsetY]);

  useEffect(
    () => () => {
      if (photoCrop) URL.revokeObjectURL(photoCrop.previewUrl);
    },
    [photoCrop]
  );

  const buildDraft = () => ({
    nameEn: nameEn.trim(),
    nameBn: nameBn.trim(),
    photoUrl: photoUrl.trim(),
    hscBatch: hscBatch.trim(),
    admissionYear: Number(admissionYear),
    college: submission.college.trim() || FIXED_COLLEGE,
    category,
    institution: institution.trim(),
    unit: unit.trim(),
    subject: subject.trim(),
    meritPosition: meritPosition.trim() ? Number(meritPosition) : null,
    story: story.trim(),
    advice: advice.trim(),
    whatsappNumber: whatsappNumber.trim(),
    facebookUrl: facebookUrl.trim(),
    publicEmail: publicEmail.trim().toLowerCase(),
    submittedByName: selfSubmitted ? '' : submittedByName.trim(),
    selfSubmitted,
  });

  const handleSave = async () => {
    setBusy(true);
    try {
      if (props.mode === 'published-story') {
        await props.onSaveStory({ ...buildDraft(), verified: proofVerified });
      } else {
        await props.onSaveOnly({ ...buildDraft(), proofVerified });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleApprove = async () => {
    if (props.mode === 'published-story') return;
    setBusy(true);
    try {
      await props.onApprove({
        ...buildDraft(),
        proofVerified,
        verified: proofVerified,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleReject = () => {
    if (props.mode !== 'published-story' && props.onReject) {
      props.onReject(props.submission);
    }
  };

  const selectPhotoFile = (file: File) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setUploadError('Please choose a JPG, PNG, or WebP image.');
      return;
    }
    setPhotoFile(file);
    setZoom(1);
    setOffsetY(-0.3);
    setUploadError('');
  };

  const uploadSelectedPhoto = async () => {
    if (uploading || !photoCrop) return;
    if (!isCloudinaryConfigured) {
      setUploadError('Cloudinary env variables are not configured.');
      return;
    }
    setUploading(true);
    setUploadError('');
    try {
      const res = await uploadToCloudinary(photoCrop.blob, 'admin-updated-photo.webp');
      setPhotoUrl(res.url);
      setPhotoFile(null);
      setPhotoCrop(null);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (file) selectPhotoFile(file);
    input.value = '';
  };

  const handlePhotoDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setPhotoDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) selectPhotoFile(file);
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex justify-end bg-[#090216]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={isPublishedStory ? 'Edit published story' : 'Review and edit submission'}
    >
      {/* Backdrop click closes */}
      <div className="hidden sm:block flex-1" onClick={onClose} aria-hidden="true" />

      {/* Slide-over side panel (full screen on mobile) */}
      <div className="relative flex h-full w-full flex-col border-l border-[#B794F6]/22 bg-[#14062B] shadow-2xl sm:max-w-xl">
        {/* Sticky Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#B794F6]/15 px-5 py-4">
          <div className="min-w-0">
            <h3 className="truncate text-lg font-semibold text-[#F5F0FF]">
              {isPublishedStory ? 'Edit published story' : 'Review & Edit'}
            </h3>
            <p className="truncate text-xs text-[#9884BF]">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#C6B6E8] hover:bg-[#2A1450] hover:text-[#F5F0FF]"
            aria-label="Close side panel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* Large Photo Preview + Proof */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'copy';
              setPhotoDragOver(true);
            }}
            onDragLeave={() => setPhotoDragOver(false)}
            onDrop={handlePhotoDrop}
            className={`flex flex-col gap-4 rounded-2xl border p-4 transition-colors sm:flex-row sm:items-start ${
              photoDragOver
                ? 'border-[#D3BCFF] bg-[#2A1450]/80'
                : 'border-[#B794F6]/18 bg-[#1A0B33]/70'
            }`}
          >
            <div className="mx-auto h-36 w-28 shrink-0 overflow-hidden rounded-xl border border-[#B794F6]/30 bg-[#100622] sm:mx-0">
              {photoCrop || photoUrl ? (
                <img
                  src={photoCrop?.previewUrl || photoUrl}
                  alt={nameEn}
                  className="h-full w-full object-cover object-top"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-[#9884BF]">
                  No photo
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0 space-y-2.5">
              <label className="block">
                <span className="text-xs font-medium text-[#C6B6E8]">Student photo URL</span>
                <input
                  type="url"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="https://..."
                  className="cosmic-input mt-1 min-h-[44px] py-2 text-base sm:text-xs"
                />
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#B794F6]/25 px-3 text-xs font-medium text-[#D3BCFF] hover:bg-[#2A1450]">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{photoFile ? 'Choose another photo' : 'Replace photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
                {photoFile && (
                  <button
                    type="button"
                    disabled={uploading || photoProcessing || !photoCrop}
                    onClick={() => void uploadSelectedPhoto()}
                    className="inline-flex min-h-[40px] items-center rounded-lg bg-[#B794F6] px-3 text-xs font-semibold text-[#14062B] hover:bg-[#D3BCFF] disabled:opacity-50"
                  >
                    {uploading ? 'Uploading...' : photoProcessing ? 'Preparing...' : 'Upload photo'}
                  </button>
                )}
                {proofUrl && (
                  <a
                    href={proofUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center rounded-lg border border-[#B794F6]/25 px-3 text-xs text-[#D3BCFF] hover:bg-[#2A1450]"
                  >
                    Open proof
                  </a>
                )}
              </div>
              <p className="text-xs text-[#9884BF]">
                Drag and drop a JPG, PNG, or WebP photo here, or choose a file.
              </p>
              {photoFile && (
                <div className="grid max-w-sm grid-cols-1 gap-2 sm:grid-cols-2">
                  <label className="text-xs text-[#9884BF]">
                    Zoom
                    <input
                      type="range"
                      min={1}
                      max={2.2}
                      step={0.05}
                      value={zoom}
                      onChange={(e) => setZoom(Number(e.target.value))}
                      className="mt-1 block w-full accent-[#B794F6]"
                    />
                  </label>
                  <label className="text-xs text-[#9884BF]">
                    Vertical crop
                    <input
                      type="range"
                      min={-1}
                      max={1}
                      step={0.05}
                      value={offsetY}
                      onChange={(e) => setOffsetY(Number(e.target.value))}
                      className="mt-1 block w-full accent-[#B794F6]"
                    />
                  </label>
                </div>
              )}
              {uploadError && <p className="text-xs text-rose-300">{uploadError}</p>}
              <label className="flex min-h-[36px] cursor-pointer items-center gap-2 text-xs text-[#E8DCFF]">
                <input
                  type="checkbox"
                  checked={proofVerified}
                  onChange={(e) => setProofVerified(e.target.checked)}
                  className="h-4 w-4 accent-[#B794F6]"
                />
                <span>Mark as Verified achievement</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs text-[#C6B6E8]">Name (English)</span>
              <input
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className="cosmic-input mt-1 min-h-[44px] py-2 text-base sm:text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[#C6B6E8]">Name (Bangla)</span>
              <input
                value={nameBn}
                onChange={(e) => setNameBn(e.target.value)}
                className="cosmic-input mt-1 min-h-[44px] py-2 text-base sm:text-sm"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-[#C6B6E8]">HSC Batch</span>
              <input
                value={hscBatch}
                onChange={(e) => setHscBatch(e.target.value)}
                className="cosmic-input mt-1 min-h-[44px] py-2 text-base sm:text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[#C6B6E8]">Admission Year</span>
              <select
                value={admissionYear}
                onChange={(e) => setAdmissionYear(Number(e.target.value))}
                className="cosmic-input mt-1 min-h-[44px] py-2 text-base sm:text-sm"
              >
                {settings.years.map((y) => (
                  <option key={y} value={y} className="bg-[#1A0B33]">
                    {y}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-[#C6B6E8]">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as StoryCategory)}
                className="cosmic-input mt-1 min-h-[44px] py-2 text-base sm:text-sm"
              >
                <option value="Medical" className="bg-[#1A0B33]">Medical</option>
                <option value="University" className="bg-[#1A0B33]">University</option>
                <option value="Abroad University" className="bg-[#1A0B33]">Abroad University</option>
                <option value="Private University" className="bg-[#1A0B33]">Private University</option>
                <option value="Engineering" className="bg-[#1A0B33]">Engineering</option>
                <option value="Other" className="bg-[#1A0B33]">Other</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-[#C6B6E8]">Merit Position</span>
              <input
                type="number"
                value={meritPosition}
                onChange={(e) => setMeritPosition(e.target.value)}
                className="cosmic-input mt-1 min-h-[44px] py-2 text-base sm:text-sm tabular-nums"
              />
            </label>
          </div>

          <div className="space-y-3">
            {isLegacyOtherCollege && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
                <p>
                  This record lists <strong>{submission.college}</strong>.{' '}
                  {isPublishedStory ? 'Saving sets it to' : 'Approving sets it to'}{' '}
                  <strong>{FIXED_COLLEGE}</strong>.
                </p>
              </div>
            )}
            <label className="block">
              <span className="text-xs text-[#C6B6E8]">Institution</span>
              {category === 'Other' ? (
                <input
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  className="cosmic-input mt-1 min-h-[44px] py-2 text-base sm:text-sm"
                />
              ) : (
                <>
                  <input
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    list="admin-institutions-catalog"
                    className="cosmic-input mt-1 min-h-[44px] py-2 text-base sm:text-sm"
                  />
                  <datalist id="admin-institutions-catalog">
                    {getInstitutionsByCategory(category, settings.institutionsByCategory).map((inst) => (
                      <option key={inst} value={inst} />
                    ))}
                  </datalist>
                </>
              )}
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs text-[#C6B6E8]">Unit</span>
              <input
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="cosmic-input mt-1 min-h-[44px] py-2 text-base sm:text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[#C6B6E8]">Subject</span>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="cosmic-input mt-1 min-h-[44px] py-2 text-base sm:text-sm"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs text-[#C6B6E8]">Facebook URL</span>
            <input
              value={facebookUrl}
              onChange={(e) => setFacebookUrl(e.target.value)}
              className="cosmic-input mt-1 min-h-[44px] py-2 text-base sm:text-sm"
            />
          </label>

          <label className="block">
            <span className="text-xs text-[#C6B6E8]">WhatsApp number (optional)</span>
            <input
              type="tel"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              className="cosmic-input mt-1 min-h-[44px] py-2 text-base sm:text-sm"
            />
          </label>

          <label className="block">
            <span className="text-xs text-[#C6B6E8]">Public email (optional)</span>
            <input
              type="email"
              value={publicEmail}
              onChange={(e) => setPublicEmail(e.target.value)}
              className="cosmic-input mt-1 min-h-[44px] py-2 text-base sm:text-sm"
            />
          </label>

          <label className="block">
            <span className="text-xs text-[#C6B6E8]">Admission journey</span>
            <textarea
              rows={4}
              value={story}
              onChange={(e) => setStory(e.target.value)}
              className="cosmic-input mt-1 text-base sm:text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#C6B6E8]">Advice for juniors</span>
            <textarea
              rows={2}
              value={advice}
              onChange={(e) => setAdvice(e.target.value)}
              className="cosmic-input mt-1 text-base sm:text-sm"
            />
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 items-end">
            <label className="block">
              <span className="text-xs text-[#C6B6E8]">Added by (optional)</span>
              <input
                value={submittedByName}
                disabled={selfSubmitted}
                onChange={(e) => setSubmittedByName(e.target.value)}
                placeholder="Mahtaf Hossain"
                className="cosmic-input mt-1 min-h-[44px] py-2 text-base sm:text-sm disabled:opacity-50"
              />
            </label>
            <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-xs text-[#E8DCFF]">
              <input
                type="checkbox"
                checked={selfSubmitted}
                onChange={(e) => {
                  setSelfSubmitted(e.target.checked);
                  if (e.target.checked) setSubmittedByName('');
                }}
                className="h-4 w-4 accent-[#B794F6]"
              />
              <span>Self added</span>
            </label>
          </div>
        </div>

        {/* Fixed Bottom Action Bar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-[#B794F6]/15 bg-[#100622]/95 px-5 py-4">
          <button
            type="button"
            disabled={busy || uploading}
            onClick={handleSave}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#B794F6]/30 bg-[#1A0B33] px-4 py-2 text-sm font-medium text-[#E8DCFF] hover:bg-[#2A1450] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            Save
          </button>

          {props.mode !== 'published-story' && (
            <div className="flex items-center gap-2.5">
              {props.onReject &&
                submissionStatus !== 'rejected' &&
                submissionStatus !== 'deleted' && (
                  <button
                    type="button"
                    disabled={busy || uploading}
                    onClick={handleReject}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-rose-400/35 px-4 py-2 text-sm font-medium text-rose-200 hover:bg-rose-500/15 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </button>
                )}
              <button
                type="button"
                disabled={busy || uploading}
                onClick={handleApprove}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#B794F6] px-5 py-2 text-sm font-semibold text-[#14062B] hover:bg-[#D3BCFF] disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                {submissionStatus === 'approved' ? 'Republish' : 'Approve'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
