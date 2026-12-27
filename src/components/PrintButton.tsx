"use client";

import { Printer } from "lucide-react";

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="btn inline-flex items-center gap-2 text-sm print:hidden"
    >
      <Printer size={16} />
      Print / Save as PDF
    </button>
  );
}
