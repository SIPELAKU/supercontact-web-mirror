"use client";

import { Suspense } from "react";
import Pagination from "@mui/material/Pagination";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import KeyPeopleCard from "@/components/omnichannel/key-people/KeyPeopleCard";
import KeyPeopleCardSkeleton from "@/components/omnichannel/company/detail-company/KeyPeopleCardSkeleton";
import InputSearch from "@/components/ui/input-search";
import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { useKeyPeople } from "@/lib/hooks/useKeyPeople";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { KEY_PEOPLE_PAGE_SIZE, keyPeoplePageCount } from "@/lib/utils/keyPeople";

// The company's active Admins and Managers, to look up and contact. Read only:
// people are managed in Settings › Users, not here.
function KeyPeopleContent() {
  const text = useT().t.keyPeople;
  const searchParams = useSearchParams();
  const { replace } = useRouter();
  const pathname = usePathname();

  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  // The API searches; one request a second at most while typing.
  const q = useDebounce(searchParams.get("q") ?? "", 1000);
  const { data, isLoading, isError } = useKeyPeople(page, q);
  const people = data?.people ?? [];
  const total = data?.total ?? 0;

  const setParams = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    replace(`${pathname}?${params.toString()}`);
  };

  return (
    <>
      <div className="mt-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <InputSearch
          placeholder={text.searchPlaceholder}
          handleSearch={(term) => setParams({ q: term || null, page: null })}
          searchParams={searchParams}
        />
        <p className="text-xs text-slate-500">{text.scope}</p>
      </div>

      {isError ? (
        <p className="mt-6 text-sm text-red-500">{text.loadFailed}</p>
      ) : isLoading ? (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <KeyPeopleCardSkeleton key={i} />
          ))}
        </div>
      ) : people.length === 0 ? (
        <p className="mt-6 text-sm text-slate-500">
          {q ? formatText(text.noMatch, { search: q }) : text.empty}
        </p>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {people.map((person) => (
            <KeyPeopleCard key={person.id} person={person} />
          ))}
        </div>
      )}

      {total > KEY_PEOPLE_PAGE_SIZE && (
        <div className="mt-6 flex justify-center">
          <Pagination
            count={keyPeoplePageCount(total)}
            page={page}
            onChange={(_, next) => setParams({ page: next > 1 ? String(next) : null })}
            color="primary"
            size="small"
            showFirstButton
            showLastButton
          />
        </div>
      )}
    </>
  );
}

export default function SettingsCompanyKeyPeoplePage() {
  const { t, nav } = useT();
  return (
    <div>
      <SettingsPageHeader
        title={nav("Key People")}
        breadcrumbs={[
          { label: nav("Settings"), href: "/settings" },
          { label: t.companyProfile.title, href: "/settings/general/company" },
          { label: nav("Key People") },
        ]}
      />
      <Suspense>
        <KeyPeopleContent />
      </Suspense>
    </div>
  );
}
