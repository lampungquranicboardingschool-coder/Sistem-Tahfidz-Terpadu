import React, { useEffect } from 'react';
import { X, AlertCircle, CheckCircle2, Info, Inbox } from 'lucide-react';

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-5 border-b border-slate-200/80 mb-6">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F243D] leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-[#526479] mt-1 leading-relaxed max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>
      )}
    </div>
  );
}

export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className = '',
  noPadding = false,
}: {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  noPadding?: boolean;
}) {
  return (
    <section className={`bg-white border border-slate-200 rounded-xl ${className}`}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-semibold text-[#0F243D]">{title}</h2>}
            {subtitle && <p className="text-xs text-[#526479] mt-0.5">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={noPadding ? '' : 'p-5'}>{children}</div>
    </section>
  );
}

export function MetricTile({
  label,
  value,
  meta,
  accent = 'navy',
}: {
  label: string;
  value: string | number;
  meta?: string;
  accent?: 'navy' | 'teal' | 'gold' | 'amber' | 'slate';
}) {
  const valueColor =
    accent === 'gold'
      ? 'text-[#A67410]'
      : accent === 'teal'
      ? 'text-[#0E7C7B]'
      : accent === 'amber'
      ? 'text-[#B45309]'
      : 'text-[#0F243D]';

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between min-h-[104px]">
      <span className="text-xs font-medium text-[#526479]">{label}</span>
      <div className={`text-2xl font-semibold tracking-tight tabular-nums mt-2 ${valueColor}`}>
        {value}
      </div>
      {meta && (
        <span className="text-xs text-[#64748B] mt-1 leading-snug">{meta}</span>
      )}
    </div>
  );
}

export function StatusText({ status }: { status: string }) {
  const lower = status.toLowerCase();
  let color = 'text-[#526479]';
  if (
    lower.includes('melampaui') ||
    lower.includes('lulus') ||
    lower.includes('sangat baik') ||
    lower.includes('lancar') ||
    lower === 'aktif' ||
    lower === 'diterbitkan' ||
    lower === 'terverifikasi' ||
    lower === 'selesai'
  ) {
    color = 'text-[#0E7C7B] font-medium';
  } else if (
    lower.includes('mencapai') ||
    lower === 'baik' ||
    lower.includes('cukup lancar') ||
    lower.includes('sedang')
  ) {
    color = 'text-[#002B54] font-medium';
  } else if (
    lower.includes('pendampingan') ||
    lower.includes('perlu') ||
    lower.includes('belum lulus') ||
    lower.includes('belum mencapai') ||
    lower.includes('mengulang') ||
    lower === 'nonaktif'
  ) {
    color = 'text-[#B45309] font-medium';
  } else if (lower.includes('dijadwalkan') || lower === 'draf') {
    color = 'text-[#9A6A0A] font-medium';
  }

  return <span className={`text-xs whitespace-nowrap ${color}`}>{status}</span>;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div className="w-11 h-11 rounded-xl bg-slate-100 text-[#526479] flex items-center justify-center mb-3">
        <Inbox className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-semibold text-[#0F243D]">{title}</h3>
      <p className="text-xs text-[#526479] mt-1 max-w-sm leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 px-4 py-2 bg-[#002B54] text-white text-xs font-medium rounded-lg hover:bg-[#0F3D6B] transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'max-w-2xl',
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 overflow-y-auto no-print"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} bg-white border border-slate-200 rounded-xl shadow-xl my-auto max-h-[92vh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-100 shrink-0">
          <div>
            <h3 className="text-base font-semibold text-[#0F243D]">{title}</h3>
            {subtitle && <p className="text-xs text-[#526479] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="p-1.5 rounded-lg text-[#526479] hover:bg-slate-100 hover:text-[#0F243D] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Lanjutkan',
  danger = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} title={title} onClose={onCancel} maxWidth="max-w-md">
      <p className="text-sm text-[#526479] leading-relaxed">{message}</p>
      <div className="flex justify-end gap-2.5 mt-6">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-xs font-medium text-[#526479] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`px-4 py-2 text-xs font-medium text-white rounded-lg cursor-pointer ${
            danger ? 'bg-[#B91C1C] hover:bg-[#991B1B]' : 'bg-[#002B54] hover:bg-[#0F3D6B]'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: { type: 'success' | 'error' | 'info'; message: string } | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;
  const Icon =
    toast.type === 'success' ? CheckCircle2 : toast.type === 'error' ? AlertCircle : Info;
  const styles =
    toast.type === 'success'
      ? 'bg-white border-[#0E7C7B]/30 text-[#0F243D]'
      : toast.type === 'error'
      ? 'bg-white border-[#B91C1C]/30 text-[#0F243D]'
      : 'bg-white border-[#C88E1A]/40 text-[#0F243D]';
  const iconColor =
    toast.type === 'success'
      ? 'text-[#0E7C7B]'
      : toast.type === 'error'
      ? 'text-[#B91C1C]'
      : 'text-[#C88E1A]';

  return (
    <div className="fixed bottom-5 right-5 z-[60] max-w-sm w-[calc(100%-2.5rem)] no-print">
      <div className={`flex items-start gap-3 p-3.5 rounded-xl border shadow-lg ${styles}`}>
        <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
        <p className="text-xs leading-relaxed flex-1">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          className="text-slate-400 hover:text-slate-600 cursor-pointer"
          aria-label="Tutup notifikasi"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function FormField({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-[#0F243D] mb-1.5">
        {label} {required && <span className="text-[#B91C1C]">*</span>}
      </span>
      {children}
      {hint && <span className="block text-[11px] text-[#64748B] mt-1">{hint}</span>}
    </label>
  );
}

export const inputCls =
  'w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-[#0F243D] placeholder:text-slate-400 focus:outline-none focus:border-[#002B54] focus:ring-2 focus:ring-[#002B54]/10 transition-colors';

export const btnPrimaryCls =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#002B54] rounded-lg hover:bg-[#0F3D6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

export const btnSecondaryCls =
  'inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-[#0F243D] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

export const btnGoldCls =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-[#001F3D] bg-[#E8BE5E] rounded-lg hover:bg-[#D9AA3C] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50';
