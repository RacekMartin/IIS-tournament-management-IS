import { useCallback, useEffect, useRef, useState } from "react";
import "./layout.css";

type UserMenuProps = {
  username: string;
  avatarUrl?: string;
  onProfile: () => void;
  onSignOut: () => void;
};

type MenuAction = {
  label: string;
  onSelect: () => void;
};

export default function UserMenu({ username, avatarUrl, onProfile, onSignOut }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const actions: MenuAction[] = [
    { label: "Your profile", onSelect: onProfile },
    { label: "Sign out", onSelect: onSignOut },
  ];

  const close = useCallback((focusTrigger: boolean) => {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  }, []);

  // Move focus into the menu when it opens.
  useEffect(() => {
    if (open) itemRefs.current[0]?.focus();
  }, [open]);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (e.target instanceof Node && !rootRef.current?.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [open]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const count = itemRefs.current.length;

    switch (e.key) {
      case "Escape":
        e.preventDefault();
        close(true);
        break;
      case "ArrowDown":
      case "ArrowUp": {
        e.preventDefault();
        const current = itemRefs.current.findIndex((el) => el === document.activeElement);
        const delta = e.key === "ArrowDown" ? 1 : -1;
        const next = (current + delta + count) % count;
        itemRefs.current[next]?.focus();
        break;
      }
      case "Home":
        e.preventDefault();
        itemRefs.current[0]?.focus();
        break;
      case "End":
        e.preventDefault();
        itemRefs.current[count - 1]?.focus();
        break;
      case "Tab":
        close(false);
        break;
    }
  };

  const select = (action: () => void) => () => {
    close(false);
    action();
  };

  return (
    <div className="usermenu" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="usermenu__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="usermenu-panel"
        onClick={() => setOpen((o) => !o)}
      >
        <span>{username}</span>
        <span className="usermenu__avatar" aria-hidden="true">
          {avatarUrl ? <img src={avatarUrl} alt="" /> : username.slice(0, 1).toUpperCase()}
        </span>
      </button>

      {open && (
        <div
          id="usermenu-panel"
          className="usermenu__panel"
          role="menu"
          aria-label="Account"
          onKeyDown={handleKeyDown}
        >
          {actions.map(({ label, onSelect }, i) => (
            <button
              key={label}
              ref={(el) => {
                itemRefs.current[i] = el;
              }}
              type="button"
              role="menuitem"
              tabIndex={-1}
              onClick={select(onSelect)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
