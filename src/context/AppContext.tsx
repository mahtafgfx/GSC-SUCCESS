import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, limit, query } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import type { Language } from '../types';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  reducedMotion: boolean;
  toggleReducedMotion: () => void;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  adminChecking: boolean;
  notify: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  toasts: ToastItem[];
  homeHeroReady: boolean;
  preloaderDone: boolean;
  markHomeHeroReady: () => void;
  markPreloaderDone: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const LANG_KEY = 'gscitc_lang';
const MOTION_KEY = 'gscitc_reduced_motion';

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  });

  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(MOTION_KEY);
      if (saved === 'true') return true;
      if (saved === 'false') return false;
      return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    } catch {
      return false;
    }
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminChecking, setAdminChecking] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [homeHeroReady, setHomeHeroReady] = useState(false);
  const [preloaderDone, setPreloaderDone] = useState(false);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    if (reducedMotion) {
      document.documentElement.classList.add('reduce-motion');
    } else {
      document.documentElement.classList.remove('reduce-motion');
    }
    try {
      localStorage.setItem(MOTION_KEY, String(reducedMotion));
    } catch {
      // ignore storage errors
    }
  }, [reducedMotion]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      setAdminChecking(true);
      try {
        const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
        if (adminDoc.exists() && nextUser.emailVerified) {
          setIsAdmin(true);
        } else if (nextUser.emailVerified) {
          try {
            await getDocs(query(collection(db, 'submissions'), limit(1)));
            setIsAdmin(true);
          } catch (error) {
            const errorCode =
              typeof error === 'object' &&
              error !== null &&
              'code' in error &&
              typeof error.code === 'string'
                ? error.code
                : '';
            if (errorCode !== 'permission-denied') {
              console.error('Admin access check failed:', error);
            }
            setIsAdmin(false);
          }
        } else {
          setIsAdmin(false);
        }
      } catch (error) {
        console.error('Admin access check failed:', error);
        setIsAdmin(false);
      } finally {
        setAdminChecking(false);
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'en' ? 'bn' : 'en'));
  }, []);

  const toggleReducedMotion = useCallback(() => {
    setReducedMotion((prev) => !prev);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const markHomeHeroReady = useCallback(() => {
    setHomeHeroReady(true);
  }, []);

  const markPreloaderDone = useCallback(() => {
    setPreloaderDone(true);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      reducedMotion,
      toggleReducedMotion,
      user,
      authReady,
      isAdmin,
      adminChecking,
      notify,
      dismissToast,
      toasts,
      homeHeroReady,
      preloaderDone,
      markHomeHeroReady,
      markPreloaderDone,
    }),
    [
      lang,
      setLang,
      toggleLang,
      reducedMotion,
      toggleReducedMotion,
      user,
      authReady,
      isAdmin,
      adminChecking,
      notify,
      dismissToast,
      toasts,
      homeHeroReady,
      preloaderDone,
      markHomeHeroReady,
      markPreloaderDone,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
