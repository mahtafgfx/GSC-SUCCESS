import { Component, type ErrorInfo, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { BadgeCheck, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function GlassCard({
  children,
  className = '',
  hover = false,
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div
      className={`glass-surface rounded-2xl ${hover ? 'glass-hover' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

export function Reveal({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const { reducedMotion } = useApp();
  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.52, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function VerifiedBadge({ label = 'Verified' }: { label?: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-medium text-[#D3BCFF] whitespace-nowrap shrink-0"
      title={label}
    >
      <BadgeCheck className="h-3.5 w-3.5 text-[#B794F6]" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function SkeletonCard() {
  return (
    <div className="glass-surface rounded-2xl overflow-hidden">
      <div className="h-44 skeleton-purple" />
      <div className="p-5 space-y-3">
        <div className="h-3.5 w-2/5 rounded skeleton-purple" />
        <div className="h-5 w-4/5 rounded skeleton-purple" />
        <div className="h-3.5 w-3/5 rounded skeleton-purple" />
        <div className="pt-2 h-3.5 w-full rounded skeleton-purple" />
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#090216]/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="glass-surface-strong rounded-2xl w-full max-w-md p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <h3 id="confirm-dialog-title" className="text-lg font-semibold text-[#F5F0FF]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            className="text-[#9884BF] hover:text-[#F5F0FF] p-1 rounded-lg transition-colors"
            aria-label={cancelLabel}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#C6B6E8]">{message}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-sm font-medium text-[#C6B6E8] hover:text-[#F5F0FF] border border-[#B794F6]/25 hover:border-[#B794F6]/50 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              destructive
                ? 'bg-rose-500/90 text-white hover:bg-rose-500'
                : 'bg-[#B794F6] text-[#14062B] hover:bg-[#D3BCFF]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'Something went wrong.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#100622] text-[#F5F0FF]">
          <div className="glass-surface-strong rounded-2xl max-w-md w-full p-8 text-center">
            <h2 className="text-xl font-semibold">Something interrupted this page</h2>
            <p className="mt-3 text-sm text-[#C6B6E8] leading-relaxed">
              Please reload to continue. If the issue persists, contact GSCITC.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-5 py-2.5 rounded-xl bg-[#B794F6] text-[#14062B] font-semibold text-sm hover:bg-[#D3BCFF] transition-colors"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
