import { useEffect, useState } from "react";
import {
  ArrowRight,
  Trash2,
  RotateCcw,
  Check,
  FileSpreadsheet,
  House,
  Wallet,
  LoaderCircle,
  Pencil,
  Plus,
  Users,
  X,
} from "lucide-react";
import { api, ApiError } from "./api";
import type { Profile } from "./types";
import type { ProfileTemplate } from "./mortgage";

export function profileInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join("")
    .toLocaleUpperCase();
}

export default function ProfileManager({
  profiles,
  activeId,
  busy,
  setBusy,
  onSelect,
  onSaved,
  onDeleted,
  onRestored,
}: {
  onDeleted: (remaining: Profile[], removed: Profile) => void;
  onRestored: (profile: Profile) => void;
  profiles: Profile[];
  activeId: string;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  onSelect: (profile: Profile) => void;
  onSaved: (profile: Profile, created: boolean) => void;
}) {
  const [name, setName] = useState("");
  const [template, setTemplate] = useState<ProfileTemplate>("BUDGET");
  const [editing, setEditing] = useState<Profile | null>(null);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<Profile | null>(null);
  const [confirmation, setConfirmation] = useState("");
  const [deleted, setDeleted] = useState<Profile[]>([]);
  const [deletionSupported, setDeletionSupported] = useState<boolean | null>(
    null,
  );
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    api
      .deletedProfiles(controller.signal)
      .then((items) => {
        setDeleted(items);
        setDeletionSupported(true);
      })
      .catch((reason) => {
        if (!controller.signal.aborted) {
          setDeletionSupported(false);
          if (!(reason instanceof ApiError && reason.status === 404))
            setError(reason.message || "Could not load deleted profiles.");
        }
      });
    return () => controller.abort();
  }, []);
  async function removeProfile() {
    if (!deleting || confirmation !== deleting.name) return;
    setBusy(true);
    setError("");
    try {
      const remaining = await api.deleteProfile(deleting.id, deleting.name);
      setDeleted((previous) => [
        ...previous.filter((p) => p.id !== deleting.id),
        deleting,
      ]);
      setDeleting(null);
      setConfirmation("");
      setEditing(null);
      setName("");
      setNotice(
        `${deleting.name} deleted. Restore it below whenever you need it.`,
      );
      onDeleted(remaining, deleting);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Could not delete profile.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function restoreProfile(profile: Profile) {
    setBusy(true);
    setError("");
    try {
      const restored = await api.restoreProfile(profile.id);
      setDeleted((previous) => previous.filter((p) => p.id !== profile.id));
      setNotice(`${restored.name} restored with its saved data.`);
      onRestored(restored);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Could not restore profile.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const saved = editing
        ? await api.renameProfile(editing.id, name)
        : await api.createProfile(name, template);
      onSaved(saved, !editing);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the profile.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="profile-manager">
      <section className="sample-profile-card">
        <div>
          <strong>Explore with sample data</strong>
          <p>Try a fictional household with budgets, transactions, accounts, a mortgage, debts, goals, investments, and upcoming paychecks and bills.</p>
        </div>
        <button
          type="button"
          className="secondary-button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError("");
            try {
              const profile = await api.createDemoProfile();
              onSaved(profile, true);
            } catch (reason) {
              setError(reason instanceof Error ? reason.message : "Could not create the demo profile.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <Plus size={16} /> Create test profile
        </button>
      </section>
      <div className="profile-explainer">
        <span>
          <Users size={21} />
        </span>
        <div>
          <strong>A space for every budget</strong>
          <p>
            Create as many profiles as you need. Transactions, budgets, and
            charts stay separate.
          </p>
        </div>
      </div>
      <div className="profile-list" aria-label="Your profiles">
        {profiles.map((profile) => (
          <div
            key={profile.id}
            className={`profile-row ${profile.id === activeId ? "selected" : ""}`}
          >
            <button
              className="profile-choice"
              disabled={busy}
              onClick={() => onSelect(profile)}
              aria-label={`Switch to ${profile.name}`}
            >
              <span className="profile-avatar">
                {profileInitials(profile.name)}
              </span>
              <span className="profile-row-copy">
                <strong>{profile.name}</strong>
                <small>
                  {profile.id === activeId
                    ? "Current profile"
                    : profile.template === "MORTGAGE"
                      ? "Mortgage planner"
                      : "Open this profile"}
                </small>
              </span>
              {profile.id === activeId ? (
                <Check size={18} />
              ) : (
                <ArrowRight size={17} />
              )}
            </button>
            <button
              className="icon-button"
              disabled={busy}
              aria-label={`Rename ${profile.name}`}
              onClick={() => {
                setEditing(profile);
                setName(profile.name);
                setError("");
              }}
            >
              <Pencil size={16} />
            </button>
            <button
              type="button"
              className="icon-button profile-delete"
              aria-label={`Delete ${profile.name}`}
              title={
                profile.id === "default"
                  ? "The default profile is kept as your fallback workspace"
                  : "Delete profile"
              }
              disabled={busy || profile.id === "default" || !deletionSupported}
              onClick={() => {
                setDeleting(profile);
                setConfirmation("");
                setEditing(null);
                setName("");
                setError("");
                setNotice("");
              }}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
      {deletionSupported === false && (
        <p className="profile-excel-note">
          Restart the Java backend and reopen this dialog to enable profile
          deletion.
        </p>
      )}
      {notice && (
        <p role="status" className="profile-excel-note">
          {notice}
        </p>
      )}
      {deleting && (
        <form
          className="profile-delete-confirm"
          aria-label={`Confirm deletion of ${deleting.name}`}
          onSubmit={(event) => {
            event.preventDefault();
            void removeProfile();
          }}
        >
          <strong>Delete {deleting.name}?</strong>
          <p>
            This removes the profile from your workspace. Its transactions,
            budgets, mortgage plan, and Excel files are kept so you can restore
            it.
          </p>
          {deleting.id === activeId && (
            <p>You will switch to your default profile.</p>
          )}
          <label htmlFor="delete-profile-name">
            Type {deleting.name} to confirm
          </label>
          <input
            autoFocus
            id="delete-profile-name"
            value={confirmation}
            disabled={busy}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="off"
          />
          <div className="profile-delete-actions">
            <button
              type="button"
              className="secondary-button"
              disabled={busy}
              onClick={() => {
                setDeleting(null);
                setConfirmation("");
                setError("");
              }}
            >
              Cancel
            </button>
            <button
              className="primary-button profile-delete-confirm-button"
              disabled={busy || confirmation !== deleting.name}
            >
              <Trash2 size={16} />
              Delete profile
            </button>
          </div>
        </form>
      )}
      {deleted.length > 0 && (
        <details className="profile-deleted-list">
          <summary>Deleted profiles ({deleted.length})</summary>
          <p>
            Restore a profile with all its saved data. If its name is already in
            use, rename the active profile first.
          </p>
          {deleted.map((profile) => (
            <div className="profile-row" key={profile.id}>
              <span className="profile-row-copy">
                <strong>{profile.name}</strong>
              </span>
              <button
                type="button"
                className="secondary-button"
                disabled={busy}
                aria-label={`Restore ${profile.name}`}
                onClick={() => void restoreProfile(profile)}
              >
                <RotateCcw size={15} />
                Restore
              </button>
            </div>
          ))}
        </details>
      )}
      {!deleting && (
        <form className="profile-create" onSubmit={(event) => void save(event)}>
          <div className="profile-form-heading">
            <h3>{editing ? `Rename ${editing.name}` : "Add a new profile"}</h3>
            {editing && (
              <button
                type="button"
                className="icon-button"
                aria-label="Cancel rename"
                disabled={busy}
                onClick={() => {
                  setEditing(null);
                  setName("");
                  setError("");
                }}
              >
                <X size={16} />
              </button>
            )}
          </div>
          {!editing && (
            <fieldset className="template-picker">
              <legend>
                Choose a starting point <span>Optional</span>
              </legend>
              <label className={template === "BUDGET" ? "selected" : ""}>
                <input
                  type="radio"
                  name="profile-template"
                  value="BUDGET"
                  checked={template === "BUDGET"}
                  onChange={() => setTemplate("BUDGET")}
                  disabled={busy}
                />
                <Wallet size={23} />
                <strong>Blank budget</strong>
                <small>Income, expenses, and monthly budgets.</small>
              </label>
              <label className={template === "MORTGAGE" ? "selected" : ""}>
                <input
                  type="radio"
                  name="profile-template"
                  value="MORTGAGE"
                  checked={template === "MORTGAGE"}
                  onChange={() => setTemplate("MORTGAGE")}
                  disabled={busy}
                />
                <House size={23} />
                <strong>Home & mortgage</strong>
                <small>
                  Payoff planning, extra payments, and improvements.
                </small>
              </label>
            </fieldset>
          )}
          <label htmlFor="profile-name">Profile name</label>
          <div className="profile-input-row">
            <input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              required
              placeholder="e.g. Ronak, Family, or Travel"
              autoComplete="off"
              disabled={busy}
            />
            <button className="primary-button" disabled={busy || !name.trim()}>
              {busy ? (
                <LoaderCircle size={17} className="spin" />
              ) : editing ? (
                <Check size={17} />
              ) : (
                <Plus size={17} />
              )}
              {editing ? "Save name" : "Create profile"}
            </button>
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </form>
      )}
      {error && deleting && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="profile-excel-note">
        <FileSpreadsheet size={19} />
        <p>
          Each profile gets a yearly Excel workbook named after it, with 12
          monthly tabs. Mortgage profiles also get a dedicated payoff workbook.
          Hisabo updates them when you save. Make changes here in the app; Excel
          is a downloadable copy.
        </p>
      </div>
    </div>
  );
}
