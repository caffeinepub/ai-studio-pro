import { Progress } from "@/components/ui/progress";
import { Loader2 } from "lucide-react";

interface ProgressLoaderProps {
  progress: number;
  isWaiting?: boolean;
  label?: string;
  "data-ocid"?: string;
}

export function ProgressLoader({
  progress,
  isWaiting = false,
  label = "Processing",
  "data-ocid": dataOcid,
}: ProgressLoaderProps) {
  const displayLabel = isWaiting
    ? "Still processing, please wait..."
    : `${label}...`;

  return (
    <div
      className="w-full rounded-lg border px-4 py-3 space-y-2"
      style={{
        borderColor: "oklch(0.55 0.18 145 / 0.25)",
        backgroundColor: "oklch(0.10 0.02 145 / 0.6)",
      }}
      data-ocid={dataOcid ?? "progress.loading_state"}
    >
      <div className="flex items-center gap-2">
        <Loader2
          className="h-4 w-4 animate-spin shrink-0"
          style={{
            color: isWaiting ? "oklch(0.75 0.15 60)" : "oklch(0.65 0.18 145)",
          }}
        />
        <span className="text-sm text-muted-foreground flex-1">
          {displayLabel}
        </span>
        <span
          className="text-sm font-semibold tabular-nums"
          style={{
            color: isWaiting ? "oklch(0.75 0.15 60)" : "oklch(0.70 0.18 145)",
          }}
        >
          {isWaiting ? "⏳" : `${Math.round(progress)}%`}
        </span>
      </div>
      <Progress
        value={isWaiting ? 95 : progress}
        className="h-1.5"
        style={isWaiting ? { opacity: 0.6 } : undefined}
      />
      {isWaiting && (
        <p className="text-xs text-muted-foreground">
          AI model is finalizing your result. This can take up to 5 minutes.
        </p>
      )}
    </div>
  );
}
