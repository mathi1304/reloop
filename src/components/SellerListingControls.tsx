"use client";

import { useState } from "react";
import { Pencil, Trash2, X } from "lucide-react";
import { COIMBATORE_LOCALITIES } from "@/lib/coimbatore";

interface Props {
  id: string;
  title: string;
  price: number;
  quantity: number;
  location: string;
  description: string;
  onUpdate: (formData: FormData) => Promise<void>;
  onDelete: (formData: FormData) => Promise<void>;
}

export default function SellerListingControls({
  id,
  title,
  price,
  quantity,
  location,
  description,
  onUpdate,
  onDelete,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <section className="space-y-3 rounded-3xl border border-forest/15 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wide text-forest">
            Seller Controls (Your Listing)
          </p>
          <p className="text-xs text-ink/60">
            Edit details or remove while available. Status transitions are lock-protected.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setEditing((v) => !v);
              setConfirmDelete(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-forest/25 px-3.5 py-1.5 text-xs font-bold text-forest hover:border-forest"
          >
            {editing ? <X size={13} /> : <Pencil size={13} />}
            {editing ? "Cancel" : "Edit"}
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => {
                setConfirmDelete(true);
                setEditing(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
            >
              <Trash2 size={13} /> Delete
            </button>
          ) : (
            <form action={onDelete} className="inline-flex items-center gap-1.5">
              <input type="hidden" name="id" value={id} />
              <button className="rounded-full bg-red-700 px-3.5 py-1.5 text-xs font-bold text-white">
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-full border border-ink/15 px-2.5 py-1.5 text-xs font-bold text-ink/65"
              >
                Keep
              </button>
            </form>
          )}
        </div>
      </div>

      {editing && (
        <form action={onUpdate} className="space-y-3 border-t border-ink/10 pt-3">
          <input type="hidden" name="id" value={id} />
          <input
            name="title"
            defaultValue={title}
            required
            placeholder="Listing title"
            className="field text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              name="price"
              type="number"
              min="0"
              step="0.01"
              defaultValue={price}
              required
              placeholder="Price per unit (₹)"
              className="field text-sm"
            />
            <input
              name="quantity"
              type="number"
              min="1"
              defaultValue={quantity}
              required
              placeholder="Quantity"
              className="field text-sm"
            />
          </div>
          <input
            name="location"
            list="edit-coimbatore-localities"
            defaultValue={location}
            required
            placeholder="Coimbatore locality"
            className="field text-sm"
          />
          <datalist id="edit-coimbatore-localities">
            {COIMBATORE_LOCALITIES.map((loc) => (
              <option key={loc.name} value={loc.name} />
            ))}
          </datalist>
          <textarea
            name="description"
            rows={2}
            defaultValue={description}
            placeholder="Description"
            className="field text-sm"
          />
          <button className="btn w-full text-sm">Save listing changes</button>
        </form>
      )}
    </section>
  );
}
