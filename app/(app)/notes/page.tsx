"use client";

import BannerDashboard from "@/components/ui/banner-dashboard";
import { SortOrder } from "@/lib/models/types";
import { useState, useEffect } from "react";
import { IoIosAdd, IoIosSearch } from "react-icons/io";
import { BiSolidBellRing } from "react-icons/bi";
import AddNoteModal from "@/components/modal/AddNote";
import { Note } from "@/lib/models/types";
import { GetRelativeTime } from "@/lib/utils";
import EditNoteModal from "@/components/modal/EditNote";
import { useAuth } from "@/lib/context/AuthContext";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { AppButton } from "@/components/ui/app-button";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { useSalesChanged } from "@/lib/store/salesChanges";
import PageHeader from "@/components/ui/page-header";
import { Stack } from "@mui/material";
import { handleError } from "@/lib/utils/errorHandler";
import { notify } from "@/lib/notifications";
import { deleteNote } from "@/lib/api/notes";
import { useConfirmationPopup } from "@/components/ui/confirmation-popup";
import { DeleteButton } from "@/components/ui/app-action-buttons-table";
import { useT } from "@/lib/hooks/useT";
import { richText } from "@/lib/utils/richText";
import { PageTour } from "@/components/tour/PageTour";
import { TourButton } from "@/components/tour/TourButton";
import { NOTE_PREVIEWS } from "@/components/tour/previews/NotePreviews";
import { usePageTour } from "@/lib/hooks/usePageTour";
import { NOTE_EMPTY_TOUR, NOTE_TOUR } from "@/lib/tours/notes";

export default function NotesPage() {
  const { getToken } = useAuth();
  const { t, nav } = useT();
  const text = t.notes;
  const [order, setOrder] = useState<SortOrder>("");
  const [openAdd, setOpenAdd] = useState(false);
  const [openEdit, setOpenEdit] = useState(false);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [selectedId, setSelectedId] = useState<string>("");
  const [dataNote, setDataNote] = useState<Note[]>([]);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const { confirm, confirmationPopup } = useConfirmationPopup();
  // Whether the last load answered: the guide waits for it, and does not start after a failed one.
  const [loadState, setLoadState] = useState<"loading" | "ok" | "failed">("loading");

  const loadDataAgain = async () => {
    try {
      const token = await getToken();
      if (!token) return;

      // Encoded, so a search with "&", "#" or "+" reaches the API whole.
      const query = new URLSearchParams({ search: debouncedSearch, sort_order: order });
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/notes?${query.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const res = await response.json();
      const notes = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.notes)
          ? res.data.notes
          : [];
      setDataNote(notes);
      setLoadState(response.ok ? "ok" : "failed");
    } catch (error) {
      const message = handleError(error, "Loading notes")
      notify.error(text.errorTitle, {
        description: message,
      });
      setDataNote([]);
      setLoadState("failed");
    }
  };

  function handleEdit(item: Note, id: string) {
    setSelectedNote(item);
    setSelectedId(id);
    setOpenEdit(true);
  }

  function handleDelete(item: Note) {
    confirm({
      variant: "danger",
      title: text.deleteTitle,
      description: richText(text.deleteConfirm, {
        title: <span className="font-semibold">&quot;{item.title}&quot;</span>,
      }),
      confirmText: t.common.confirm.delete,
      cancelText: t.common.confirm.cancel,
      onConfirm: async () => {
        try {
          const token = await getToken();
          if (!token) return;

          await deleteNote(token, item.id);
          notify.success(text.deleted, {
            description: text.deletedDescription,
          });
          await loadDataAgain();
        } catch (error) {
          const message = handleError(error, "Deleting note");
          notify.error(text.errorTitle, {
            description: message,
          });
        }
      },
    });
  }

  useEffect(() => {
    loadDataAgain();
  }, [debouncedSearch, order]);

  // The assistant saved, changed or deleted a note while this page is open.
  useSalesChanged(["note"], loadDataAgain);

  const hasLoaded = loadState === "ok";
  const tour = usePageTour(dataNote.length === 0 ? NOTE_EMPTY_TOUR : NOTE_TOUR, { ready: hasLoaded });

  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
      <PageHeader
        title={nav("Notes")}
        titleAction={tour.enabled && <TourButton ref={tour.buttonRef} onClick={tour.start} disabled={!hasLoaded} />}
        breadcrumbs={[{ label: nav("Home") }, { label: nav("Notes") }]}
      />

      <div className="w-full flex flex-col md:flex-row md:items-center gap-3 md:gap-4 border-b pb-4">
        <div data-tour="note-search" className="w-full md:flex-1">
          <AppInput
            startIcon={<IoIosSearch />}
            placeholder={text.search}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            fullWidth
            isBgWhite
            rounded="30px"
          />
        </div>

        {/* RIGHT CONTROLS */}
        <div className="w-full md:w-auto flex flex-col sm:flex-row gap-2 md:gap-3 md:shrink-0">
          <div data-tour="note-sort" className="w-full sm:w-48">
            <AppSelect
              value={order}
              placeholder={text.sortBy}
              onChange={(e) => setOrder(e.target.value as SortOrder)}
              options={[
                { value: "", label: text.sortBy },
                { value: "asc", label: text.oldest },
                { value: "desc", label: text.newest },
              ]}
              fullWidth
              isBgWhite
            />
          </div>

          <div className="w-full sm:w-auto">
            <AppButton
              data-tour="note-add"
              onClick={() => setOpenAdd(true)}
              variantStyle="primary"
              color="primary"
              startIcon={<IoIosAdd />}
              className="whitespace-nowrap px-5"
            >
              {text.add}
            </AppButton>
          </div>
        </div>
      </div>

      {dataNote.length === 0 && (
        <div data-tour="note-empty" className="flex justify-center items-center h-64">
          <p className="text-gray-500">{text.noneFound}</p>
        </div>
      )}
      <Stack spacing={2}>
        {dataNote.map((item, i) => (
          <div
            data-tour="note-row"
            onClick={() => handleEdit(item, item.id)}
            key={i}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") handleEdit(item, item.id);
            }}
            className="drop-shadow-xl cursor-pointer"
          >
            <div className="flex justify-between rounded-md items-center p-4 border-l-8 border-[#6739EC] bg-white">
              <div className="flex flex-col items-start gap-2">
                <div data-tour="note-reminder" className="flex gap-2 items-center text-sm bg-amber-200 text-amber-500 px-4 py-2 rounded-full">
                  <BiSolidBellRing />
                  {GetRelativeTime(item.reminder_date, item.reminder_time, text.reminderTime)}
                </div>
                <h1 className="font-semibold">{item?.title}</h1>
                <div className="text-gray-500">{item?.content}</div>
              </div>
              <div className="flex items-center gap-2">
                <div>{GetRelativeTime(item.reminder_date, item.reminder_time, text.reminderTime)}</div>
                <DeleteButton
                  data-tour="note-delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(item);
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </Stack>

      <AddNoteModal
        open={openAdd}
        onClose={() => setOpenAdd(false)}
        onSuccess={loadDataAgain}
      />

      <EditNoteModal
        open={openEdit}
        initialData={selectedNote}
        id={selectedId}
        onClose={() => setOpenEdit(false)}
        onSuccess={loadDataAgain}
      />

      {confirmationPopup}

      <PageTour tour={tour} text={t.tour.notes} previews={NOTE_PREVIEWS} />
    </div>
  );
}
