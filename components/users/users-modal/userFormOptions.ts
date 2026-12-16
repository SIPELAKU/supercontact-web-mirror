// Shared by Add User and Edit User. The department names are a fixed list in
// the API (DepartmentName); each department + branch pair is its own record.

const DEPARTMENTS = ["Marketing", "Sales", "Human Resources", "Customer Support"];

/** The department names after an empty first entry, which shows `placeholder`. */
export function departmentOptions(placeholder: string) {
  return [
    { value: "", label: placeholder },
    ...DEPARTMENTS.map((department) => ({ value: department, label: department })),
  ];
}

export const DEPARTMENT_POSITIONS: Record<string, string[]> = {
  Marketing: ["Brand Manager", "Content writer", "Performance Marketing", "Marketing Coordinator", "SEO specialist"],
  Sales: ["Sales Manager", "Business Development", "Sales Executive", "Account Manager"],
  "Customer Support": ["CS Manager", "CS Representative"],
  "Human Resources": ["HR Manager", "HR Generalist"],
};

export const LEVEL_OPTIONS = [
  { value: "Admin", label: "Admin" },
  { value: "Manager", label: "Manager" },
  { value: "Staff", label: "Staff" },
];

export function positionOptionsFor(department: string) {
  return (DEPARTMENT_POSITIONS[department] ?? []).map((position) => ({ value: position, label: position }));
}
