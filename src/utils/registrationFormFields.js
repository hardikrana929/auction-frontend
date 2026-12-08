/**
 * Player registration form: the fields an organiser can configure.
 * Keep in sync with auction-backend/utils/registrationForm.js.
 */

// Always asked and always required (the whole system relies on them).
export const CORE_FIELDS = [
  { key: "fullName", label: "First name" },
  { key: "lastName", label: "Last name" },
  { key: "contactNo", label: "Mobile number" },
  { key: "villageTown", label: "Village / Town" },
  { key: "role", label: "Playing role" },
];

// The organiser decides: Required, Optional or Hide.
export const CONFIGURABLE_FIELDS = [
  { key: "photo", label: "Photo" },
  { key: "whatsappNo", label: "WhatsApp number" },
  { key: "age", label: "Age" },
  { key: "gender", label: "Gender" },
  { key: "battingHand", label: "Batting hand" },
  { key: "bowlingStyle", label: "Bowling style" },
  { key: "experience", label: "Experience (years)" },
  { key: "specialization", label: "Specialization" },
  { key: "bio", label: "About you" },
];

export const MODE_OPTIONS = [
  ["required", "Required"],
  ["optional", "Optional"],
  ["hidden", "Hide"],
];

export const CUSTOM_TYPES = [
  ["text", "Short text"],
  ["number", "Number"],
  ["textarea", "Long text"],
  ["select", "Drop-down"],
];

export const MAX_CUSTOM_FIELDS = 10;

export const defaultFormConfig = () => ({
  fields: Object.fromEntries([
    ...CORE_FIELDS.map((f) => [f.key, "required"]),
    ...CONFIGURABLE_FIELDS.map((f) => [f.key, "optional"]),
  ]),
  customFields: [],
});

let uid = 0;
const nextUid = () => `n${(uid += 1)}`;

/** Server form -> what the builder edits. */
export const toDraft = (form) => {
  const base = defaultFormConfig();
  return {
    fields: { ...base.fields, ...(form?.fields || {}) },
    custom: (form?.customFields || []).map((c) => ({
      uid: nextUid(),
      label: c.label,
      type: c.type,
      required: Boolean(c.required),
      optionsText: (c.options || []).join(", "),
    })),
  };
};

export const newCustomField = () => ({
  uid: nextUid(),
  label: "",
  type: "text",
  required: false,
  optionsText: "",
});

/** Builder draft -> body sent to the server. */
export const toPayload = (draft) => ({
  fields: draft.fields,
  customFields: draft.custom.map((c) => ({
    label: c.label.trim(),
    type: c.type,
    required: c.required,
    options: c.type === "select" ? c.optionsText : undefined,
  })),
});

/** Quick client-side checks so the organiser gets a message before the request. */
export const validateDraft = (draft) => {
  const seen = new Set([...CORE_FIELDS, ...CONFIGURABLE_FIELDS].map((f) => f.label.toLowerCase()));
  for (let i = 0; i < draft.custom.length; i += 1) {
    const c = draft.custom[i];
    const label = c.label.trim();
    if (!label) return `Custom field ${i + 1} needs a name.`;
    if (seen.has(label.toLowerCase())) return `“${label}” is already a field on the form.`;
    seen.add(label.toLowerCase());
    if (c.type === "select") {
      const options = c.optionsText.split(",").map((o) => o.trim()).filter(Boolean);
      if (new Set(options.map((o) => o.toLowerCase())).size < 2)
        return `“${label}” needs at least 2 options separated by commas.`;
    }
  }
  return "";
};
