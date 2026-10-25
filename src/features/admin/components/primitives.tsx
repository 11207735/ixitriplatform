"use client";
import {
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  type ReactNode,
} from "react";
import { Search, X, Inbox, Copy, Check } from "lucide-react";
import { useState } from "react";
import { useAdminDemo } from "../demo-context";
export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`ad-badge ad-badge-${status.replaceAll("_", "-")}`}>
      {status.replaceAll("_", " ")}
    </span>
  );
}
export function Panel({
  title,
  subtitle,
  actions,
  children,
  className = "",
}: {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`ad-panel ${className}`}>
      {title && (
        <header className="ad-panel-heading">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}
export function SearchToolbar({
  value,
  onChange,
  placeholder = "Search records…",
  children,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  children?: ReactNode;
}) {
  return (
    <div className="ad-toolbar">
      <label className="ad-search">
        <Search size={18} />
        <input
          aria-label={placeholder}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      <div className="ad-filter-controls">{children}</div>
    </div>
  );
}
export function EmptyState({
  title = "No matching records",
  description = "Try a different search or filter.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="ad-empty">
      <Inbox size={30} />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
export function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`ad-dialog ${wide ? "ad-dialog-wide" : ""}`}
      aria-labelledby={titleId}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="ad-dialog-inner">
        <header>
          <div>
            <p className="ad-kicker">DEMO WORKSPACE</p>
            <h2 id={titleId}>{title}</h2>
          </div>
          <button
            className="ad-icon-button"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
export function ConfirmationDialog({
  title,
  description,
  onConfirm,
  onClose,
}: {
  title: string;
  description: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <p className="ad-muted">{description}</p>
      <div className="ad-dialog-actions">
        <button className="ad-button" onClick={onClose}>
          Cancel
        </button>
        <button className="ad-button ad-danger" onClick={onConfirm}>
          Delete demo product
        </button>
      </div>
    </Modal>
  );
}
export function CopyControl({
  value,
  label = "Copy",
}: {
  value: string;
  label?: string;
}) {
  const [message, setMessage] = useState("");
  return (
    <span className="ad-copy">
      <button
        className="ad-button ad-small-button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setMessage("Copied");
          } catch {
            setMessage("Select the text to copy manually.");
          }
        }}
      >
        {message === "Copied" ? <Check size={14} /> : <Copy size={14} />}{" "}
        {label}
      </button>
      <span className="ad-caption" role="status">
        {message}
      </span>
    </span>
  );
}
export function BackendNotice({ children }: { children?: ReactNode }) {
  const { shared } = useAdminDemo();
  return (
    <div className="ad-notice">
      {children ??
        (shared
          ? "Product and shop settings are saved on the server. Financial records remain illustrative; Etsy verification is configured separately."
          : "This is a public demo. Records are illustrative; products, applications and partner tools are saved locally in this browser. No live accounts or financial services.")}
    </div>
  );
}
export function SectionIntro({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="ad-section-intro">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {actions}
    </div>
  );
}
export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  const fieldId = useId();
  const hintId = `${fieldId}-hint`;
  const control = isValidElement<{ id?: string; "aria-describedby"?: string }>(
    children,
  )
    ? cloneElement(children, {
        id: fieldId,
        "aria-describedby": hint ? hintId : children.props["aria-describedby"],
      })
    : children;
  return (
    <div className="ad-field">
      <label htmlFor={fieldId}>{label}</label>
      {control}
      {hint && <small id={hintId}>{hint}</small>}
    </div>
  );
}

export function DetailGrid({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="ad-detail-grid">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function LoadingSkeleton() {
  return (
    <div className="ad-loading" aria-label="Loading admin page" role="status">
      {[0, 1, 2].map((i) => (
        <div className="ad-skeleton" key={i} />
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}
