import { useEffect, useState } from "react";
import {
  merchantSelection,
  merchantKey,
  setMerchantMatch,
} from "./merchants";
import { api } from "./api";
import type { Merchant, MerchantSettings } from "./merchants";
import type { Transaction } from "./types";

export default function MerchantEditor({
  transaction,
  settings,
  catalog,
  onSave,
  onClose,
}: {
  transaction: Transaction;
  settings: MerchantSettings;
  catalog: Merchant[];
  onSave: (settings: MerchantSettings) => Promise<void>;
  onClose: () => void;
}) {
  const [selection, setSelection] = useState(() =>
    merchantSelection(transaction, settings),
  );
  const [remember, setRemember] = useState(false);
  const [name, setName] = useState("");
  const [logo, setLogo] = useState<string>();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Merchant[] | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    if (!query.trim()) return;
    const timer = setTimeout(() => {
      void api.merchants(query.trim(), controller.signal).then(rows => {
        if (!controller.signal.aborted) setResults(rows);
      }).catch(() => { /* Use the loaded catalog if search is unavailable. */ });
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query]);
  const key = merchantKey(query);
  const choices = (results ?? catalog.filter(item => merchantKey(item.name).includes(key)
    || item.aliases?.some(alias => merchantKey(alias).includes(key)))).slice(0, 50);
  const selected = catalog.find(item => item.id === selection);
  if (selected && !choices.some(item => item.id === selected.id)) choices.unshift(selected);


  async function readLogo(file?: File) {
    setLogo(undefined);
    setError("");
    if (!file) return;
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      setError("Choose a PNG, JPEG, or WebP image under 5 MB.");
      return;
    }
    setUploading(true);
    try {
      const bitmap = await createImageBitmap(file);
      try {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 96;
        const context = canvas.getContext("2d");
        if (!context) throw new Error();
        const scale = 96 / Math.max(bitmap.width, bitmap.height);
        const width = bitmap.width * scale,
          height = bitmap.height * scale;
        context.drawImage(
          bitmap,
          (96 - width) / 2,
          (96 - height) / 2,
          width,
          height,
        );
        setLogo(canvas.toDataURL("image/webp", 0.85));
      } finally {
        bitmap.close();
      }
    } catch {
      setError("That image could not be opened. Try another file.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form
      className="merchant-editor"
      onSubmit={async (event) => {
        event.preventDefault();
        if (uploading || saving) return;
        setError("");
        let next = settings,
          id = selection;
        if (selection === "custom") {
          if (!name.trim()) {
            setError("Enter a merchant name.");
            return;
          }
          id = crypto.randomUUID();
          next = {
            ...settings,
            custom: [...settings.custom, { id, name: name.trim(), logo }],
          };
        }
        try {
          setSaving(true);
          await onSave(setMerchantMatch(next, transaction, id, remember));
        } catch (error) {
          setError(error instanceof Error ? error.message : "Could not save merchant settings.");
        } finally { setSaving(false); }
      }}
    >
      <p className="merchant-original">
        Original description: <strong>{transaction.description}</strong>
      </p>
      <label className="field">Search companies
        <input type="search" value={query} maxLength={160} onChange={event => { setResults(null); setQuery(event.target.value); }} placeholder="Search names or aliases" />
      </label>
      <label className="field">
        Merchant
        <select
          value={selection}
          onChange={(event) => {
            setSelection(event.target.value);
            setError("");
          }}
        >
          <option value="automatic">Automatic match</option>
          <option value="none">No merchant</option>
          <optgroup label="Known merchants">
            {choices.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </optgroup>
          {settings.custom.length > 0 && (
            <optgroup label="Your merchants">
              {settings.custom.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </optgroup>
          )}
          <option value="custom">Add a custom merchant…</option>
        </select>
      </label>
      {selected?.logo && <img className="merchant-upload-preview" src={selected.logo} alt={selected.name + " logo"} />}
      {query.trim() && choices.length === 0 && <p className="merchant-original">No companies found. You can add a custom merchant.</p>}
      {selection === "custom" && (
        <>
          <label className="field">
            Merchant name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              required
            />
          </label>
          <label className="field">
            Logo (optional)
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={uploading}
              onChange={(event) => void readLogo(event.target.files?.[0])}
            />
          </label>
          {logo && (
            <img
              className="merchant-upload-preview"
              src={logo}
              alt="Uploaded logo preview"
            />
          )}
        </>
      )}
      <label className="merchant-remember">
        <input
          type="checkbox"
          checked={remember}
          onChange={(event) => setRemember(event.target.checked)}
        />
        Remember for transactions with this description
      </label>
      <p className="merchant-original">
        Merchant settings are saved with this profile.
      </p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="dialog-actions">
        <button type="button" className="secondary-button" onClick={onClose} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="primary-button" disabled={uploading || saving}>
          {saving ? "Saving…" : uploading ? "Preparing logo…" : "Save merchant"}
        </button>
      </div>
    </form>
  );
}
