import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { StarfieldCanvas } from './StarfieldCanvas';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { HomePreloader } from './HomePreloader';
import {
  BackToTopButton,
  CustomCursor,
  ScrollProgressBar,
  ToastStack,
} from './CosmicEffects';

export function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();

  useEffect(() => {
    try {
      if (
        location.pathname === '/stories' &&
        sessionStorage.getItem('gsc_stories_restore') === '1'
      ) {
        return;
      }
    } catch {
      // ignore storage errors
    }
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="relative min-h-screen flex flex-col">
      <HomePreloader />
      <ScrollProgressBar />
      <StarfieldCanvas />
      <CustomCursor />

      <Navbar />
      <main className="relative z-10 flex-1 pt-[88px]">{children}</main>
      <Footer />

      <BackToTopButton />
      <ToastStack />
    </div>
  );
}
