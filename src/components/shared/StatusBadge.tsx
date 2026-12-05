import { Badge } from "@/components/ui/badge";
import { INSCRIPTION_STATUS } from "@/lib/constants";

interface StatusBadgeProps {
  statut?: string | null;
}

export function StatusBadge({ statut }: StatusBadgeProps) {
  const normalized = (statut ?? "").trim().toUpperCase();

  if (normalized === "VALIDEE" || statut === INSCRIPTION_STATUS.APPROVED) {
    return <Badge variant="success">Validee</Badge>;
  }

  if (normalized === "EN_ATTENTE" || statut === INSCRIPTION_STATUS.PENDING) {
    return <Badge variant="warning">En attente</Badge>;
  }

  if (normalized === "REJETEE" || statut === INSCRIPTION_STATUS.REJECTED) {
    return <Badge variant="danger">Rejetee</Badge>;
  }

  if (normalized === "BLOQUEE" || normalized === "DISABLED") {
    return <Badge variant="danger">Bloquee</Badge>;
  }

  return <Badge variant="outline">{statut || "-"}</Badge>;
}