"use client";

import { AlertTriangle, CheckCircle, Info, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

type Variant = "primary" | "danger" | "info";

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: Variant;
  loading?: boolean;
  hideCloseButton?: boolean;
}

const VARIANT_ICONS: Record<
  Variant,
  { icon: React.ElementType; color: string; bg: string }
> = {
  primary: {
    icon: CheckCircle,
    color: "text-primary",
    bg: "bg-primary/10",
  },
  danger: {
    icon: AlertTriangle,
    color: "text-danger",
    bg: "bg-danger/10",
  },
  info: {
    icon: Info,
    color: "text-info",
    bg: "bg-info/10",
  },
};

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirmer",
  cancelLabel = "Annuler",
  variant = "primary",
  loading = false,
  hideCloseButton = true,
}: ConfirmDialogProps) {
  const { icon: Icon, color, bg } = VARIANT_ICONS[variant];

  return (
    <Dialog open={open} onClose={onClose} hideCloseButton={hideCloseButton}>
      <DialogHeader withCloseButton={!hideCloseButton}>
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${bg}`}
          >
            <Icon aria-hidden="true" className={`h-5 w-5 ${color}`} />
          </div>
          <div className="flex-1">
            <DialogTitle>{title}</DialogTitle>
            {description && (
              <DialogDescription>{description}</DialogDescription>
            )}
          </div>
        </div>
      </DialogHeader>
      <DialogFooter>
        <Button
          variant="outline"
          onClick={onClose}
          disabled={loading}
          autoFocus={variant === "danger"}
        >
          {cancelLabel}
        </Button>
        <Button
          variant={variant === "danger" ? "danger" : "primary"}
          onClick={onConfirm}
          disabled={loading}
          aria-busy={loading}
          autoFocus={variant !== "danger"}
        >
          {loading && (
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
          )}
          {confirmLabel}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}