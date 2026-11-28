import { Badge } from "@/components/ui/badge";
import { INSCRIPTION_STATUS } from "@/lib/constants";

interface StatusBadgeProps {
  statut?: string;
}

export function StatusBadge({ statut }: StatusBadgeProps) {
  if (statut === INSCRIPTION_STATUS.APPROVED) {
    return <Badge variant="success">Approuve</Badge>;
  }
  if (statut === INSCRIPTION_STATUS.PENDING) {
    return <Badge variant="warning">En attente</Badge>;
  }
  if (statut === INSCRIPTION_STATUS.REJECTED) {
    return <Badge variant="danger">Rejete</Badge>;
  }
  return <Badge variant="outline">-</Badge>;
}