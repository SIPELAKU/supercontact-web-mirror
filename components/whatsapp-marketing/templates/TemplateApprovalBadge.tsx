import { Badge } from "@/components/ui/badge";
import { BroadcastTemplateApprovalStatus, BroadcastTemplateCategory } from "@/lib/types/whatsapp-marketing";

/** The colours of each approval status. Also drawn by the page guide's pictures (TemplatePreviews). */
export const TEMPLATE_STATUS_CLASSES: Record<BroadcastTemplateApprovalStatus, string> = {
    "Not submitted": "bg-gray-100 text-gray-700 hover:bg-gray-200 border-none",
    "Received": "bg-blue-100 text-blue-700 hover:bg-blue-200 border-none",
    "Pending": "bg-orange-100 text-orange-700 hover:bg-orange-200 border-none",
    "Approved": "bg-green-100 text-green-700 hover:bg-green-200 border-none",
    "Rejected": "bg-red-100 text-red-700 hover:bg-red-200 border-none",
    "Paused": "bg-amber-100 text-amber-700 hover:bg-amber-200 border-none",
    "Disabled": "bg-slate-200 text-slate-700 hover:bg-slate-300 border-none",
};

interface ApprovalStatusBadgeProps {
    status: BroadcastTemplateApprovalStatus;
}
export function TemplateApprovalStatusBadge({ status }: ApprovalStatusBadgeProps) {
    const className = TEMPLATE_STATUS_CLASSES[status] ?? "";

    return (
        <Badge className={`rounded-full px-3 py-1 font-medium ${className}`} variant="secondary">
            {status}
        </Badge>
    );
}

interface CategoryBadgeProps {
    category: BroadcastTemplateCategory | null;
}
export function TemplateCategoryBadge({ category }: CategoryBadgeProps) {
    if (!category) return null;
    return (
        <Badge
            className="rounded-full px-3 py-1 font-medium bg-gray-100 text-gray-600 hover:bg-gray-200 border-none"
            variant="secondary"
        >
            {category}
        </Badge>
    );
}
