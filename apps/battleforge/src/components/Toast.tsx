"use client";

import {
  useState,
  useEffect,
  useCallback,
  createContext,
  useContext,
} from "react";
import { Check, Info, TriangleAlert, X, OctagonAlert } from "lucide-react";
import { Button, IconButton } from "@battlewithbytes/ui";

export type ToastType = "info" | "success" | "warning" | "error";

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((toast: Omit<ToastMessage, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </ToastContext.Provider>
  );
}

function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div className="fixed bottom-5 right-5 z-[10000] flex max-w-[400px] flex-col gap-2.5">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

const TONES = {
  info: { border: "border-info", text: "text-info", Icon: Info },
  success: { border: "border-accent", text: "text-accent", Icon: Check },
  warning: { border: "border-warn", text: "text-warn", Icon: TriangleAlert },
  error: { border: "border-danger", text: "text-danger", Icon: OctagonAlert },
} as const;

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}) {
  useEffect(() => {
    if (toast.duration !== 0) {
      const timer = setTimeout(() => {
        onDismiss(toast.id);
      }, toast.duration || 5000);
      return () => clearTimeout(timer);
    }
  }, [toast.id, toast.duration, onDismiss]);

  const { border, text, Icon } = TONES[toast.type];

  return (
    <div
      role={toast.type === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-panel border bg-surface px-4 py-3 ${border}`}
    >
      <Icon aria-hidden="true" className={`mt-0.5 size-4 shrink-0 ${text}`} />

      <div className="min-w-0 flex-1">
        <div className="font-mono text-sm font-semibold text-ink">
          {toast.title}
        </div>
        {toast.message && (
          <div className="mt-1 text-xs leading-snug text-ink-muted">
            {toast.message}
          </div>
        )}
        {toast.action && (
          <Button
            size="xs"
            variant="secondary"
            className="mt-2"
            onClick={() => {
              toast.action!.onClick();
              onDismiss(toast.id);
            }}
          >
            {toast.action.label}
          </Button>
        )}
      </div>

      <IconButton label="Dismiss" size="xs" onClick={() => onDismiss(toast.id)}>
        <X aria-hidden="true" />
      </IconButton>
    </div>
  );
}
