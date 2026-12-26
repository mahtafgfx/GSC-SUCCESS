import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  AlertTriangle,
  BookCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  EyeOff,
  Flag,
  Inbox,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Pin,
  RotateCcw,
  Search,
  Settings,
  Star,
  Trash2,
  ThumbsUp,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { auth } from '../config/firebase';
import { useApp } from '../context/AppContext';
import { DEFAULT_SETTINGS, FIXED_COLLEGE } from '../data/catalogs';
import { exportSubmissionsCsv, exportSubmissionsExcel } from '../lib/exportData';
import {
  approveSubmission,
  bulkPublishStories,
  fetchAllAdminStories,
  fetchAllReports,
  fetchAllSubmissions,
  fetchLast30DaysVisits,
  fetchStoryUpvoteCount,
  fetchSiteSettings,
  findDuplicateSubmissionIds,
  permanentlyDeleteSubmission,
  rejectSubmission,
  restoreSubmission,
  saveSiteSettings,
  softDeleteSubmission,
  unpublishStory,
  updateReportStatus,
  updateStoryFields,
  updateSubmissionDetails,
} from '../lib/firestore';
import { updatePageMeta } from '../lib/seo';
import type {
  ReportItem,
  SiteSettings,
  Story,
  StoryCategory,
  Submission,
  SubmissionStatus,
  VisitDay,
} from '../types';
import { AdminEditModal } from '../components/admin/AdminEditModal';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import { BulkImportModal } from '../components/admin/BulkImportModal';
import { ConfirmDialog, GlassCard, VerifiedBadge } from '../components/ui/Primitives';

type SidebarSection =
  | 'dashboard'
  | 'submissions'
  | 'published'
  | 'featured'
  | 'lists'
  | 'settings'
  | 'reports';

const PAGE_SIZE = 10;

