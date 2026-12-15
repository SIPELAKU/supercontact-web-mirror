import { fetchWithTimeout } from "./api-client";
import {
  CompanyProfileData,
  CompanyProfileKeyPerson,
  CompanyProfileOrganizationStructure,
  CompanyProfileStatsItem,
  CompanyDocument,
  CompanySignal,
  CompanySignalPayload,
  CompanyGeneral,
  CompanyGeneralUpdatePayload,
} from "@/lib/types/company-profile";

function asObject(value: unknown): Record<string, any> {
  return value && typeof value === "object" ? (value as Record<string, any>) : {};
}

function firstString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function firstNumber(...values: unknown[]): number | undefined {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim() && !Number.isNaN(Number(value))) {
      return Number(value);
    }
  }
  return undefined;
}

function stringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => typeof item === "string")
    .map((item) => (item as string).trim())
    .filter(Boolean);
}

// Metrics arrive as a key and a number; the page names them.
const METRIC_TITLES: Record<string, { title: string; titleKey: CompanyProfileStatsItem["titleKey"] }> = {
  total_employees: { title: "Total Employees", titleKey: "total_employees" },
  active_employees: { title: "Active Employees", titleKey: "active_employees" },
  departments_count: { title: "Departments Count", titleKey: "departments_count" },
};

function mapStats(rawStats: unknown): CompanyProfileStatsItem[] {
  if (!Array.isArray(rawStats)) return [];
  return rawStats
    .map((item) => asObject(item))
    .map((item) => {
      const growthValue = firstNumber(item.growth?.value, item.growth_value, item.growth);
      const apiTitle = firstString(item.title, item.label);
      const metric = apiTitle ? undefined : METRIC_TITLES[firstString(item.key)];
      return {
        title: apiTitle || metric?.title || "",
        titleKey: metric?.titleKey,
        value: item.value ?? "-",
        subtitle: firstString(item.subtitle, item.description, item.note),
        growth: growthValue !== undefined ? { value: growthValue } : undefined,
      };
    })
    .filter((item) => item.title);
}

function mapCompanyProfilePayload(payload: unknown): CompanyProfileData {
  const raw = asObject(payload);
  const overview = asObject(raw.overview);
  const company = asObject(raw.company);
  const aiSummary = asObject(raw.ai_summary ?? raw.aiSummary);
  const metrics = asObject(raw.metrics ?? raw.summary);

  const fallbackStats: CompanyProfileStatsItem[] = [
    {
      title: "Total Employees",
      titleKey: "total_employees",
      value:
        firstString(
          company.employee_range,
          company.total_employees_range,
          company.total_employees
        ) || "-",
      subtitle: "Current estimate",
      subtitleKey: "currentEstimate",
    },
    {
      title: "Headquarters",
      titleKey: "headquarters",
      value: firstString(company.headquarters, company.location) || "-",
      subtitle: "Main office",
      subtitleKey: "mainOffice",
    },
  ];

  const mappedStats = mapStats(
    Array.isArray(raw.stats) ? raw.stats : Array.isArray(raw.metrics) ? raw.metrics : []
  );

  const totalEmployeesFromMetrics = Array.isArray(raw.metrics)
    ? raw.metrics.find((m: any) => asObject(m).key === "total_employees")?.value
    : undefined;

  return {
    name: firstString(overview.name, company.name, raw.name, raw.company_name),
    description: firstString(overview.about, company.description, raw.description),
    tags: stringArray(company.tags).length ? stringArray(company.tags) : stringArray(raw.tags),
    founded:
      firstString(
        overview.founded_year,
        company.founded,
        company.founded_year,
        raw.founded,
        raw.founded_year
      ) || "-",
    headquarters:
      firstString(overview.headquarters, company.headquarters, company.location, raw.headquarters) ||
      "-",
    employees:
      firstString(
        company.employee_range,
        company.total_employees_range,
        company.total_employees,
        totalEmployeesFromMetrics,
        raw.employees
      ) || "-",
    status: firstString(overview.status, company.status, raw.status) || "-",
    aiSummary: {
      description:
        firstString(aiSummary.description, raw.ai_summary_text, metrics.ai_summary) ||
        "AI summary is not available.",
      tags: stringArray(aiSummary.tags),
    },
    stats: mappedStats.length ? mappedStats : fallbackStats,
  };
}

