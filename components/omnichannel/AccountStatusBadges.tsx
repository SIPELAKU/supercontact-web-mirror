import { Badge } from "@/components/ui/badge";
import { WhatsAppApprovalStatus } from "@/lib/types/omnichannel";
import { useT } from "@/lib/hooks/useT";

interface ActiveStatusBadgeProps {
  isActive: boolean;
}
export function ActiveStatusBadge({ isActive }: ActiveStatusBadgeProps) {
  const text = useT().t.ticketSettings.common;
  const className = isActive
    ? "bg-green-100 text-green-700 hover:bg-green-200 border-none"
    : "bg-red-100 text-red-700 hover:bg-red-200 border-none";

  return (
    <Badge className={`rounded-full px-3 py-1 font-medium ${className}`} variant="secondary">
      {isActive ? text.active : text.inactive}
    </Badge>
  );
}

interface WhatsAppStatusBadgeProps {
  status: WhatsAppApprovalStatus | null | undefined;
}
export function WhatsAppStatusBadge({ status }: WhatsAppStatusBadgeProps) {
  const labels: Record<WhatsAppApprovalStatus, string> = useT().t.channelSettings.accounts.whatsappStatuses;
  if (!status) return null;

  let className = "";
  switch (status) {
    case "approved":
      className = "bg-green-100 text-green-700 hover:bg-green-200 border-none";
      break;
    case "pending_approval":
      className = "bg-amber-100 text-amber-700 hover:bg-amber-200 border-none";
      break;
    case "rejected":
      className = "bg-red-100 text-red-700 hover:bg-red-200 border-none";
      break;
  }

  return (
    <Badge className={`rounded-full px-3 py-1 font-medium ${className}`} variant="secondary">
      {labels[status]}
    </Badge>
  );
}

interface BranchBadgeProps {
  branch: string;
}
export function BranchBadge({ branch }: BranchBadgeProps) {
  return (
    <Badge
      className="rounded-full px-3 py-1 font-medium bg-indigo-100 text-indigo-700 hover:bg-indigo-200 border-none"
      variant="secondary"
    >
      {branch}
    </Badge>
  );
}
