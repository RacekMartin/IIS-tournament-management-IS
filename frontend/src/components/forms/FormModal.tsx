import { createPortal } from "react-dom";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { IconButton } from "../ui.js";

type FormModalProps = {
  title: string;
  onClose: () => void;
  // everything written between <FormModal> </FormModal>
  children: ReactNode;
};

// Tournament and team creation form is modal window - pop up in the currently openned window
export default function FormModal({ title, onClose, children }: FormModalProps) {
  // createPortal renders the pop-up directly in <body>, so it covers the whole screen
  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal__head">
          <h2>{title}</h2>
          <IconButton icon={X} label="Close" size="sm" onClick={onClose} />
        </div>

        {children}
      </div>
    </div>,
    document.body,
  );
}