function mapKeyPerson(person: Record<string, any>, index = 0): CompanyProfileKeyPerson {
  return {
    id: String(person.manage_user_id ?? person.id ?? person.user_id ?? index + 1),
    name: firstString(person.full_name, person.fullname, person.name) || "Unknown",
    title: firstString(
      person.manage_user_position,
      person.position,
      person.manage_user_level,
      person.title,
      person.role
    ),
    avatarUrl: firstString(person.avatar_url, person.avatar),
    email: firstString(person.email),
    phone: firstString(person.phone),
    location: firstString(person.department_branch, person.location, person.city),
    description: firstString(person.bio, person.about, person.description),
    level: firstString(person.manage_user_level),
    department: firstString(person.department_name),
    branch: firstString(person.department_branch),
    employeeCode: firstString(person.employee_code),
    departmentId: firstString(person.department_id),
    presence: firstString(person.presence),
    country: firstString(person.country),
    language: firstString(person.language),
    timezone: firstString(person.timezone),
    joinedAt: firstString(person.joined_at),
  };
}

function mapKeyPeoplePayload(payload: unknown): CompanyProfileKeyPerson[] {
  const raw = asObject(payload);
  const list =
    (Array.isArray(raw.key_people) && raw.key_people) ||
    (Array.isArray(raw.items) && raw.items) ||
    (Array.isArray(raw.data) && raw.data) ||
    [];

  return list.map((item: unknown, index: number) => mapKeyPerson(asObject(item), index));
}

function mapOrganizationPayload(payload: unknown): CompanyProfileOrganizationStructure {
  const raw = asObject(payload);
  const departments =
    (Array.isArray(raw.departments) && raw.departments) ||
    (Array.isArray(raw.organization_structure) && raw.organization_structure) ||
    (Array.isArray(raw.items) && raw.items) ||
    [];

  const countFromPayload = firstNumber(
    raw.departments_count,
    raw.total_departments,
    raw.total,
    departments.length
  );

  return {
    departmentsCount: countFromPayload ?? 0,
  };
}

async function authorizedGet(url: string, token: string): Promise<any> {
  const res = await fetchWithTimeout(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });

  const json = await res.json();

  if (res.status === 401) {
    throw new Error("UNAUTHORIZED");
  }

  if (!res.ok || json?.success === false) {
    const message = json?.error?.message || json?.message || "Failed to fetch company profile data";
    throw new Error(message);
  }

  return json?.data ?? json;
}

export async function fetchCompanyProfile(token: string): Promise<CompanyProfileData> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  const payload = await authorizedGet(`${baseUrl}/internal/company-profile`, token);
  return mapCompanyProfilePayload(payload);
}

/** GET /internal/company-profile/key-people: one page, the search done by the
 *  API (name, email or branch), and how many people match in total. */
export async function fetchKeyPeoplePage(
  token: string,
  { page = 1, limit = 12, q = "" }: { page?: number; limit?: number; q?: string } = {}
): Promise<{ people: CompanyProfileKeyPerson[]; total: number }> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (q.trim()) params.set("q", q.trim());
  const payload = await authorizedGet(`${baseUrl}/internal/company-profile/key-people?${params}`, token);
  const people = mapKeyPeoplePayload(payload);
  return { people, total: firstNumber(asObject(payload).total) ?? people.length };
}

export async function fetchCompanyProfileKeyPeople(
  token: string,
  page: number = 1,
  limit: number = 12
): Promise<CompanyProfileKeyPerson[]> {
  return (await fetchKeyPeoplePage(token, { page, limit })).people;
}

/** GET /internal/company-profile/key-people/{manage_user_id}. */
export async function fetchKeyPersonDetail(token: string, id: string): Promise<CompanyProfileKeyPerson> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  const payload = await authorizedGet(
    `${baseUrl}/internal/company-profile/key-people/${encodeURIComponent(id)}`,
    token
  );
  return mapKeyPerson(asObject(payload));
}

export async function fetchCompanyProfileOrganizationStructure(
  token: string
): Promise<CompanyProfileOrganizationStructure> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  const payload = await authorizedGet(
    `${baseUrl}/internal/company-profile/organization-structure`,
    token
  );
  return mapOrganizationPayload(payload);
}

export async function uploadCompanyDocument(token: string, file: File): Promise<void> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;

  // Create FormData and append the file
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetchWithTimeout(`${baseUrl}/internal/company-profile/documents/import`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      // Don't set Content-Type - browser will set it with boundary for FormData
    },
    body: formData,
  });

  const json = await res.json();

  if (res.status === 401) {
    throw new Error('UNAUTHORIZED');
  }

  if (!res.ok || json?.success === false) {
    const message = json?.error?.message || json?.message || 'Failed to upload document';
    throw new Error(message);
  }
}

export async function fetchCompanyDocuments(token: string): Promise<CompanyDocument[]> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  const payload = await authorizedGet(`${baseUrl}/internal/company-profile/documents`, token);

  // Handle the actual response structure: { items: [...] }
  const documents = Array.isArray(payload?.items)
    ? payload.items
    : Array.isArray(payload)
      ? payload
      : [];

  return documents.map((doc: any) => ({
    id: String(doc.id || ''),
    title: String(doc.title || doc.name || doc.file_name || 'Untitled Document'),
    filename: String(doc.file_name || doc.filename || ''),
    uploadedAt: doc.created_at || doc.uploaded_at || new Date().toISOString(),
    fileUrl: doc.file_url,
  }));
}

