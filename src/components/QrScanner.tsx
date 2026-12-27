"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, CameraOff, CheckCircle2, QrCode } from "lucide-react";

type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
};

function parseHandoverQr(rawValue: string): { ref: string; code: string } | null {
  try {
    const url = new URL(rawValue);
    const ref = url.searchParams.get("ref")?.trim().toUpperCase();
    const code = url.searchParams.get("code")?.trim();
    if (ref && code) return { ref, code };
  } catch {
    // Allow raw "RL-XXXXXXXX|123456" format as fallback
    const match = rawValue.match(/(RL-[A-Z0-9]+)[|,\s]+(\d{6})/i);
    if (match) return { ref: match[1].toUpperCase(), code: match[2] };
  }
  return null;
}

export default function QrScanner() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const [scanning, setScanning] = useState(false);
  const [status, setStatus] = useState<string>("");
  const [detected, setDetected] = useState<{ ref: string; code: string } | null>(null);

  function stopCamera() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScanning(false);
  }

  useEffect(() => {
    return () => stopCamera();
  }, []);

  async function startCamera() {
    setStatus("");
    setDetected(null);

    const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor })
      .BarcodeDetector;
    if (!Detector) {
      setStatus(
        "In-app camera QR detection requires Chrome/Edge on Android or desktop. You can scan with your phone's native camera app or enter the 6-digit code below."
      );
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("Camera access is unavailable in this browser context (HTTPS required).");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setScanning(true);

      const detector = new Detector({ formats: ["qr_code"] });
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }

      const tick = async () => {
        if (!videoRef.current || !streamRef.current) return;
        try {
          const codes = await detector.detect(videoRef.current);
          for (const item of codes) {
            if (!item.rawValue) continue;
            const parsed = parseHandoverQr(item.rawValue);
            if (parsed) {
              setDetected(parsed);
              stopCamera();
              router.replace(
                `/handover/verify?ref=${encodeURIComponent(parsed.ref)}&code=${encodeURIComponent(parsed.code)}`
              );
              return;
            }
          }
        } catch {
          // Ignore single frame detection failures
        }
        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    } catch {
      stopCamera();
      setStatus("Camera permission denied. Enter the seller's reference and 6-digit code below.");
    }
  }

  return (
    <div className="space-y-3 rounded-3xl border border-ink/10 bg-white p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-sage/30 text-forest">
            <QrCode size={18} />
          </span>
          <div>
            <p className="text-sm font-extrabold">In-App QR Scanner</p>
            <p className="text-xs text-ink/55">Point camera at seller&apos;s handover QR</p>
          </div>
        </div>

        {scanning ? (
          <button
            type="button"
            onClick={stopCamera}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-bold text-red-800"
          >
            <CameraOff size={14} /> Stop
          </button>
        ) : (
          <button
            type="button"
            onClick={startCamera}
            className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3.5 py-1.5 text-xs font-bold text-cream"
          >
            <Camera size={14} /> Scan QR
          </button>
        )}
      </div>

      <video
        ref={videoRef}
        playsInline
        muted
        className={`w-full rounded-2xl bg-forest/95 object-cover ${scanning ? "h-56" : "hidden"}`}
      />

      {detected && (
        <p className="flex items-center gap-1.5 rounded-xl bg-sage/25 px-3 py-2 text-xs font-bold text-forest">
          <CheckCircle2 size={15} />
          QR captured ({detected.ref}) — fields autofilled below!
        </p>
      )}

      {status && <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">{status}</p>}
    </div>
  );
}
