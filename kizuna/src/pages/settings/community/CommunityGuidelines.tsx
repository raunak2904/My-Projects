
import { useState } from "react";

export type CommunityGuideline = {
  id: string;
  title: string;
  description: string;
  createdAt: string;
};

type CommunityGuidelinesProps = {
  guidelines: CommunityGuideline[];
  onUpdate: (guidelines: CommunityGuideline[]) => void;
};

function CommunityGuidelines({
  guidelines,
  onUpdate,
}: CommunityGuidelinesProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setEditingId(null);
    setError("");
  };

  const handleSubmit = () => {
    const cleanTitle = title.trim();
    const cleanDescription = description.trim();

    if (!cleanTitle) {
      setError("Please enter a guideline title.");
      return;
    }

    if (cleanTitle.length > 60) {
      setError("Title cannot exceed 60 characters.");
      return;
    }

    if (!cleanDescription) {
      setError("Please enter a guideline description.");
      return;
    }

    if (cleanDescription.length > 300) {
      setError("Description cannot exceed 300 characters.");
      return;
    }

    if (editingId) {
      onUpdate(
        guidelines.map((guideline) =>
          guideline.id === editingId
            ? {
                ...guideline,
                title: cleanTitle,
                description: cleanDescription,
              }
            : guideline
        )
      );

      setSuccess("Guideline updated successfully.");
    } else {
      const newGuideline: CommunityGuideline = {
        id: crypto.randomUUID(),
        title: cleanTitle,
        description: cleanDescription,
        createdAt: new Date().toISOString(),
      };

      onUpdate([...guidelines, newGuideline]);
      setSuccess("Guideline added successfully.");
    }

    resetForm();
  };

  const handleEdit = (guideline: CommunityGuideline) => {
    setTitle(guideline.title);
    setDescription(guideline.description);
    setEditingId(guideline.id);
    setError("");
    setSuccess("");
  };

  const handleDelete = () => {
    if (!deletingId) return;

    onUpdate(
      guidelines.filter(
        (guideline) => guideline.id !== deletingId
      )
    );

    if (editingId === deletingId) {
      resetForm();
    }

    setDeletingId(null);
    setSuccess("Guideline deleted successfully.");
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const newIndex = index + direction;

    if (newIndex < 0 || newIndex >= guidelines.length) return;

    const updated = [...guidelines];
    const [moved] = updated.splice(index, 1);

    if (!moved) return;

    updated.splice(newIndex, 0, moved);
    onUpdate(updated);
    setSuccess("");
  };

  return (
    <div className="community-guidelines space-y-6">
      <style>{`
        .community-guidelines input:focus,
        .community-guidelines textarea:focus {
          border-color: #35D8F2;
          outline: none;
          box-shadow: 0 0 0 2px rgba(53,216,242,.12);
        }

        .community-guidelines button:focus-visible {
          outline: 2px solid #35D8F2;
          outline-offset: 3px;
        }

        /* Remove decorative section backgrounds */
        .community-guidelines .guideline-stat-card,
        .community-guidelines .guideline-form,
        .community-guidelines .guideline-list-card {
          background: transparent !important;
          box-shadow: none !important;
        }

        @media (max-width: 639px) {
          .community-guidelines {
            display: flex;
            flex-direction: column;
            gap: 21px;
          }

          .community-guidelines .guideline-heading h2 {
            font-size: 17px;
            line-height: 1.4;
          }

          .community-guidelines .guideline-heading p {
            margin-top: 5px;
            font-size: 11px;
            line-height: 1.6;
          }

          .community-guidelines .guideline-stat-card {
            padding: 10px 0;
            border: none;
            border-bottom: 1px solid var(--border);
            border-radius: 0;
            background: transparent !important;
          }

          .community-guidelines .guideline-stat-label {
            font-size: 10px;
          }

          .community-guidelines .guideline-stat-value {
            margin-top: 5px;
            font-size: 21px;
          }

          .community-guidelines .guideline-form {
            gap: 17px;
            padding: 16px 0;
            border: none;
            border-top: 1px solid rgba(148, 163, 184, 0.13);
            border-bottom: 1px solid rgba(148, 163, 184, 0.13);
            border-radius: 0;
            background: transparent !important;
            box-shadow: none !important;
          }

          .community-guidelines .guideline-form-heading h3 {
            font-size: 13px;
          }

          .community-guidelines .guideline-form-heading p {
            margin-top: 4px;
            font-size: 10px;
            line-height: 1.6;
          }

          .community-guidelines .guideline-field-label {
            margin-bottom: 7px;
            font-size: 11px;
          }

          .community-guidelines .guideline-field-input {
            min-height: 42px;
            padding: 10px 12px;
            border-radius: 10px;
            font-size: 12px;
            background: var(--bg-secondary) !important;
          }

          .community-guidelines .guideline-field-description {
            min-height: 95px;
            padding: 10px 12px;
            border-radius: 10px;
            font-size: 12px;
            background: var(--bg-secondary) !important;
          }

          .community-guidelines .guideline-counter {
            margin-top: 5px;
            font-size: 9px;
          }

          .community-guidelines .guideline-message {
            padding: 9px 11px;
            border-radius: 9px;
            font-size: 11px;
          }

          .community-guidelines .guideline-form-actions {
            display: flex;
            flex-direction: column-reverse;
            gap: 8px;
          }

          .community-guidelines .guideline-form-actions button {
            width: 100%;
            min-height: 40px;
            padding: 9px 13px;
            border-radius: 10px;
            font-size: 11px;
          }

          .community-guidelines .guideline-list-card {
            overflow: visible;
            border: none;
            border-radius: 0;
            background: transparent !important;
            box-shadow: none !important;
          }

          .community-guidelines .guideline-list-heading {
            padding: 13px 2px;
            border-top: 1px solid rgba(148, 163, 184, 0.13);
            border-bottom: 1px solid rgba(148, 163, 184, 0.13);
            background: transparent !important;
          }

          .community-guidelines .guideline-list-heading h3 {
            font-size: 13px;
          }

          .community-guidelines .guideline-list-heading p {
            margin-top: 4px;
            font-size: 10px;
            line-height: 1.5;
          }

          .community-guidelines .guideline-list-items {
            border: none;
            background: transparent !important;
          }

          .community-guidelines .guideline-item {
            gap: 12px;
            padding: 15px 2px;
            border-bottom: 1px solid rgba(148, 163, 184, 0.1);
            background: transparent !important;
          }

          .community-guidelines .guideline-number {
            width: 29px;
            height: 29px;
            border-radius: 9px;
            font-size: 11px;
          }

          .community-guidelines .guideline-item-title {
            font-size: 12px;
            line-height: 1.5;
          }

          .community-guidelines .guideline-item-description {
            margin-top: 5px;
            font-size: 11px;
            line-height: 1.65;
          }

          .community-guidelines .guideline-item-actions {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 6px;
          }

          .community-guidelines .guideline-item-actions button {
            min-height: 32px;
            padding: 6px 5px;
            border-radius: 8px;
            font-size: 10px;
          }

          .community-guidelines .guideline-empty {
            padding: 28px 12px;
            background: transparent !important;
          }

          .community-guidelines .guideline-empty-icon {
            font-size: 28px;
          }

          .community-guidelines .guideline-empty h3 {
            margin-top: 9px;
            font-size: 12px;
          }

          .community-guidelines .guideline-empty p {
            font-size: 10px;
          }

          .community-guidelines .guideline-delete-modal {
            width: calc(100vw - 32px);
            max-width: 360px;
            padding: 20px;
            border-radius: 17px;
            background: var(--bg-card) !important;
          }

          .community-guidelines .guideline-delete-modal h3 {
            font-size: 16px;
          }

          .community-guidelines .guideline-delete-modal p {
            margin-top: 10px;
            font-size: 12px;
            line-height: 1.6;
          }

          .community-guidelines .guideline-delete-actions {
            gap: 8px;
            margin-top: 20px;
          }

          .community-guidelines .guideline-delete-actions button {
            min-height: 39px;
            padding: 9px 13px;
            border-radius: 10px;
            font-size: 11px;
          }
        }

        @media (max-width: 360px) {
          .community-guidelines .guideline-item-actions {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
      `}</style>

      <div className="guideline-heading">
        <h2 className="text-xl font-bold">
          Community Guidelines
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Create clear rules to keep your community safe and welcoming.
        </p>
      </div>

      <div
        className="guideline-stat-card rounded-2xl border p-5"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border)",
        }}
      >
        <p className="guideline-stat-label text-sm text-[var(--text-secondary)]">
          Total Guidelines
        </p>
        <p className="guideline-stat-value mt-2 text-3xl font-bold text-cyan-500">
          {guidelines.length}
        </p>
      </div>

      <div
        className="guideline-form space-y-5 rounded-2xl border p-5 sm:p-6"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border)",
        }}
      >
        <div className="guideline-form-heading">
          <h3 className="font-semibold">
            {editingId ? "Edit Guideline" : "Add New Guideline"}
          </h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Explain the rule clearly so every member understands it.
          </p>
        </div>

        <div>
          <label
            htmlFor="guideline-title"
            className="guideline-field-label mb-2 block text-sm font-semibold"
          >
            Guideline Title
          </label>

          <input
            id="guideline-title"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              setError("");
              setSuccess("");
            }}
            maxLength={60}
            placeholder="e.g. Be respectful to everyone"
            className="guideline-field-input w-full rounded-xl border px-4 py-3 text-sm"
            style={{
              backgroundColor: "var(--bg-secondary)",
              borderColor: "var(--border)",
              color: "var(--text-primary)",
            }}
          />

          <p className="guideline-counter mt-1 text-right text-xs text-[var(--text-secondary)]">
            {title.length}/60
          </p>
        </div>

        <div>
          <label
            htmlFor="guideline-description"
            className="guideline-field-label mb-2 block text-sm font-semibold"
          >
            Description
          </label>

          <textarea
            id="guideline-description"
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
              setError("");
              setSuccess("");
            }}
            maxLength={300}
            rows={4}
            placeholder="Describe what members should or should not do..."
            className="guideline-field-description w-full resize-y rounded-xl border px-4 py-3 text-sm"
            style={{
              backgroundColor: "var(--bg-secondary)",
              borderColor: "var(--border)",
              color: "var(--text-primary)",
            }}
          />

          <p className="guideline-counter mt-1 text-right text-xs text-[var(--text-secondary)]">
            {description.length}/300
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="guideline-message rounded-xl bg-red-500/10 p-3 text-sm text-red-500"
          >
            {error}
          </p>
        )}

        {success && (
          <p
            role="status"
            className="guideline-message rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-500"
          >
            {success}
          </p>
        )}

        <div className="guideline-form-actions flex flex-wrap justify-end gap-3">
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl border px-5 py-3 text-sm font-semibold"
              style={{ borderColor: "var(--border)" }}
            >
              Cancel
            </button>
          )}

          <button
            type="button"
            onClick={handleSubmit}
            className="guideline-submit rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-cyan-700"
          >
            {editingId ? "Save Guideline" : "Add Guideline"}
          </button>
        </div>
      </div>

      <div
        className="guideline-list-card overflow-hidden rounded-2xl border"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border)",
        }}
      >
        <div
          className="guideline-list-heading border-b p-5"
          style={{ borderColor: "var(--border)" }}
        >
          <h3 className="font-semibold">
            Existing Guidelines
          </h3>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            These rules can be shared with community members.
          </p>
        </div>

        {guidelines.length === 0 ? (
          <div className="guideline-empty p-8 text-center">
            <p className="guideline-empty-icon text-4xl">📋</p>
            <h3 className="mt-3 font-semibold">
              No guidelines yet
            </h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Add your first guideline using the form above.
            </p>
          </div>
        ) : (
          <div
            className="guideline-list-items divide-y"
            style={{ borderColor: "var(--border)" }}
          >
            {guidelines.map((guideline, index) => (
              <div
                key={guideline.id}
                className="guideline-item flex flex-col gap-4 p-5 sm:flex-row sm:items-start"
              >
                <div className="flex min-w-0 flex-1 gap-3">
                  <div className="guideline-number flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-sm font-bold text-cyan-500">
                    {index + 1}
                  </div>

                  <div className="min-w-0">
                    <h4 className="guideline-item-title font-semibold">
                      {guideline.title}
                    </h4>

                    <p className="guideline-item-description mt-2 whitespace-pre-wrap text-sm leading-6 text-[var(--text-secondary)]">
                      {guideline.description}
                    </p>
                  </div>
                </div>

                <div className="guideline-item-actions flex flex-wrap items-center gap-2 sm:justify-end">
                  <button
                    type="button"
                    onClick={() => handleMove(index, -1)}
                    disabled={index === 0}
                    aria-label="Move guideline up"
                    className="rounded-lg border px-3 py-2 text-sm disabled:opacity-30"
                    style={{ borderColor: "var(--border)" }}
                  >
                    ↑
                  </button>

                  <button
                    type="button"
                    onClick={() => handleMove(index, 1)}
                    disabled={index === guidelines.length - 1}
                    aria-label="Move guideline down"
                    className="rounded-lg border px-3 py-2 text-sm disabled:opacity-30"
                    style={{ borderColor: "var(--border)" }}
                  >
                    ↓
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEdit(guideline)}
                    className="rounded-lg border px-3 py-2 text-xs font-semibold hover:border-cyan-500 hover:text-cyan-500"
                    style={{ borderColor: "var(--border)" }}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeletingId(guideline.id)}
                    className="rounded-lg border border-red-500/30 px-3 py-2 text-xs font-semibold text-red-500 hover:bg-red-500/10"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {deletingId && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setDeletingId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-guideline-title"
            className="guideline-delete-modal w-full max-w-md rounded-2xl border p-6 shadow-2xl"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border)",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <h3
              id="delete-guideline-title"
              className="text-lg font-bold"
            >
              Delete Guideline?
            </h3>

            <p className="mt-3 text-sm text-[var(--text-secondary)]">
              This guideline will be permanently removed from the community settings.
            </p>

            <div className="guideline-delete-actions mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeletingId(null)}
                className="rounded-xl border px-4 py-2.5 text-sm font-semibold"
                style={{ borderColor: "var(--border)" }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDelete}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CommunityGuidelines;