export async function deleteCompanyDocument(token: string, documentId: string): Promise<void> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;

  const res = await fetchWithTimeout(`${baseUrl}/internal/company-profile/documents/${documentId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  const json = await res.json();

  if (res.status === 401) {
    throw new Error('UNAUTHORIZED');
  }


  if (!res.ok || json?.success === false) {
    const message = json?.error?.message || json?.message || 'Failed to delete document';
    throw new Error(message);
  }
}

export async function fetchRecentSignals(token: string): Promise<CompanySignal[]> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  const payload = await authorizedGet(`${baseUrl}/internal/company-profile/recent-signals`, token);

  const signals = Array.isArray(payload?.items)
    ? payload.items
    : Array.isArray(payload)
      ? payload
      : [];

  return signals.map((signal: any) => ({
    id: String(signal.id),
    signal_title: String(signal.signal_title || signal.title || ''),
    description: String(signal.description || ''),
    time_posted: String(signal.time_posted || signal.created_at || ''),
    created_at: String(signal.created_at || ''),
    // Default dot color logic (green for now as per requirement)
    dotColor: "green"
  }));
}

/**
 * The caller's own company row (GET /companies). Any logged-in user may read
 * it since API v1.152.0 - the quotation PDF prints the seller from it. The
 * quotation defaults a seller is held to still come from
 * `fetchQuotationDefaults`.
 */
export async function fetchMyCompany(token: string): Promise<CompanyGeneral> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  const payload = await authorizedGet(`${baseUrl}/companies`, token);
  return payload as CompanyGeneral;
}

/**
 * PATCH /internal/company-profile/general. `name` is required by the API;
 * omitted optional fields are left unchanged server-side.
 */
export async function updateCompanyGeneral(
  token: string,
  payload: CompanyGeneralUpdatePayload
): Promise<CompanyGeneral> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;

  const res = await fetchWithTimeout(`${baseUrl}/internal/company-profile/general`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  return readCompanyResponse(res, 'Failed to update company defaults');
}

/**
 * POST /internal/company-profile/logo (multipart, field `file`). Admin only.
 * JPG, PNG, GIF or WebP up to 10 MB; the BE re-encodes it to WebP and deletes
 * the old logo once the new one is stored. Returns the updated company.
 */
export async function uploadCompanyLogo(token: string, file: File): Promise<CompanyGeneral> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;

  const formData = new FormData();
  formData.append('file', file);

  const res = await fetchWithTimeout(`${baseUrl}/internal/company-profile/logo`, {
    method: 'POST',
    // No Content-Type: the browser sets it, with the multipart boundary.
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    body: formData,
    // Up to 10 MB, re-encoded before the BE answers.
    timeout: 120_000,
  });

  return readCompanyResponse(res, 'Failed to upload the logo');
}

/** DELETE /internal/company-profile/logo. Admin only; safe to repeat. Returns the updated company. */
export async function deleteCompanyLogo(token: string): Promise<CompanyGeneral> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;

  const res = await fetchWithTimeout(`${baseUrl}/internal/company-profile/logo`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
  });

  return readCompanyResponse(res, 'Failed to remove the logo');
}

/**
 * The `ResponseModel[CompanyResponse]` every company write returns. An error
 * carries the API's message, code and details; a body that isn't JSON (a
 * gateway error page) gets `fallbackMessage` instead of a parse error.
 */
async function readCompanyResponse(res: Response, fallbackMessage: string): Promise<CompanyGeneral> {
  const json = await res.json().catch(() => null);

  if (res.status === 401) {
    throw new Error('UNAUTHORIZED');
  }

  if (!res.ok || !json || json.success === false) {
    const message = json?.error?.message || json?.message || fallbackMessage;
    const err = new Error(message) as Error & { code?: string; details?: unknown };
    err.code = json?.error?.code;
    err.details = json?.error?.details;
    throw err;
  }

  return (json.data ?? json) as CompanyGeneral;
}

export async function addRecentSignal(token: string, data: CompanySignalPayload): Promise<void> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;

  const res = await fetchWithTimeout(`${baseUrl}/internal/company-profile/recent-signals`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  const json = await res.json();

  if (res.status === 401) {
    throw new Error('UNAUTHORIZED');
  }

  if (!res.ok || json?.success === false) {
    const message = json?.error?.message || json?.message || 'Failed to add signal';
    throw new Error(message);
  }
}
