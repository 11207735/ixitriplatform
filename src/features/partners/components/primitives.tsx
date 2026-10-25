"use client";
import {
  useEffect,
  useId,
  useRef,
  cloneElement,
  isValidElement,
  type ReactNode,
} from "react";
import Link from "next/link";
import { X, FlaskConical, Check } from "lucide-react";
export function PartnerButtonLink({
  href,
  children,
  secondary = false,
}: {
  href: string;
  children: ReactNode;
  secondary?: boolean;
}) {
  return (
    <Link
      className={`pk-button ${secondary ? "pk-secondary" : "pk-primary"}`}
      href={href}
    >
      {children}
    </Link>
  );
}
export function PartnerPanel({
  title,
  description,
  children,
  actions,
  className = "",
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`pk-panel ${className}`}>
      {title && (
        <header className="pk-panel-header">
          <div>
            <h2>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}
export function DemoNotice({ children }: { children?: ReactNode }) {
  return (
    <div className="pk-notice">
      <FlaskConical size={17} />
      <p>
        <strong>Frontend preview. </strong>
        {children ??
          "All identities, activity and earnings are demo data. No authentication, Etsy verification or financial account is connected."}
      </p>
    </div>
  );
}
export function PartnerBadge({ status }: { status: string }) {
  return (
    <span className={`pk-badge pk-badge-${status.replaceAll("_", "-")}`}>
      {status.replaceAll("_", " ")}
    </span>
  );
}
export function PartnerField({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div className="pk-field">
      <label htmlFor={id}>{label}</label>
      {isValidElement<{ id?: string; "aria-describedby"?: string }>(children)
        ? cloneElement(children, {
            id,
            "aria-describedby": hint
              ? `${id}-hint`
              : children.props["aria-describedby"],
          })
        : children}
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </div>
  );
}
export function PartnerDialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="pk-dialog"
      aria-labelledby={id}
      onCancel={onClose}
      onClick={(e) => {
        if (e.currentTarget === e.target) onClose();
      }}
    >
      <div>
        <header>
          <h2 id={id}>{title}</h2>
          <button
            className="pk-icon-button"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={21} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
export function Feedback({ children }: { children: ReactNode }) {
  return (
    <div className="pk-feedback" role="status">
      <Check size={17} />
      <p>{children}</p>
    </div>
  );
}
