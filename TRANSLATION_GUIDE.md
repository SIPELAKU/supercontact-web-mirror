# Translation Guide (English / Indonesian)

The logged-in app is shown in English or Indonesian; the user switches with the
**ID / EN** button in the Topbar. Every piece of text a user can see goes
through one dictionary, so a page never mixes languages.

This guide covers the app pages under `app/(app)`. The public site
(`app/(marketing)`, login and register) is different. See
[Public site](#public-site) below.

---

## 1. Where the text lives

| File | What it holds |
|---|---|
| `lib/constants/i18n/en.ts` | Every English text, grouped per page or feature (`contacts`, `pipeline`, `dealForm`, `common`, ...) |
| `lib/constants/i18n/id.ts` | The same keys, in Indonesian |
| `lib/constants/i18n/shared.ts` | The few texts public pages load too, in both languages (section 7) |
| `lib/hooks/useT.ts` | `useT()` returns `{ t, language, nav }` for client components |
| `components/i18n/T.tsx` | `<T k="..." />` for server components |
| `lib/utils/language.ts` | `formatText()`, `dateLocale()`, `lookup()` |
| `lib/utils/dateFnsLocale.ts` | `dateFnsLocale()` for `date-fns` `format()` |

`id.ts` is typed as `Dictionary` (the type of `en.ts`). If you add a key to
`en.ts` and forget it in `id.ts`, or misspell a key, **`tsc` fails**. You can't
ship a missing translation by accident.

---

## 2. Adding text: the 4 steps

**1. Add the key to both files**, in the group for your page:

```ts
// en.ts
contacts: {
  title: "Contacts",
  addContact: "Add Contact",
  deleted: "{count} contact(s) deleted",
},

// id.ts
contacts: {
  title: "Kontak",
  addContact: "Tambah Kontak",
  deleted: "{count} kontak dihapus",
},
```

**2. Use it in the component** (see section 3).

**3. Run `npx tsc --noEmit`.** It must pass.

**4. Check both languages in the browser.** Switch ID ↔ EN in the Topbar. The
text must change at once, with no reload.

---

## 3. Using the text

### Client component (`"use client"`)

```tsx
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";

export function ContactToolbar({ count }: { count: number }) {
  const { t } = useT();
  const text = t.contacts;            // shorter name for the group

  return (
    <>
      <AppButton>{text.addContact}</AppButton>
      <AppInput placeholder={text.searchPlaceholder} />
      <p>{formatText(text.deleted, { count })}</p>
    </>
  );
}
```

### Server component (no `"use client"`)

Server components can't call hooks. Use `<T>`, so the page stays a server
component:

```tsx
import { T } from "@/components/i18n/T";

<PageHeader title={<T k="dashboard.title" />} />
```

The prop must accept `React.ReactNode`. If it only takes `string`, either widen
its type, or move the text into a client component that uses `useT()`.

### Values inside a text

Write placeholders in `{braces}` and fill them with `formatText`. **Never join
strings in code.** Word order differs between the two languages.

```ts
// ✅
deleteDescription: "Are you sure you want to delete contact {name}?",
formatText(text.deleteDescription, { name: contact.name })

// ❌ the Indonesian sentence can't put the name in a different place
`Are you sure you want to delete contact ${contact.name}?`
```

Singular and plural: use two keys when the English differs
(`createdOne: "1 deal created"`, `createdMany: "{count} deals created"`).
Indonesian usually uses the same word for both.

### Dates

```tsx
const { language } = useT();

// date-fns
format(date, "dd MMM yyyy", { locale: dateFnsLocale(language) });  // 07 Des 2026 / 07 Dec 2026

// Intl
date.toLocaleDateString(dateLocale(language), { day: "numeric", month: "long" });
```

Amounts and Rupiah stay `id-ID` in both languages.

---

## 4. What NOT to translate

- **Data from the API**: contact names, product names, stage names, tag names,
  notes, AI answers, error messages the API sends. Show them as they come.
- **Names of channels and products**: WhatsApp, Email, SMS, Smart Capture.
- **Terms the team kept**: Deal, Won / Lost, Pipeline, lead statuses (Contacted,
  Qualified). Use the same words as the existing pages; search `id.ts` first.

---

## 5. Patterns for the cases that are not obvious

### Plain `.ts` helpers (no React)

A helper can't call `useT()`. Give it a `text` parameter **with the English
dictionary as the default**. Old callers then keep working, and tests stay
simple:

```ts
import { en, type Dictionary } from "@/lib/constants/i18n/en";

export function validateItem(
  item: DealItemDraft,
  text: Dictionary["dealForm"]["errors"] = en.dealForm.errors,
) {
  if (!item.product_id) errs.product_id = text.product;
}

// in the component
validateItem(draft, t.dealForm.errors);
```

### Stores (zustand) and state: keep ids, not texts

A text saved in a store or in `useState` stays in the language it was saved in.
Save an id and look the label up while rendering:

```ts
// store
stats: [{ id: "winRate", value: "64%" }]
// component
{t.pipeline.stats[metric.id]}

// state: the API's message, or which of OUR messages to show
const [failed, setFailed] = useState<"notFound" | "loadFailed" | null>(null);
<p>{t.dealForm.ai[failed]}</p>
```

### Lists of options

Build them inside the component with `useMemo` and add `t` (or `text`) to the
dependencies. The `value` stays the same in both languages; only the `label`
changes.

```ts
const statusOptions = useMemo(() => [
  { value: "all", label: text.filters.all },
  { value: "active", label: text.filters.active },
], [text]);
```

### Effects that load data

Don't put `t` in the dependencies of an effect that fetches data. Switching the
language would fetch again and reset the form. Read the text through a ref:

```ts
const textRef = useRef(text);
textRef.current = text;

useEffect(() => {
  load().catch(() => notify.error(textRef.current.loadFailed));
}, [id]);
```

### Shared components (`components/ui`)

Their built-in texts (Cancel, Close, No options, the calendar) come from
`t.common`. A page that passes its own text keeps it:

```tsx
<ConfirmationPopup confirmText={text.deleteConfirm} />  // page's own text
<ConfirmationPopup />                                    // "Batal" / "Cancel" from t.common
```

### Sidebar and Settings menu names

These use `nav(name)` from `useT()`. Each menu name needs an entry in
`id.ts` → `navLabels`; a test checks that.

---

## 6. English is always real English

Some pages were written in Indonesian before the switch existed (for example,
Tipe Pelanggan and Wilayah). Since 2026-12-10 the team decided that `en.ts`
always holds real English, even where production showed Indonesian before.
Never copy Indonesian text into `en.ts`.

Menu names in `lib/config/settingsNav.ts` that are Indonesian (for example,
"Tahapan Penjualan") get an English entry in `en.ts` → `navLabels`.

---

## 7. Public site

Pages under `app/(marketing)` (home, pricing, login, register) use
`lib/utils/strings.ts`, not `useT()`. The HTML Google reads must stay
Indonesian (`lang="id"`). Don't move these pages to `useT()` without asking.

Add every text to both the `en` and `id` block (a test checks this), and call
`useLanguage()` in the component so it re-renders when the language changes.

The dictionaries are big (about 95 KB compressed per language), so a public
page must not load them. Code that the root layout or a public page imports
(`LanguageContext`, `lib/utils/language.ts`, `lib/api`, the toasts, the 404 and
error pages) follows two rules; a test in `lib/utils/language.test.ts` checks
the known files:

- Import only **types** from `@/lib/constants/i18n`, and the settings
  (`Language`, the storage key) from `@/lib/constants/i18n/settings`.
- Take texts from `SHARED_TEXT` in `lib/constants/i18n/shared.ts`, with
  `useLanguage().appLanguage`, not from `useT()`.

---

## 8. The language switch flag

`HIDDEN_FEATURES.languageSwitch` in `lib/config/featureFlags.ts`:

- `true`: the ID/EN button is hidden and the app is English. Use this for
  staging and production until every module is translated.
- `false`: the button is shown. Use this on `dev` to review the work.

---

## 9. Checklist before a merge request

- [ ] No text a user can see is left as a string literal in JSX, a toast, a
      `placeholder`, `title`, `aria-label` or `label`.
- [ ] Every key is in both `en.ts` and `id.ts`, and `npx tsc --noEmit` passes.
- [ ] Values use `{placeholder}` + `formatText`, not string joining.
- [ ] Dates use `dateLocale` / `dateFnsLocale`.
- [ ] Stores and state keep ids or API messages, not texts from the dictionary.
- [ ] Tried in the browser in **both** ID and EN.
- [ ] CHANGELOG entry (see `CHANGELOG_GUIDE.md`).
