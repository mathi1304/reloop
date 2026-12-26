"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES } from "@/lib/constants";

export default function AddMaterial() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const file = f.get("image") as File;
    if (file.size > 5 * 1024 * 1024) return setError("Image must be under 5 MB");
    setBusy(true);
    setError("");

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.push("/login");

    const path = `${user.id}/${crypto.randomUUID()}.${file.name.split(".").pop()}`;
    const bucket = supabase.storage.from("material-images");
    const upload = await bucket.upload(path, file);
    if (upload.error) {
      setError(upload.error.message);
      return setBusy(false);
    }

    const { error } = await supabase.from("materials").insert({
      title: f.get("title"),
      category: f.get("category"),
      description: f.get("description"),
      quantity: Number(f.get("quantity")),
      unit: f.get("unit"),
      condition: f.get("condition"),
      price: Number(f.get("price")),
      location: f.get("location"),
      image_url: bucket.getPublicUrl(path).data.publicUrl,
    });
    if (error) {
      setError(error.message);
      return setBusy(false);
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-xl space-y-4 px-6 py-10">
      <h1 className="text-3xl font-extrabold">Add material</h1>
      <input name="image" type="file" accept="image/jpeg,image/png,image/webp" required className="field" />
      <input name="title" placeholder="Title (e.g. Vitrified floor tiles)" required className="field" />
      <select name="category" className="field">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
      <textarea name="description" placeholder="Description" rows={3} className="field" />
      <div className="grid grid-cols-2 gap-4">
        <input name="quantity" type="number" min="1" placeholder="Quantity" required className="field" />
        <select name="unit" className="field">{["pieces", "kg", "bags", "sq.ft"].map((u) => <option key={u}>{u}</option>)}</select>
        <select name="condition" className="field">
          <option value="new">New</option><option value="good">Good</option><option value="fair">Fair</option>
        </select>
        <input name="price" type="number" min="0" step="0.01" placeholder="Price per unit (₹)" required className="field" />
      </div>
      <input name="location" placeholder="Area (e.g. Peelamedu)" required className="field" />
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="btn w-full">{busy ? "Publishing..." : "Publish listing"}</button>
    </form>
  );
}