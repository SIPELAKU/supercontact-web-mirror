"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Contact, Note, Task } from "@/lib/models/types";
import { notify } from "@/lib/notifications";
import EditContactModal from "@/components/contact/modal/EditContactModal";
import AddTaskModal from "@/components/contact/modal/AddTaskModal";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { useDeleteContact } from "@/lib/hooks/useContacts";
import { useContactChanged } from "@/lib/store/contactChanges";
import { useAuth } from "@/lib/context/AuthContext";
import { CircularProgress } from "@mui/material";
import { handleError } from "@/lib/utils/errorHandler";
import PageHeader from "@/components/ui/page-header";
import { AppTabs } from "@/components/ui/app-tabs";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";

import { ContactHeader } from "./sections/ContactHeader";
import { ContactInfo } from "./sections/ContactInfo";
import { ContactTags } from "./sections/ContactTags";
import { ContactNotes } from "./sections/ContactNotes";
import { ContactTasks } from "./sections/ContactTasks";
import { ContactEmailTab } from "./sections/ContactEmailTab";
import { ContactWhatsAppTab } from "./sections/ContactWhatsAppTab";
import { ContactConversationsTab } from "./sections/ContactConversationsTab";

type ProfileTab = "overview" | "activity" | "email" | "whatsapp" | "conversations";
const VALID_TABS: ProfileTab[] = ["overview", "activity", "email", "whatsapp", "conversations"];

// Activity tab, md and up: the page is one screen tall (minus the 52px
// Topbar) and Notes and Tasks share what the header leaves, each list
// scrolling on its own: no empty space below, no long page scroll. The
// floor (880px) keeps the activity list at least as tall as it was before
// (200px) on short screens, where the page then scrolls as it did. Phones
// keep the stacked columns and a normal page scroll.
const FILL_SCREEN = "md:flex md:flex-col md:h-[max(calc(100dvh-52px),880px)]";

// Rebuilding the URL from a template silently discards every OTHER query
// param - the table's own ?p / ?q / ?sort included - so switching tabs threw
// away the page and search the user had set. Merge instead of replace.
function withTab(pathname: string, current: URLSearchParams, tab: string) {
    const params = new URLSearchParams(current.toString());
    params.set("tab", tab);
    return `${pathname}?${params.toString()}`;
}

