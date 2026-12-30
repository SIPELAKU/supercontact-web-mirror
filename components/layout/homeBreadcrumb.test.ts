import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { en } from "@/lib/constants/i18n/en";
import { id } from "@/lib/constants/i18n/id";
import { navLabel } from "@/lib/utils/language";

// Pages whose breadcrumb starts at the Home page call it by the sidebar's name,
// "Beranda" (Home), not "Dasbor": that is the Home page's title, and the
// Analytics menu has a "Dasbor" too.
const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const firstCrumb = (page: string) => page.match(/breadcrumbs=\{\[\{ ?label: ?([^,}]+)/)?.[1].trim();

const PAGES: Record<string, string> = {
    Contacts: "components/contact/ContactClient.tsx",
    Notes: "app/(app)/notes/page.tsx",
    Inbox: "components/inbox/InboxClient.tsx",
    Notifications: "app/(app)/notifications/page.tsx",
    Profile: "components/profile/ProfileClient.tsx",
    "Profile settings": "components/profile-user-setting/ProfileUserSettingClient.tsx",
    Home: "components/dashboard/DashboardClient.tsx",
};

// What each first crumb says, per language.
function crumbText(expr: string, dict: typeof id) {
    const known: Record<string, string> = {
        'nav("Home")': navLabel(dict, "Home"),
        "t.dashboard.breadcrumbHome": dict.dashboard.breadcrumbHome,
        "text.breadcrumbHome": dict.contacts.breadcrumbHome,
        "text.home": dict.profile.home,
    };
    return known[expr];
}

describe("the Home crumb", () => {
    it.each(Object.entries(PAGES))("%s calls it Beranda / Home", (_, path) => {
        const expr = firstCrumb(read(path));
        expect(expr).toBeDefined();
        expect(crumbText(expr!, id)).toBe("Beranda");
        expect(crumbText(expr!, en as typeof id)).toBe("Home");
    });

    it("no page names a menu the dictionary does not have: nav(\"Dashboard\") showed English in Indonesian", () => {
        expect(Object.prototype.hasOwnProperty.call(id.navLabels, "Dashboard")).toBe(false);
        for (const path of Object.values(PAGES)) expect(read(path)).not.toContain('nav("Dashboard")');
    });
});
