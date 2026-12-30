import { Contact } from "@/lib/models/types";
import { AppButton } from "@/components/ui/app-button";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { getInitials } from "@/lib/utils/initials";

interface ContactHeaderProps {
    contact: Contact;
    onEdit: () => void;
}

export const ContactHeader = ({ contact, onEdit }: ContactHeaderProps) => {
    const { t } = useT();
    const text = t.contactDetail.header;
    return (
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-6">
            <div className="flex items-center gap-4">
                {/* Initials drawn here: the picture used to come from an outside
                    avatar service, which was sent every contact's name. */}
                <div
                    aria-hidden
                    className="w-16 h-16 rounded-full bg-[#5479EE] flex items-center justify-center text-white overflow-hidden text-2xl font-semibold"
                >
                    {getInitials(contact.name)}
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">{contact.name}</h1>
                    <p className="text-gray-500">
                        {formatText(text.positionAtCompany, {
                            position: contact.position ?? "",
                            company: contact.company ?? "",
                        })}
                    </p>
                </div>
            </div>
            <div className="flex gap-3">
                <AppButton onClick={onEdit} variantStyle="primary">
                    {text.edit}
                </AppButton>
            </div>
        </div>
    );
};
