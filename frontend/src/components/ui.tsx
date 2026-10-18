import type { ButtonHTMLAttributes, ReactNode } from "react";
import { createPortal } from "react-dom";
import type { LucideIcon } from "lucide-react";
import "./ui.css";

type Size = "md" | "sm";

/* ---------- Button (text + optional leading icon) ---------- */
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: LucideIcon;
  size?: Size;
};

export function Button({
  icon: Icon,
  size = "md",
  className = "",
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={`btn btn--${size} ${className}`.trim()} {...rest}>
      {Icon && <Icon size={16} aria-hidden="true" />}
      {children}
    </button>
  );
}

/* ---------- IconButton (icon only, label is required for a11y) ---------- */
type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  icon: LucideIcon;
  label: string;
  size?: Size;
};

export function IconButton({
  icon: Icon,
  label,
  size = "md",
  className = "",
  type = "button",
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`icon-btn icon-btn--${size} ${className}`.trim()}
      {...rest}
    >
      <Icon size={size === "sm" ? 16 : 18} aria-hidden="true" />
    </button>
  );
}

/* ---------- LinkButton (looks like text, behaves like a button) ---------- */
export function LinkButton({
  className = "",
  type = "button",
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={`link ${className}`.trim()} {...rest}>
      {children}
    </button>
  );
}

/* ---------- Pill ---------- */
export function Pill({ children }: { children: ReactNode }) {
  return <span className="pill">{children}</span>;
}

/* ---------- ConfirmModal (confirmation dialog for destructive actions) ---------- */
type ConfirmModalProps = {
  open: boolean;
  title?: string;
  message: ReactNode;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmModal({
  open,
  title = "Are you sure?",
  message,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  if (!open) return null;

  return createPortal(
    <div className="confirm-overlay" onClick={onClose}>
      <div
        className="confirm-modal"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="confirm-modal__title">{title}</h2>
        <p className="confirm-modal__message">{message}</p>
        <div className="confirm-modal__actions">
          <Button onClick={onConfirm}>OK</Button>
          <Button onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