export function AdminPage() {
  const { user, authReady, isAdmin, adminChecking, notify } = useApp();

  // Auth form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authMsg, setAuthMsg] = useState('');
  const [authErr, setAuthErr] = useState('');

  // Navigation & drawer
  const [section, setSection] = useState<SidebarSection>('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Submissions filters & pagination
  const [subTab, setSubTab] = useState<SubmissionStatus>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | StoryCategory>('all');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [subPage, setSubPage] = useState(1);

  // Published search
  const [pubSearch, setPubSearch] = useState('');
  const [pubCatFilter, setPubCatFilter] = useState<'all' | StoryCategory>('all');

  // Data
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [stories, setStories] = useState<Story[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [visits, setVisits] = useState<VisitDay[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [storyUpvoteCounts, setStoryUpvoteCounts] = useState<Record<string, number>>({});
  const [storyUpvoteErrors, setStoryUpvoteErrors] = useState<Record<string, boolean>>({});

  // Modals / side panel
  const [editingSub, setEditingSub] = useState<Submission | null>(null);
  const [editingStory, setEditingStory] = useState<Story | null>(null);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<Submission | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    message: string;
    action: () => Promise<void>;
  } | null>(null);

  useEffect(() => {
    updatePageMeta({
      title: 'Admin – Government Science College Success Stories',
      description: 'Protected admin dashboard for reviewing Government Science College student stories.',
    });
  }, []);

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    setLoadError('');
    try {
      const [subsData, storiesData, settingsData, visitsData, reportsData] = await Promise.all([
        fetchAllSubmissions(400),
        fetchAllAdminStories(400),
        fetchSiteSettings(),
        fetchLast30DaysVisits(),
        fetchAllReports(200),
      ]);
      setSubmissions(subsData);
      setStories(storiesData);
      setSettings(settingsData);
      setVisits(visitsData);
      setReports(reportsData);
    } catch {
      setLoadError('Could not load admin records. Check your connection or Firestore permissions.');
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAll();
    }
  }, [authReady, isAdmin, loadAll]);

  useEffect(() => {
    setSubPage(1);
    setSelectedIds(new Set());
  }, [subTab, searchQuery, catFilter, yearFilter]);

  const duplicateIds = useMemo(() => findDuplicateSubmissionIds(submissions), [submissions]);

  const counts = useMemo(() => {
    const c = { pending: 0, approved: 0, rejected: 0, deleted: 0 };
    for (const s of submissions) c[s.status] += 1;
    return c;
  }, [submissions]);

  const openReportsCount = useMemo(
    () => reports.filter((r) => r.status === 'open').length,
    [reports]
  );

  const availableYears = useMemo(() => {
    const set = new Set<number>([...settings.years, ...submissions.map((s) => s.admissionYear)]);
    return [...set].sort((a, b) => b - a);
  }, [settings.years, submissions]);

  const filteredSubmissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return submissions.filter((s) => {
      if (s.status !== subTab) return false;
      if (catFilter !== 'all' && s.category !== catFilter) return false;
      if (yearFilter !== 'all' && String(s.admissionYear) !== yearFilter) return false;
      if (q) {
        const hay = `${s.nameEn} ${s.nameBn || ''} ${s.institution} ${s.unit || ''} ${s.email}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [submissions, subTab, catFilter, yearFilter, searchQuery]);

  const totalSubPages = Math.max(1, Math.ceil(filteredSubmissions.length / PAGE_SIZE));
  const safeSubPage = Math.min(subPage, totalSubPages);
  const pagedSubmissions = useMemo(
    () => filteredSubmissions.slice((safeSubPage - 1) * PAGE_SIZE, safeSubPage * PAGE_SIZE),
    [filteredSubmissions, safeSubPage]
  );

  const filteredStories = useMemo(() => {
    const q = pubSearch.trim().toLowerCase();
    return stories.filter((s) => {
      if (pubCatFilter !== 'all' && s.category !== pubCatFilter) return false;
      if (q) {
        const hay = `${s.nameEn} ${s.nameBn || ''} ${s.institution} ${s.unit || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [stories, pubSearch, pubCatFilter]);

  useEffect(() => {
    if (section !== 'published') return;
    let active = true;
    const missingStories = filteredStories.filter(
      (story) =>
        storyUpvoteCounts[story.id] === undefined && !storyUpvoteErrors[story.id]
    );

    void (async () => {
      let hadErrors = false;
      for (let start = 0; start < missingStories.length; start += 12) {
        const batch = missingStories.slice(start, start + 12);
        const results = await Promise.allSettled(
          batch.map((story) => fetchStoryUpvoteCount(story.id))
        );
        if (!active) return;

        const counts: Record<string, number> = {};
        const errors: Record<string, boolean> = {};
        results.forEach((result, index) => {
          const storyId = batch[index].id;
          if (result.status === 'fulfilled') {
            counts[storyId] = result.value;
          } else {
            errors[storyId] = true;
            hadErrors = true;
          }
        });
        setStoryUpvoteCounts((current) => ({ ...current, ...counts }));
        setStoryUpvoteErrors((current) => ({ ...current, ...errors }));
      }
      if (active && hadErrors) {
        notify('Could not load upvote counts for some stories.', 'error');
      }
    })();

    return () => {
      active = false;
    };
  }, [section, filteredStories, notify]);

  const featuredStories = useMemo(
    () => stories.filter((s) => s.featuredPin || s.admissionYear === settings.featuredYear),
    [stories, settings.featuredYear]
  );

  const total30DayVisits = useMemo(
    () => visits.reduce((acc, day) => acc + day.count, 0),
    [visits]
  );

  // Login handlers
  const handleEmailLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthErr('');
    setAuthMsg('');
    setAuthBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setPassword('');
    } catch (err) {
      setAuthErr(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleResetPassword = async () => {
    setAuthErr('');
    setAuthMsg('');
    if (!email.trim()) {
      setAuthErr('Enter your admin email address first.');
      return;
    }
    setAuthBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setAuthMsg(`Password reset email sent to ${email.trim()}.`);
    } catch (err) {
      setAuthErr(err instanceof Error ? err.message : 'Could not send reset email.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthErr('');
    setAuthMsg('');
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (err) {
      setAuthErr(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  // Selection helpers
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectPage = () => {
    const allSelected =
      pagedSubmissions.length > 0 && pagedSubmissions.every((s) => selectedIds.has(s.id));
    if (allSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        pagedSubmissions.forEach((s) => next.delete(s.id));
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        pagedSubmissions.forEach((s) => next.add(s.id));
        return next;
      });
    }
  };

  const runBulkAction = async (action: 'approve' | 'reject' | 'delete' | 'restore') => {
    const targets = filteredSubmissions.filter((s) => selectedIds.has(s.id));
    if (targets.length === 0) return;
    try {
      for (const s of targets) {
        if (action === 'approve') await approveSubmission(s);
        else if (action === 'reject') await rejectSubmission(s.id, 'Rejected in bulk review.');
        else if (action === 'delete') await softDeleteSubmission(s);
        else if (action === 'restore') await restoreSubmission(s.id);
      }
      setSelectedIds(new Set());
      notify(`Updated ${targets.length} submission(s).`, 'success');
      await loadAll();
    } catch {
      notify('Bulk action failed partially or completely.', 'error');
    }
  };

  if (!authReady || adminChecking) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center text-sm text-[#C6B6E8]">
        Checking authentication...
      </div>
    );
  }

  // Sign-in gate
  if (!user || !isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-14">
        <GlassCard className="p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#B794F6]">Protected route</p>
            <h1 className="mt-1 text-2xl font-bold text-[#F5F0FF]">Admin Sign In</h1>
            <p className="mt-2 text-xs leading-relaxed text-[#C6B6E8]">
              Verified administrator accounts can review submissions, manage featured students, or view private contact details.
            </p>
          </div>

          {user && !isAdmin && (
            <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-xs text-rose-200 space-y-2">
              <p>
                Signed in as <strong>{user.email}</strong>
                {!user.emailVerified ? ' (email not verified yet)' : ' (not authorized as admin)'}.
              </p>
              <button
                type="button"
                onClick={() => void signOut(auth)}
                className="underline text-rose-100 hover:text-white"
              >
                Sign out
              </button>
            </div>
          )}

          <form onSubmit={handleEmailLogin} className="space-y-4">
            <label className="block">
              <span className="text-xs font-medium text-[#C6B6E8]">Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="cosmic-input mt-1 min-h-[44px] text-base sm:text-sm"
                autoComplete="username"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#C6B6E8]">Password</span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="cosmic-input mt-1 min-h-[44px] text-base sm:text-sm"
                autoComplete="current-password"
              />
            </label>
            {authErr && <p className="text-xs text-rose-300">{authErr}</p>}
            {authMsg && <p className="text-xs text-[#D3BCFF]">{authMsg}</p>}
            <button
              type="submit"
              disabled={authBusy}
              className="min-h-[44px] w-full rounded-xl bg-[#B794F6] px-4 py-2.5 text-sm font-semibold text-[#14062B] hover:bg-[#D3BCFF] disabled:opacity-60 transition-colors"
            >
              {authBusy ? 'Signing in...' : 'Sign in with email'}
            </button>
          </form>

          <div className="flex items-center justify-between text-xs pt-1">
            <button
              type="button"
              onClick={handleResetPassword}
              className="min-h-[40px] text-[#D3BCFF] hover:text-white transition-colors"
            >
              Forgot password?
            </button>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={authBusy}
              className="min-h-[40px] text-[#C6B6E8] hover:text-[#F5F0FF] transition-colors"
            >
              Sign in with Google
            </button>
          </div>
        </GlassCard>
      </div>
    );
  }

  const sidebarItems: {
    key: SidebarSection;
    label: string;
    Icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { key: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
    { key: 'submissions', label: 'Submissions', Icon: Inbox, badge: counts.pending },
    { key: 'published', label: 'Published', Icon: BookCheck, badge: stories.length },
    { key: 'featured', label: 'Featured', Icon: Star },
    { key: 'lists', label: 'Lists', Icon: ListChecks },
    { key: 'settings', label: 'Settings', Icon: Settings },
  ];

  const selectSection = (key: SidebarSection) => {
    setSection(key);
    setDrawerOpen(false);
  };

  const renderSidebarNav = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#B794F6]">
              Admin Console
            </p>
            <p className="truncate text-[11px] text-[#9884BF] mt-0.5">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-xl text-[#C6B6E8] hover:bg-[#2A1450]"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1" aria-label="Admin navigation">
          {sidebarItems.map(({ key, label, Icon, badge }) => {
            const active = section === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => selectSection(key)}
                className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#B794F6] text-[#14062B]'
                    : 'text-[#C6B6E8] hover:bg-[#2A1450] hover:text-[#F5F0FF]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </span>
                {typeof badge === 'number' && badge > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                      active ? 'bg-[#14062B]/15 text-[#14062B]' : 'bg-[#2A1450] text-[#D3BCFF]'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#B794F6]/15 pt-4 space-y-1">
          <button
            type="button"
            onClick={() => selectSection('reports')}
            className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
              section === 'reports'
                ? 'bg-[#B794F6] text-[#14062B]'
                : 'text-[#C6B6E8] hover:bg-[#2A1450] hover:text-[#F5F0FF]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Flag className="h-4 w-4 shrink-0" />
              <span>Reports</span>
            </span>
            {openReportsCount > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                  section === 'reports'
                    ? 'bg-[#14062B]/15 text-[#14062B]'
                    : 'bg-rose-500/20 text-rose-200'
                }`}
              >
                {openReportsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              setShowBulkImport(true);
            }}
            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium text-[#D3BCFF] hover:bg-[#2A1450]"
          >
            <Upload className="h-4 w-4 shrink-0" />
            <span>Bulk import</span>
          </button>
        </div>
      </div>

      <div className="space-y-2 border-t border-[#B794F6]/15 pt-4">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => exportSubmissionsCsv(submissions)}
            className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-[#B794F6]/25 px-2.5 text-xs text-[#E8DCFF] hover:bg-[#2A1450]"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => exportSubmissionsExcel(submissions)}
            className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-[#B794F6]/25 px-2.5 text-xs text-[#E8DCFF] hover:bg-[#2A1450]"
          >
            <Download className="h-3.5 w-3.5" />
            Excel
          </button>
        </div>
        <button
          type="button"
          onClick={() => void signOut(auth)}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#B794F6]/20 text-xs font-medium text-[#C6B6E8] hover:bg-[#2A1450] hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-6 sm:px-6 lg:py-8">
      {/* Mobile Admin Header Bar */}
      <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-[#B794F6]/18 bg-[#14062B]/90 px-4 py-3 lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#B794F6]/25 px-3 text-sm font-medium text-[#F5F0FF]"
          aria-label="Open admin menu"
        >
          <Menu className="h-4 w-4" />
          <span className="capitalize">{section}</span>
        </button>
        <button
          type="button"
          onClick={() => setShowBulkImport(true)}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#B794F6] px-3.5 text-xs font-semibold text-[#14062B]"
        >
          <Upload className="h-3.5 w-3.5" />
          Bulk import
        </button>
      </div>

      {/* Mobile Drawer Overlay */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[90] flex lg:hidden">
          <div className="w-72 max-w-[85vw] border-r border-[#B794F6]/20 bg-[#14062B] shadow-2xl">
            {renderSidebarNav()}
          </div>
          <div
            className="flex-1 bg-[#090216]/75 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Desktop Sidebar + Content Layout */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside className="hidden lg:block w-64 shrink-0 sticky top-24 rounded-2xl border border-[#B794F6]/18 bg-[#14062B]/85">
          {renderSidebarNav()}
        </aside>

        <div className="min-w-0 flex-1 space-y-6">
          {/* Global Loading / Error States */}
          {loadError && (
            <GlassCard className="border-rose-400/35 bg-rose-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-rose-200">{loadError}</p>
              <button
                type="button"
                onClick={() => void loadAll()}
                className="min-h-[40px] rounded-xl bg-rose-500/80 px-4 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Retry
              </button>
            </GlassCard>
          )}

          {loadingData && (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 rounded-2xl skeleton-purple" />
              ))}
            </div>
          )}

          {/* ---------------------------------------------------------------
              DASHBOARD
          --------------------------------------------------------------- */}
          {section === 'dashboard' && !loadingData && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-[#F5F0FF] sm:text-3xl">Dashboard</h1>
                <p className="mt-1 text-xs text-[#9884BF]">
                  Overview of submissions, published success stories, and 30-day visits.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {[
                  { label: 'Published Stories', value: stories.length, tone: 'text-[#D3BCFF]' },
                  { label: 'Pending Review', value: counts.pending, tone: 'text-amber-300' },
                  { label: 'Approved Records', value: counts.approved, tone: 'text-emerald-300' },
                  { label: 'Visits (30d)', value: total30DayVisits, tone: 'text-[#F5F0FF]' },
                ].map((stat) => (
                  <GlassCard key={stat.label} className="p-5">
                    <p className="text-xs text-[#9884BF]">{stat.label}</p>
                    <p className={`mt-2 text-3xl font-extrabold tabular-nums ${stat.tone}`}>
                      {stat.value}
                    </p>
                  </GlassCard>
                ))}
              </div>

              <GlassCard className="p-5 sm:p-6">
                <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold text-[#F5F0FF]">
                      Daily visits (last 30 days)
                    </h2>
                    <p className="text-xs text-[#9884BF]">
                      Reset daily at midnight Asia/Dhaka time.
                    </p>
                  </div>
                  <p className="text-2xl font-bold text-[#D3BCFF] tabular-nums">
                    {total30DayVisits}
                  </p>
                </div>
                <div className="h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={visits}>
                      <defs>
                        <linearGradient id="visitFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#B794F6" stopOpacity={0.5} />
                          <stop offset="95%" stopColor="#B794F6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="rgba(183,148,246,0.12)" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="date"
                        tick={{ fill: '#9884BF', fontSize: 11 }}
                        tickFormatter={(d: string) => d.slice(5)}
                      />
                      <YAxis tick={{ fill: '#9884BF', fontSize: 11 }} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1A0B33',
                          border: '1px solid rgba(183,148,246,0.35)',
                          borderRadius: '12px',
                          color: '#F5F0FF',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="count"
                        stroke="#B794F6"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#visitFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <GlassCard className="p-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#9884BF]">Open correction reports</p>
                    <p className="mt-1 text-2xl font-bold text-[#F5F0FF] tabular-nums">
                      {openReportsCount}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectSection('reports')}
                    className="min-h-[44px] rounded-xl border border-[#B794F6]/25 px-4 text-xs font-medium text-[#D3BCFF] hover:bg-[#2A1450]"
                  >
                    View reports
                  </button>
                </GlassCard>

                <GlassCard className="p-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#9884BF]">Poster website domain</p>
                    <p className="mt-1 truncate text-sm font-semibold text-[#D3BCFF]">
                      {settings.siteDomain || 'Not set yet'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectSection('settings')}
                    className="min-h-[44px] rounded-xl border border-[#B794F6]/25 px-4 text-xs font-medium text-[#D3BCFF] hover:bg-[#2A1450]"
                  >
                    Configure
                  </button>
                </GlassCard>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              SUBMISSIONS (status tabs, search, filters, pagination, table/cards)
          --------------------------------------------------------------- */}
          {section === 'submissions' && !loadingData && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-[#F5F0FF] sm:text-3xl">Submissions</h1>
                  <p className="mt-1 text-xs text-[#9884BF]">
                    Review, filter, edit, approve, reject, or bulk import student stories.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBulkImport(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#B794F6] px-4 text-xs font-semibold text-[#14062B] hover:bg-[#D3BCFF]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Bulk import
                </button>
              </div>

              {/* Status tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {(
                  [
                    { key: 'pending', label: 'Pending', count: counts.pending },
                    { key: 'approved', label: 'Approved', count: counts.approved },
                    { key: 'rejected', label: 'Rejected', count: counts.rejected },
                    { key: 'deleted', label: 'Trash', count: counts.deleted },
                  ] as { key: SubmissionStatus; label: string; count: number }[]
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setSubTab(item.key)}
                    className={`min-h-[42px] rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                      subTab === item.key
                        ? 'bg-[#B794F6] text-[#14062B]'
                        : 'border border-[#B794F6]/20 text-[#C6B6E8] hover:bg-[#2A1450]'
                    }`}
                  >
                    {item.label} ({item.count})
                  </button>
                ))}
              </div>

              {/* Search & filters */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="relative sm:col-span-6">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9884BF]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, institution, unit, or email..."
                    className="cosmic-input min-h-[44px] pl-10 text-base sm:text-sm"
                  />
                </div>
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value as 'all' | StoryCategory)}
                  className="cosmic-input min-h-[44px] text-base sm:text-sm sm:col-span-3"
                >
                  <option value="all" className="bg-[#1A0B33]">All categories</option>
                  <option value="Medical" className="bg-[#1A0B33]">Medical</option>
                  <option value="University" className="bg-[#1A0B33]">University</option>
                  <option value="Abroad University" className="bg-[#1A0B33]">Abroad University</option>
                  <option value="Agriculture University" className="bg-[#1A0B33]">Agriculture University</option>
                  <option value="Engineering" className="bg-[#1A0B33]">Engineering</option>
                  <option value="Other" className="bg-[#1A0B33]">Other</option>
                </select>
                <select
                  value={yearFilter}
                  onChange={(e) => setYearFilter(e.target.value)}
                  className="cosmic-input min-h-[44px] text-base sm:text-sm sm:col-span-3"
                >
                  <option value="all" className="bg-[#1A0B33]">All years</option>
                  {availableYears.map((y) => (
                    <option key={y} value={String(y)} className="bg-[#1A0B33]">
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              {/* Bulk action bar */}
              {pagedSubmissions.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B794F6]/15 bg-[#1A0B33]/65 px-4 py-2.5">
                  <label className="flex min-h-[36px] items-center gap-2 text-xs text-[#E8DCFF]">
                    <input
                      type="checkbox"
                      checked={pagedSubmissions.every((s) => selectedIds.has(s.id))}
                      onChange={toggleSelectPage}
                      className="h-4 w-4 accent-[#B794F6]"
                    />
                    <span>Select page ({selectedIds.size} selected)</span>
                  </label>
                  {selectedIds.size > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      {subTab !== 'approved' && subTab !== 'deleted' && (
                        <button
                          type="button"
                          onClick={() => void runBulkAction('approve')}
                          className="min-h-[36px] rounded-lg bg-[#B794F6] px-3 text-xs font-semibold text-[#14062B]"
                        >
                          Approve
                        </button>
                      )}
                      {subTab === 'pending' && (
                        <button
                          type="button"
                          onClick={() => void runBulkAction('reject')}
                          className="min-h-[36px] rounded-lg border border-[#B794F6]/30 px-3 text-xs text-[#E8DCFF]"
                        >
                          Reject
                        </button>
                      )}
                      {(subTab === 'deleted' || subTab === 'rejected') && (
                        <button
                          type="button"
                          onClick={() => void runBulkAction('restore')}
                          className="min-h-[36px] rounded-lg border border-[#B794F6]/30 px-3 text-xs text-[#E8DCFF]"
                        >
                          Restore
                        </button>
                      )}
                      {subTab !== 'deleted' && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              title: `Move ${selectedIds.size} item(s) to trash?`,
                              message: 'Published stories linked to these submissions will be unpublished.',
                              action: () => runBulkAction('delete'),
                            })
                          }
                          className="min-h-[36px] rounded-lg border border-rose-400/35 px-3 text-xs text-rose-200"
                        >
                          Trash
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {pagedSubmissions.length === 0 ? (
                <GlassCard className="p-10 text-center text-sm text-[#9884BF]">
                  No submissions match your current filters.
                </GlassCard>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto rounded-2xl border border-[#B794F6]/18 bg-[#14062B]/80">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#B794F6]/15 bg-[#1D0B3B] text-[11px] uppercase tracking-wider text-[#C6B6E8]">
                        <tr>
                          <th className="w-10 px-4 py-3" />
                          <th className="px-4 py-3">Student</th>
                          <th className="px-4 py-3">Institution</th>
                          <th className="px-4 py-3">Year / Category</th>
                          <th className="px-4 py-3">Merit</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#B794F6]/10 text-[#E8DCFF]">
                        {pagedSubmissions.map((sub) => {
                          const isDup = duplicateIds.has(sub.id);
                          const isOtherCollege = sub.college.trim() !== FIXED_COLLEGE;
                          return (
                            <tr key={sub.id} className="hover:bg-[#1F0D3D]/60 transition-colors">
                              <td className="px-4 py-3">
                                <input
                                  type="checkbox"
                                  checked={selectedIds.has(sub.id)}
                                  onChange={() => toggleSelect(sub.id)}
                                  className="h-4 w-4 accent-[#B794F6]"
                                />
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-[#B794F6]/20 bg-[#100622]">
                                    {sub.photoUrl ? (
                                      <img
                                        src={sub.photoUrl}
                                        alt={sub.nameEn}
                                        className="h-full w-full object-cover object-top"
                                        referrerPolicy="no-referrer"
                                      />
                                    ) : null}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 font-semibold text-[#F5F0FF]">
                                      <span className="truncate max-w-[180px]">{sub.nameEn}</span>
                                      {sub.proofVerified && <VerifiedBadge label="Verified" />}
                                    </div>
                                    <div className="flex items-center gap-2 text-[11px] text-[#9884BF]">
                                      <span className="truncate max-w-[180px]">{sub.email || sub.phone || '—'}</span>
                                      {(isDup || isOtherCollege) && (
                                        <span className="inline-flex items-center gap-0.5 text-amber-300">
                                          <AlertTriangle className="h-3 w-3" />
                                          {isDup ? 'Dup' : 'College'}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-[#D3BCFF]">
                                <p className="max-w-[200px] truncate">{sub.institution}</p>
                                {sub.unit && <p className="text-[11px] text-[#9884BF]">{sub.unit}</p>}
                              </td>
                              <td className="px-4 py-3 tabular-nums">
                                <p>{sub.admissionYear}</p>
                                <p className="text-[11px] text-[#9884BF]">{sub.category}</p>
                              </td>
                              <td className="px-4 py-3 tabular-nums font-semibold text-[#F5C542]">
                                {sub.meritPosition ? `#${sub.meritPosition}` : '—'}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setEditingSub(sub)}
                                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#B794F6]/25 px-2.5 text-xs text-[#E8DCFF] hover:bg-[#2A1450]"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                    Review
                                  </button>
                                  {sub.status !== 'approved' && sub.status !== 'deleted' && (
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await approveSubmission(sub);
                                        notify('Story approved and published.', 'success');
                                        await loadAll();
                                      }}
                                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#B794F6] text-[#14062B] hover:bg-[#D3BCFF]"
                                      title="Approve"
                                    >
                                      <CheckCircle2 className="h-4 w-4" />
                                    </button>
                                  )}
                                  {sub.status !== 'deleted' ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setConfirmDelete({
                                          title: 'Move submission to trash?',
                                          message: 'If published, the live story will also be unpublished.',
                                          action: async () => {
                                            await softDeleteSubmission(sub);
                                            notify('Moved to trash.', 'info');
                                            await loadAll();
                                          },
                                        })
                                      }
                                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-400/25 text-rose-200 hover:bg-rose-500/15"
                                      title="Delete"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          await restoreSubmission(sub.id);
                                          notify('Restored to pending.', 'success');
                                          await loadAll();
                                        }}
                                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#B794F6]/25 text-[#D3BCFF]"
                                        title="Restore"
                                      >
                                        <RotateCcw className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setConfirmDelete({
                                            title: 'Permanently delete?',
                                            message: 'This cannot be undone.',
                                            action: async () => {
                                              await permanentlyDeleteSubmission(sub);
                                              notify('Permanently deleted.', 'info');
                                              await loadAll();
                                            },
                                          })
                                        }
                                        className="inline-flex h-9 items-center rounded-lg bg-rose-500/80 px-2.5 text-[11px] font-medium text-white"
                                      >
                                        Delete
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="space-y-3 md:hidden">
                    {pagedSubmissions.map((sub) => (
                      <GlassCard key={sub.id} className="p-4 space-y-3">
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(sub.id)}
                            onChange={() => toggleSelect(sub.id)}
                            className="mt-1 h-4 w-4 shrink-0 accent-[#B794F6]"
                          />
                          <div className="h-14 w-12 shrink-0 overflow-hidden rounded-lg border border-[#B794F6]/20 bg-[#100622]">
                            {sub.photoUrl ? (
                              <img
                                src={sub.photoUrl}
                                alt={sub.nameEn}
                                className="h-full w-full object-cover object-top"
                                referrerPolicy="no-referrer"
                              />
                            ) : null}
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="font-semibold text-sm text-[#F5F0FF] truncate">
                              {sub.nameEn}
                            </p>
                            <p className="text-xs text-[#D3BCFF] truncate">{sub.institution}</p>
                            <p className="text-[11px] text-[#9884BF] tabular-nums">
                              {sub.category} · {sub.admissionYear}
                              {sub.meritPosition ? ` · #${sub.meritPosition}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingSub(sub)}
                            className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#B794F6]/25 text-xs font-medium text-[#E8DCFF]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Review &amp; Edit
                          </button>
                          {sub.status !== 'approved' && sub.status !== 'deleted' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await approveSubmission(sub);
                                notify('Story approved.', 'success');
                                await loadAll();
                              }}
                              className="min-h-[44px] inline-flex items-center justify-center gap-1 rounded-xl bg-[#B794F6] px-4 text-xs font-semibold text-[#14062B]"
                            >
                              Approve
                            </button>
                          )}
                          {sub.status !== 'deleted' && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({
                                  title: 'Move submission to trash?',
                                  message: 'If published, the live story will also be unpublished.',
                                  action: async () => {
                                    await softDeleteSubmission(sub);
                                    notify('Moved to trash.', 'info');
                                    await loadAll();
                                  },
                                })
                              }
                              className="min-h-[44px] inline-flex items-center justify-center rounded-xl border border-rose-400/25 px-3 text-rose-200"
                              aria-label="Delete submission"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </GlassCard>
                    ))}
                  </div>

                  {/* Pagination */}
                  {totalSubPages > 1 && (
                    <div className="flex items-center justify-between gap-3 pt-2">
                      <span className="text-xs text-[#9884BF] tabular-nums">
                        Showing {(safeSubPage - 1) * PAGE_SIZE + 1}–
                        {Math.min(safeSubPage * PAGE_SIZE, filteredSubmissions.length)} of{' '}
                        {filteredSubmissions.length}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={safeSubPage <= 1}
                          onClick={() => setSubPage((p) => Math.max(1, p - 1))}
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#B794F6]/25 px-3 text-xs text-[#E8DCFF] disabled:opacity-40"
                        >
                          <ChevronLeft className="h-4 w-4" />
                          Prev
                        </button>
                        <button
                          type="button"
                          disabled={safeSubPage >= totalSubPages}
                          onClick={() => setSubPage((p) => Math.min(totalSubPages, p + 1))}
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#B794F6]/25 px-3 text-xs text-[#E8DCFF] disabled:opacity-40"
                        >
                          Next
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ---------------------------------------------------------------
              PUBLISHED STORIES
          --------------------------------------------------------------- */}
          {section === 'published' && !loadingData && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-[#F5F0FF] sm:text-3xl">Published</h1>
                  <p className="mt-1 text-xs text-[#9884BF]">
                    All live student stories visible on the public website.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBulkImport(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#B794F6] px-4 text-xs font-semibold text-[#14062B]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Bulk import
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="relative sm:col-span-8">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9884BF]" />
                  <input
                    type="search"
                    value={pubSearch}
                    onChange={(e) => setPubSearch(e.target.value)}
                    placeholder="Search published students..."
                    className="cosmic-input min-h-[44px] pl-10 text-base sm:text-sm"
                  />
                </div>
                <select
                  value={pubCatFilter}
                  onChange={(e) => setPubCatFilter(e.target.value as 'all' | StoryCategory)}
                  className="cosmic-input min-h-[44px] text-base sm:text-sm sm:col-span-4"
                >
                  <option value="all" className="bg-[#1A0B33]">All categories</option>
                  <option value="Medical" className="bg-[#1A0B33]">Medical</option>
                  <option value="University" className="bg-[#1A0B33]">University</option>
                  <option value="Abroad University" className="bg-[#1A0B33]">Abroad University</option>
                  <option value="Agriculture University" className="bg-[#1A0B33]">Agriculture University</option>
                  <option value="Engineering" className="bg-[#1A0B33]">Engineering</option>
                </select>
              </div>

              {filteredStories.length === 0 ? (
                <GlassCard className="p-10 text-center text-sm text-[#9884BF]">
                  No published stories match your search.
                </GlassCard>
              ) : (
                <div className="space-y-3">
                  {filteredStories.map((st) => (
                    <GlassCard
                      key={st.id}
                      className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-sm text-[#F5F0FF]">{st.nameEn}</p>
                          {st.verified && <VerifiedBadge label="Verified" />}
                          {st.featuredPin && <span className="text-xs text-[#D3BCFF]">Pinned</span>}
                          {st.featuredHidden && (
                            <span className="text-xs text-[#9884BF]">Hidden</span>
                          )}
                        </div>
                        <p className="text-xs text-[#C6B6E8] tabular-nums">
                          {st.institution} · {st.category} · HSC {st.hscBatch} · {st.admissionYear}
                          {st.meritPosition ? ` · Merit #${st.meritPosition}` : ''}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#D3BCFF]">
                          <span className="inline-flex items-center gap-1.5">
                            <Eye className="h-4 w-4" />
                            {(st.viewCount ?? 0).toLocaleString()} visits
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <ThumbsUp className="h-4 w-4" />
                            {storyUpvoteCounts[st.id] !== undefined
                              ? `${storyUpvoteCounts[st.id].toLocaleString()} upvotes`
                              : storyUpvoteErrors[st.id]
                                ? 'Upvotes unavailable'
                                : 'Loading upvotes…'}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditingStory(st)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#B794F6]/25 px-3 text-xs text-[#E8DCFF] hover:bg-[#2A1450]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateStoryFields(st.id, { verified: !st.verified });
                            await loadAll();
                          }}
                          className="min-h-[40px] rounded-xl border border-[#B794F6]/25 px-3 text-xs text-[#D3BCFF] hover:bg-[#2A1450]"
                        >
                          {st.verified ? 'Unverify' : 'Verify'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              title: 'Unpublish this story?',
                              message:
                                'It will be removed from public pages and returned to the pending queue.',
                              action: async () => {
                                const linked = submissions.find(
                                  (s) => s.storyId === st.id || s.id === st.id
                                );
                                await unpublishStory(st.id, linked?.id);
                                notify('Story unpublished.', 'info');
                                await loadAll();
                              },
                            })
                          }
                          className="min-h-[40px] rounded-xl border border-rose-400/25 px-3 text-xs text-rose-200 hover:bg-rose-500/15"
                        >
                          Unpublish
                        </button>
                      </div>
                    </GlassCard>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ---------------------------------------------------------------
              FEATURED SLIDER CONTROLS
          --------------------------------------------------------------- */}
          {section === 'featured' && !loadingData && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-[#F5F0FF] sm:text-3xl">Featured</h1>
                <p className="mt-1 text-xs text-[#9884BF]">
                  Pin or hide {settings.featuredYear} achievers appearing in the home page slider.
                </p>
              </div>
              {featuredStories.length === 0 ? (
                <GlassCard className="p-10 text-center text-sm text-[#9884BF]">
                  No stories found for featured year {settings.featuredYear}.
                </GlassCard>
              ) : (
                <div className="space-y-3">
                  {featuredStories.map((st) => (
                    <GlassCard
                      key={st.id}
                      className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-sm text-[#F5F0FF]">{st.nameEn}</p>
                          {st.verified && <VerifiedBadge label="Verified" />}
                          {st.featuredPin && <span className="text-xs text-[#D3BCFF]">Pinned</span>}
                          {st.featuredHidden && (
                            <span className="text-xs text-[#9884BF]">Hidden from slider</span>
                          )}
                        </div>
                        <p className="text-xs text-[#C6B6E8] tabular-nums">
                          {st.institution} · {st.category}
                          {st.meritPosition ? ` · Merit #${st.meritPosition}` : ''}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            await updateStoryFields(st.id, { featuredPin: !st.featuredPin });
                            await loadAll();
                          }}
                          className={`inline-flex min-h-[40px] items-center gap-1 rounded-xl border px-3 text-xs transition-colors ${
                            st.featuredPin
                              ? 'bg-[#B794F6] text-[#14062B] border-[#B794F6]'
                              : 'border-[#B794F6]/25 text-[#E8DCFF] hover:bg-[#2A1450]'
                          }`}
                        >
                          <Pin className="h-3.5 w-3.5" />
                          {st.featuredPin ? 'Pinned' : 'Pin'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateStoryFields(st.id, { featuredHidden: !st.featuredHidden });
                            await loadAll();
                          }}
                          className={`inline-flex min-h-[40px] items-center gap-1 rounded-xl border px-3 text-xs transition-colors ${
                            st.featuredHidden
                              ? 'bg-[#2A1450] text-[#D3BCFF] border-[#D3BCFF]/40'
                              : 'border-[#B794F6]/25 text-[#C6B6E8] hover:bg-[#2A1450]'
                          }`}
                        >
                          <EyeOff className="h-3.5 w-3.5" />
                          {st.featuredHidden ? 'Unhide' : 'Hide'}
                        </button>
                      </div>
                    </GlassCard>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ---------------------------------------------------------------
              LISTS
          --------------------------------------------------------------- */}
          {section === 'lists' && !loadingData && (
            <AdminSettingsTab
              settings={settings}
              mode="lists"
              onSave={async (next) => {
                await saveSiteSettings(next);
                setSettings({ ...next, updatedAt: null });
                notify('Lists updated.', 'success');
              }}
            />
          )}

          {/* ---------------------------------------------------------------
              SETTINGS
          --------------------------------------------------------------- */}
          {section === 'settings' && !loadingData && (
            <AdminSettingsTab
              settings={settings}
              mode="settings"
              onSave={async (next) => {
                await saveSiteSettings(next);
                setSettings({ ...next, updatedAt: null });
                notify('Settings saved.', 'success');
              }}
            />
          )}

          {/* ---------------------------------------------------------------
              REPORTS
          --------------------------------------------------------------- */}
          {section === 'reports' && !loadingData && (
            <div className="space-y-4">
              <div>
                <h1 className="text-2xl font-bold text-[#F5F0FF] sm:text-3xl">Reports</h1>
                <p className="mt-1 text-xs text-[#9884BF]">
                  Correction and removal requests submitted by visitors.
                </p>
              </div>
              {reports.length === 0 ? (
                <GlassCard className="p-10 text-center text-sm text-[#9884BF]">
                  No correction or removal requests.
                </GlassCard>
              ) : (
                reports.map((rep) => (
                  <GlassCard
                    key={rep.id}
                    className="p-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-[#B794F6] capitalize">
                        {rep.type} · {rep.status}
                      </p>
                      <h4 className="text-sm font-semibold text-[#F5F0FF]">
                        {rep.storyTitle || rep.storyId || 'General request'}
                      </h4>
                      <p className="text-xs text-[#9884BF]">
                        From {rep.reporterName} ({rep.reporterEmail})
                      </p>
                      <p className="text-sm text-[#C6B6E8] pt-1">{rep.message}</p>
                    </div>
                    {rep.status === 'open' && (
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            await updateReportStatus(rep.id, 'resolved');
                            notify('Marked resolved.', 'success');
                            await loadAll();
                          }}
                          className="min-h-[40px] rounded-xl bg-[#B794F6] px-4 text-xs font-semibold text-[#14062B]"
                        >
                          Resolve
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateReportStatus(rep.id, 'dismissed');
                            notify('Dismissed report.', 'info');
                            await loadAll();
                          }}
                          className="min-h-[40px] rounded-xl border border-[#B794F6]/25 px-4 text-xs text-[#C6B6E8]"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </GlassCard>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Review & Edit Side Panel */}
      {editingSub && (
        <AdminEditModal
          submission={editingSub}
          settings={settings}
          onClose={() => setEditingSub(null)}
          onSaveOnly={async (draft) => {
            await updateSubmissionDetails(editingSub, draft);
            notify('Submission saved.', 'success');
            setEditingSub(null);
            await loadAll();
          }}
          onApprove={async (draft) => {
            await approveSubmission(editingSub, draft);
            notify('Story approved and published.', 'success');
            setEditingSub(null);
            await loadAll();
          }}
          onReject={(sub) => {
            setEditingSub(null);
            setRejectTarget(sub);
            setRejectNote('');
          }}
        />
      )}

      {editingStory && (
        <AdminEditModal
          mode="published-story"
          submission={editingStory}
          settings={settings}
          onClose={() => setEditingStory(null)}
          onSaveStory={async (draft) => {
            await updateStoryFields(editingStory.id, draft);
            notify('Published story updated.', 'success');
            setEditingStory(null);
            await loadAll();
          }}
        />
      )}

      {/* Bulk Import Modal */}
      {showBulkImport && (
        <BulkImportModal
          existingStories={stories}
          onClose={() => setShowBulkImport(false)}
          onPublish={async (drafts, options) => {
            const result = await bulkPublishStories(drafts, stories, options);
            notify(
              `Added ${result.addedCount} ${result.addedCount === 1 ? 'story' : 'stories'}${
                result.skippedCount > 0
                  ? ` (skipped ${result.skippedCount} duplicate${result.skippedCount === 1 ? '' : 's'})`
                  : ''
              }.`,
              'success'
            );
            setShowBulkImport(false);
            await loadAll();
            return result;
          }}
        />
      )}

      {/* Reject Note Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-[98] flex items-center justify-center bg-[#090216]/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <GlassCard className="w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-semibold text-[#F5F0FF]">Reject submission</h3>
            <p className="text-xs text-[#C6B6E8]">
              Add a short reason for rejecting <strong>{rejectTarget.nameEn}</strong>.
            </p>
            <textarea
              rows={3}
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              placeholder="e.g. Missing merit verification or incomplete story"
              className="cosmic-input text-base sm:text-sm"
            />
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="min-h-[44px] px-4 py-2 text-sm text-[#C6B6E8]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await rejectSubmission(
                    rejectTarget.id,
                    rejectNote || 'Did not meet review criteria.'
                  );
                  setRejectTarget(null);
                  notify('Submission rejected.', 'info');
                  await loadAll();
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-400"
              >
                <XCircle className="h-4 w-4" />
                Reject
              </button>
            </div>
          </GlassCard>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={confirmDelete?.title || ''}
        message={confirmDelete?.message || ''}
        confirmLabel="Confirm"
        destructive
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          const action = confirmDelete?.action;
          setConfirmDelete(null);
          if (action) await action();
        }}
      />
    </div>
  );
}