export const ContactDetailClient = () => {
    const { t } = useT();
    const text = t.contactDetail;
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const id = params.id as string;
    const { token } = useAuth();

    const [activeTab, setActiveTab] = useState<ProfileTab>(() => {
        const fromUrl = searchParams.get("tab") as ProfileTab | null;
        return fromUrl && VALID_TABS.includes(fromUrl) ? fromUrl : "overview";
    });

    const [contact, setContact] = useState<Contact | null>(null);
    const [notes, setNotes] = useState<Note[]>([]);
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [openEdit, setOpenEdit] = useState(false);
    const [openDelete, setOpenDelete] = useState(false);
    const [openTaskModal, setOpenTaskModal] = useState(false);
    const [isloadingCreateNote, setisloadingCreateNote] = useState(false);
    const deleteMutation = useDeleteContact();

    const fetchContact = async () => {
        try {
            if (!token) {
                notify.error(text.tokenMissing);
                router.push("/login");
                return;
            }
            const res = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/contacts/${id}`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                },
            );
            if (res.ok) {
                const data = await res.json();
                setContact(data.data || data); // Handle potential wrapper
                setNotes(data.data.contact_notes || []);
                setTasks(data.data.contact_tasks || []);
            }
        } catch (error) {
            console.error("Error fetching contact:", error);
        }
    };

    const reloadData = async () => {
        setLoading(true);
        await fetchContact();
        setLoading(false);
    };

    // The assistant changed this contact.
    useContactChanged(reloadData, id);

    // Ported as-is from the deleted DeleteContactModal
    const handleConfirmDelete = async () => {
        if (!contact) return;
        try {
            await deleteMutation.mutateAsync(contact.id);
            reloadData();
            setOpenDelete(false);
            notify.success(t.contacts.delete.success);
        } catch (err: any) {
            notify.error(err.message || t.contacts.delete.failed);
        }
    };

    useEffect(() => {
        if (id) {
            reloadData();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const handleTabChange = useCallback(
        (tab: ProfileTab) => {
            setActiveTab(tab);
            router.replace(withTab(`/contact/detail/${id}`, searchParams, tab), { scroll: false });
        },
        [id, router]
    );

    const handleSaveNote = async (noteText: string) => {
        setisloadingCreateNote(true);
        if (!noteText.trim()) {
            setisloadingCreateNote(false);
            return;
        }

        if (!token) {
            notify.error(text.tokenMissing);
            router.push("/login");
            return;
        }

        try {
            const res = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/contacts/${id}/notes`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ note: noteText }),
                },
            );

            if (res.ok) {
                reloadData();
                setisloadingCreateNote(false);
                notify.success(text.noteAdded);
            } else {
                const errorData = await res.json();
                const message = handleError(errorData, "Adding note")
                notify.error(text.error, {
                    description: message,
                });
            }
        } catch (error) {
            const message = handleError(error, "Adding note")
            notify.error(text.error, {
                description: message,
            });
            setisloadingCreateNote(false);
        }
    };

    const handleCreateTask = () => {
        setOpenTaskModal(true);
    };

    if (loading && !contact) {
        return (
            <div className="flex items-center justify-center h-screen gap-4">
                <CircularProgress size={30} />
            </div>
        );
    }

    if (!contact) {
        return (
            <div className="flex flex-col items-center justify-center h-screen border border-dashed border-gray-200 rounded-xl bg-gray-50">
                <p className="text-gray-500 font-medium">{text.notFound}</p>
                <p className="text-sm text-gray-400 mt-1">{text.notFoundHint}</p>
            </div>
        );
    }

    return (
        <div className={cn("w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 pb-8 space-y-6", activeTab === "activity" && FILL_SCREEN)}>
            <PageHeader
                title={contact.name}
                breadcrumbs={[{ label: text.breadcrumbContacts, href: "/contact" }, { label: contact.name }]}
                backHref="/contact"
                backLabel={text.backToContacts}
            />

            <ContactHeader contact={contact} onEdit={() => setOpenEdit(true)} />

            <AppTabs<ProfileTab>
                value={activeTab}
                onChange={handleTabChange}
                tabs={[
                    { value: "overview", label: text.tabs.overview },
                    { value: "activity", label: text.tabs.activity },
                    { value: "email", label: text.tabs.email },
                    { value: "whatsapp", label: text.tabs.whatsapp },
                    { value: "conversations", label: text.tabs.conversations },
                ]}
            />

            {activeTab === "overview" && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="flex flex-col gap-6 md:col-span-2">
                        <ContactInfo contact={contact} />
                    </div>
                    <div className="flex flex-col gap-6 md:col-span-2">
                        {/* Real tags since Phase 3 (spec A0.1): rows in
                            `contact_tags`, not three hard-coded strings. The
                            card writes through PUT /contacts/{id}/tags and
                            asks for a reload so the header and the list agree. */}
                        <ContactTags
                            contactId={contact.id}
                            tags={contact.tags ?? []}
                            onChanged={reloadData}
                        />
                    </div>
                </div>
            )}

            {activeTab === "activity" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:min-h-0 md:flex-1 md:grid-rows-[minmax(0,1fr)]">
                    <ContactNotes
                        contactName={contact.name}
                        notes={notes}
                        onSaveNote={handleSaveNote}
                        isSaving={isloadingCreateNote}
                    />
                    <ContactTasks tasks={tasks} onAddTask={handleCreateTask} />
                </div>
            )}

            {activeTab === "email" && token && (
                <ContactEmailTab
                    contactId={id}
                    isSubscriber={contact.is_subscriber}
                    mailingLists={contact.mailing_lists || []}
                    token={token}
                    onChanged={reloadData}
                />
            )}

            {activeTab === "whatsapp" && token && (
                <ContactWhatsAppTab
                    contactId={id}
                    contactName={contact.name}
                    isRecipient={contact.is_recipient}
                    broadcastGroups={contact.broadcast_groups || []}
                    token={token}
                    onChanged={reloadData}
                />
            )}

            {activeTab === "conversations" && (
                <ContactConversationsTab contactId={id} contactName={contact.name} />
            )}

            <EditContactModal
                open={openEdit}
                initialData={contact}
                onClose={() => setOpenEdit(false)}
                onSuccess={reloadData}
            />
            <ConfirmationPopup
                isOpen={openDelete}
                onClose={() => setOpenDelete(false)}
                onConfirm={handleConfirmDelete}
                title={t.contacts.delete.title}
                description={formatText(t.contacts.delete.description, { name: contact?.name ?? "" })}
                confirmText={t.contacts.delete.confirm}
                variant="danger"
                isLoading={deleteMutation.isPending}
            />
            <AddTaskModal
                open={openTaskModal}
                onClose={() => setOpenTaskModal(false)}
                onSuccess={reloadData}
                contactId={id}
            />
        </div>
    );
};
