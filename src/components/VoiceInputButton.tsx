"use client";

import { useState } from "react";
import { Mic, MicOff } from "lucide-react";

type SpeechRecInstance = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecCtor = new () => SpeechRecInstance;

interface Props {
  onTranscript: (text: string) => void;
  disabled?: boolean;
}

export default function VoiceInputButton({ onTranscript, disabled }: Props) {
  const [listening, setListening] = useState(false);
  const [note, setNote] = useState("");

  function toggleVoice() {
    setNote("");
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!Ctor) {
      setNote("Voice input works in Chrome/Edge — type your 1-line note directly.");
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = "en-IN";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setListening(true);

      rec.onresult = (event) => {
        const spoken = event.results?.[0]?.[0]?.transcript?.trim();
        if (spoken) {
          onTranscript(spoken);
        }
      };
      rec.onerror = () => {
        setListening(false);
        setNote("Mic unavailable — check browser permission or type below.");
      };
      rec.onend = () => {
        setListening(false);
      };
      rec.start();
    } catch {
      setListening(false);
      setNote("Could not start voice dictation.");
    }
  }

  return (
    <div className="flex flex-col items-end">
      <button
        type="button"
        disabled={disabled || listening}
        onClick={toggleVoice}
        title="Speak your 1-line material note (en-IN)"
        aria-label="Speak material description"
        className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition disabled:opacity-50 ${
          listening
            ? "animate-pulse bg-red-500 text-white"
            : "border border-cream/25 bg-cream/10 text-cream hover:bg-cream/20"
        }`}
      >
        {listening ? <MicOff size={15} /> : <Mic size={15} />}
        <span className="hidden sm:inline">{listening ? "Listening..." : "Speak"}</span>
      </button>
      {note && <span className="mt-1 text-[10px] text-amber-200">{note}</span>}
    </div>
  );
}
