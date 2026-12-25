import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Check,
  Coffee,
  Copy,
  Download,
  Heart,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  buildUpiUrl,
  DEVELOPER_DISPLAY_NAME,
  DEVELOPER_UPI_ID,
  DONATION_TIERS,
  ORIGINAL_QR_PATH,
} from "@/lib/support-config";

interface SupportPanelProps {
  compact?: boolean;
}

export function SupportPanel({ compact = false }: SupportPanelProps) {
  const [selectedAmount, setSelectedAmount] = useState<number>(99);
  const [customInput, setCustomInput] = useState<string>("");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [thanked, setThanked] = useState(false);

  const effectiveAmount =
    selectedAmount === -1
      ? Math.max(0, Math.min(100000, Math.round(Number(customInput) || 0)))
      : selectedAmount;

  const upiHref = buildUpiUrl(effectiveAmount > 0 ? effectiveAmount : undefined);

  useEffect(() => {
    if (effectiveAmount <= 0) {
      setQrDataUrl(null);
      return;
    }
    let active = true;
    QRCode.toDataURL(upiHref, {
      width: 440,
      margin: 2,
      color: { dark: "#0F172A", light: "#FFFFFF" },
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [upiHref, effectiveAmount]);

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(DEVELOPER_UPI_ID);
      setCopied(true);
      toast.success("UPI ID copied — paste in GPay, PhonePe, or Paytm!");
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      toast.error(`Copy manually: ${DEVELOPER_UPI_ID}`);
    }
  };

  const qrSrc = effectiveAmount > 0 && qrDataUrl ? qrDataUrl : ORIGINAL_QR_PATH;

  return (
    <div
      className={`grid gap-6 ${compact ? "sm:grid-cols-2 sm:items-center" : "md:grid-cols-2 md:items-center"}`}
    >
      {/* Left: QR Display Card */}
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-muted/35 p-4 text-center sm:p-5">
        <div className="relative overflow-hidden rounded-2xl border-2 border-primary/20 bg-white p-2 shadow-soft">
          <img
            src={qrSrc}
            alt={`UPI QR code for ${DEVELOPER_DISPLAY_NAME}${effectiveAmount > 0 ? ` ₹${effectiveAmount}` : ""}`}
            className={`${compact ? "size-44 sm:size-48" : "size-52 sm:size-56"} rounded-xl object-contain`}
          />
          {effectiveAmount > 0 ? (
            <span className="absolute right-2.5 bottom-2.5 rounded-full bg-primary px-2.5 py-0.5 font-mono text-[11px] font-bold text-primary-foreground shadow-sm">
              ₹{effectiveAmount}
            </span>
          ) : null}
        </div>

        <div className="space-y-0.5">
          <p className="text-xs font-bold text-foreground">{DEVELOPER_DISPLAY_NAME}</p>
          <p className="text-[11px] text-muted-foreground">
            Scan with PhonePe · GPay · Paytm · BHIM · Any UPI App
          </p>
        </div>

        <div className="flex w-full items-center gap-2">
          <a
            href={qrSrc}
            download={
              effectiveAmount > 0
                ? `toolnami-upi-${effectiveAmount}.png`
                : "toolnami-phonepe-qr.jpg"
            }
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
          >
            <Download className="size-3.5" />
            Save QR
          </a>
          <a
            href={upiHref}
            onClick={() => setThanked(true)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-all hover:brightness-110 active:scale-95"
          >
            <Smartphone className="size-3.5" />
            Pay via App
          </a>
        </div>
      </div>

      {/* Right: Amount Picker & UPI ID Copy */}
      <div className="flex flex-col gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/70 bg-accent px-3 py-1 text-[11px] font-bold text-accent-foreground">
            <Sparkles className="size-3" /> Keep ToolNami Free &amp; Fast
          </span>
          <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
            Every tool and game runs free with zero login walls. If ToolNami saved you time today, a
            small contribution helps cover hosting and build new 2027 features.
          </p>
        </div>

        {/* Preset Tiers */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Pick an amount
          </label>
          <div className="grid grid-cols-3 gap-2">
            {DONATION_TIERS.map((tier) => {
              const active = selectedAmount === tier.amount;
              return (
                <button
                  key={tier.amount}
                  type="button"
                  onClick={() => setSelectedAmount(tier.amount)}
                  className={`flex flex-col items-center rounded-xl border px-2 py-2 text-center transition-all cursor-pointer ${
                    active
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-border bg-card text-foreground hover:border-primary/40"
                  }`}
                >
                  <span className="text-xs font-extrabold">{tier.label}</span>
                  <span
                    className={`text-[10px] ${
                      active ? "text-primary-foreground/85" : "text-muted-foreground"
                    }`}
                  >
                    {tier.note}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setSelectedAmount(-1)}
              className={`flex flex-col items-center rounded-xl border px-2 py-2 text-center transition-all cursor-pointer ${
                selectedAmount === -1
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-card text-foreground hover:border-primary/40"
              }`}
            >
              <span className="text-xs font-extrabold">Custom</span>
              <span
                className={`text-[10px] ${
                  selectedAmount === -1 ? "text-primary-foreground/85" : "text-muted-foreground"
                }`}
              >
                Your ₹
              </span>
            </button>
          </div>

          {selectedAmount === -1 ? (
            <div className="flex items-center gap-2 rounded-xl border border-input bg-background px-3 focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-ring/25">
              <span className="font-mono text-sm font-bold text-muted-foreground">₹</span>
              <input
                type="number"
                min={1}
                max={100000}
                inputMode="numeric"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="Enter amount (e.g. 150)"
                aria-label="Custom donation amount in INR"
                className="h-10 w-full bg-transparent text-sm font-semibold outline-none placeholder:font-normal placeholder:text-muted-foreground"
              />
            </div>
          ) : null}
        </div>

        {/* One-Click UPI ID Copy Box */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Direct UPI ID
          </span>
          <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background p-2 pl-3">
            <span className="truncate font-mono text-xs font-bold text-foreground sm:text-sm">
              {DEVELOPER_UPI_ID}
            </span>
            <button
              type="button"
              onClick={copyUpi}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                copied
                  ? "bg-emerald-500 text-white"
                  : "bg-primary-soft text-primary hover:bg-primary hover:text-primary-foreground"
              }`}
            >
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              <span>{copied ? "Copied!" : "Copy"}</span>
            </button>
          </div>
        </div>

        {thanked ? (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-300/70 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300">
            <Heart className="size-4 shrink-0 fill-emerald-500 text-emerald-500" />
            <span>Thank you so much for supporting independent development!</span>
          </div>
        ) : (
          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheck className="size-3.5 shrink-0 text-primary" />
            100% direct UPI transfer to the creator — zero platform fees.
          </p>
        )}
      </div>
    </div>
  );
}

interface SupportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SupportDialog({ open, onOpenChange }: SupportDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl border-border p-5 shadow-lift sm:max-w-2xl sm:p-7">
        <DialogHeader className="text-left">
          <DialogTitle className="flex items-center gap-2 text-xl font-bold text-foreground sm:text-2xl">
            <span className="inline-flex size-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
              <Coffee className="size-5" />
            </span>
            <span>Support ToolNami &amp; the Developer</span>
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Donate via UPI QR or copy the UPI ID — every contribution helps keep ToolNami free.
          </DialogDescription>
        </DialogHeader>
        <div className="pt-2">
          <SupportPanel compact />
        </div>
      </DialogContent>
    </Dialog>
  );
}
