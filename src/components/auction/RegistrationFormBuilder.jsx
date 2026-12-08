import { FiLock, FiPlus, FiTrash2 } from "react-icons/fi";
import {
  CONFIGURABLE_FIELDS,
  CORE_FIELDS,
  CUSTOM_TYPES,
  MAX_CUSTOM_FIELDS,
  MODE_OPTIONS,
  newCustomField,
} from "../../utils/registrationFormFields";

/** Small segmented control: one choice out of a few, keyboard and screen-reader friendly. */
function Segmented({ value, options, onChange, name }) {
  return (
    <div role="radiogroup" aria-label={name} className="inline-flex shrink-0 rounded-xl bg-slate-100 p-0.5 dark:bg-white/[0.08]">
      {options.map(([key, label]) => {
        const active = value === key;
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(key)}
            className={`rounded-[10px] px-3 py-1.5 text-xs font-bold transition ${
              active
                ? key === "hidden"
                  ? "bg-slate-500 text-white shadow"
                  : key === "required"
                    ? "bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow"
                    : "bg-white text-slate-900 shadow dark:bg-slate-700 dark:text-white"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * "Choose which fields you need" - one row per field with Required / Optional /
 * Hide, locked rows for the five fields every player must give, and a plus
 * button to add your own question.
 */
export default function RegistrationFormBuilder({ draft, onChange, disabled }) {
  const setMode = (key, mode) => onChange({ ...draft, fields: { ...draft.fields, [key]: mode } });
  const setCustom = (uid, patch) =>
    onChange({ ...draft, custom: draft.custom.map((c) => (c.uid === uid ? { ...c, ...patch } : c)) });
  const addCustom = () => onChange({ ...draft, custom: [...draft.custom, newCustomField()] });
  const removeCustom = (uid) => onChange({ ...draft, custom: draft.custom.filter((c) => c.uid !== uid) });

  return (
    <fieldset disabled={disabled} className="space-y-5">
      <div>
        <h3 className="text-sm font-black text-slate-900 dark:text-white">Form fields</h3>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Choose which fields players must fill. <strong>Required</strong> fields must be answered,{" "}
          <strong>Optional</strong> fields can be left empty and <strong>Hide</strong> removes the field from the form.
        </p>
      </div>

      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white/60 dark:divide-white/5 dark:border-white/10 dark:bg-white/[0.04]">
        {CORE_FIELDS.map((f) => (
          <li key={f.key} className="flex items-center justify-between gap-3 px-4 py-2.5">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{f.label}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500 dark:bg-white/[0.08] dark:text-slate-400">
              <FiLock /> Always required
            </span>
          </li>
        ))}
        {CONFIGURABLE_FIELDS.map((f) => (
          <li key={f.key} className="flex items-center justify-between gap-3 px-4 py-2.5">
            <span
              className={`text-sm font-semibold ${
                draft.fields[f.key] === "hidden" ? "text-slate-400 line-through dark:text-slate-500" : "text-slate-800 dark:text-slate-100"
              }`}
            >
              {f.label}
            </span>
            <Segmented name={f.label} value={draft.fields[f.key]} options={MODE_OPTIONS} onChange={(m) => setMode(f.key, m)} />
          </li>
        ))}
      </ul>

      <div>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">Add custom field</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ask your own question, for example “Shirt size”. Up to {MAX_CUSTOM_FIELDS} fields.
            </p>
          </div>
          <button
            type="button"
            onClick={addCustom}
            disabled={draft.custom.length >= MAX_CUSTOM_FIELDS}
            className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 text-lg text-white shadow-lg shadow-indigo-500/30 transition hover:brightness-110 disabled:opacity-40"
            aria-label="Add custom field"
            title="Add custom field"
          >
            <FiPlus />
          </button>
        </div>

        {draft.custom.length > 0 && (
          <ul className="mt-3 space-y-3">
            {draft.custom.map((c, index) => (
              <li key={c.uid} className="space-y-3 rounded-2xl border border-slate-200 bg-white/60 p-4 dark:border-white/10 dark:bg-white/[0.04]">
                <div className="flex gap-2">
                  <input
                    className="input min-w-0 flex-1"
                    placeholder="Field name, e.g. Shirt size"
                    aria-label={`Custom field ${index + 1} name`}
                    maxLength={60}
                    value={c.label}
                    onChange={(e) => setCustom(c.uid, { label: e.target.value })}
                  />
                  <select
                    className="input w-36 shrink-0"
                    aria-label={`Custom field ${index + 1} type`}
                    value={c.type}
                    onChange={(e) => setCustom(c.uid, { type: e.target.value })}
                  >
                    {CUSTOM_TYPES.map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                {c.type === "select" && (
                  <input
                    className="input"
                    placeholder="Options separated by commas: S, M, L, XL"
                    aria-label={`Custom field ${index + 1} options`}
                    value={c.optionsText}
                    onChange={(e) => setCustom(c.uid, { optionsText: e.target.value })}
                  />
                )}
                <div className="flex items-center justify-between gap-3">
                  <Segmented
                    name={`${c.label || "Custom field"} required`}
                    value={c.required ? "required" : "optional"}
                    options={MODE_OPTIONS.slice(0, 2)}
                    onChange={(m) => setCustom(c.uid, { required: m === "required" })}
                  />
                  <button
                    type="button"
                    onClick={() => removeCustom(c.uid)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                  >
                    <FiTrash2 /> Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </fieldset>
  );
}
