import { describe, expect, it } from "vitest";
import { en } from "@/lib/constants/i18n/en";
import { id } from "@/lib/constants/i18n/id";
import {
  LEAD_STATUS_VALUES,
  companySizeOptions,
  industryOptions,
  labelOf,
  leadSourceOptions,
  leadStatusOptions,
  leadTagOptions,
} from "./leadOptions";

describe("lead options", () => {
  it("keep the stored value and translate only the label", () => {
    expect(leadStatusOptions(id.leads).map((o) => [o.value, o.label])).toEqual([
      ["New", "Baru"],
      ["Contacted", "Sudah Dihubungi"],
      ["Qualified", "Memenuhi Syarat"],
      ["Unqualified", "Tidak Memenuhi Syarat"],
    ]);
    expect(leadStatusOptions(en.leads).map((o) => o.label)).toEqual([...LEAD_STATUS_VALUES]);
  });

  it("keep the chip colours", () => {
    expect(leadTagOptions(id.leads)[0]).toEqual({
      value: "Urgent",
      label: "Mendesak",
      bgColor: "bg-[#FFF0E8]",
      textColor: "text-orange-700",
    });
  });

  it("offer every industry the API accepts, in both languages", () => {
    expect(industryOptions(id.leads).slice(1).map((o) => [o.value, o.label])).toEqual([
      ["Healthcare", "Kesehatan"],
      ["Finance", "Keuangan"],
      ["Logistics", "Logistik"],
      ["Manufacturing", "Manufaktur"],
      ["SaaS", "SaaS"],
      ["Customer Support", "Layanan Pelanggan"],
      ["Technology", "Teknologi"],
      ["Other", "Lainnya"],
    ]);
    for (const option of industryOptions(en.leads).slice(1)) expect(option.label).toBe(option.value);
  });

  it("lead the selects with the empty choice", () => {
    expect(leadSourceOptions(id.leads)[0]).toEqual({ value: "", label: "Pilih Sumber" });
    expect(companySizeOptions(id.leads)[1]).toEqual({ value: "1-50 Employees", label: "1 - 50 Karyawan" });
  });
});

describe("labelOf", () => {
  it("shows an unknown stored value as it is", () => {
    expect(labelOf(id.leads.statuses, "Qualified")).toBe("Memenuhi Syarat");
    expect(labelOf(id.leads.statuses, "Proposal")).toBe("Proposal");
    expect(labelOf(id.leads.statuses, null)).toBe("");
  });
});
