"use client";
import { useState } from "react";

const RATE: Record<string, number> = { new: 0.7, good: 0.5, fair: 0.3 };

export default function PriceHint() {
  const [condition, setCondition] = useState("new");
  const [original, setOriginal] = useState("");

  return (
    <>
      <select name="condition" value={condition} onChange={(e) => setCondition(e.target.value)} className="field">
        <option value="new">New</option>
        <option value="good">Good</option>
        <option value="fair">Fair</option>
      </select>
      <input type="number" min="0" value={original} onChange={(e) => setOriginal(e.target.value)}
        placeholder="Original price per unit (optional)" className="field" />
      {Number(original) > 0 && (
        <p className="col-span-2 rounded-xl bg-sage/30 p-3 text-sm font-semibold">
          Suggested price: ₹{Math.round(Number(original) * RATE[condition])} per unit ({RATE[condition] * 100}% of original)
        </p>
      )}
    </>
  );
}