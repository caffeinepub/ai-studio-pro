import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Download, RefreshCw, Settings, Upload, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useRef, useState } from "react";
import { useProgressSimulator } from "../hooks/useProgressSimulator";
import {
  removeBackground,
  removeLogo,
  removeObject,
  removeWatermark,
} from "../services/aiService";
import { ProgressLoader } from "./ProgressLoader";

const STORAGE_KEY_REMOVEBG = "ai_studio_removebg_key";
const STORAGE_KEY_REPLICATE = "ai_studio_replicate_key";

const DURATION_MAP: Record<string, number> = {
  logo: 20000,
  watermark: 20000,
  object: 20000,
  background: 15000,
};

const ACCEPT_MAP: Record<string, string> = {
  logo: "image/*",
  watermark: "image/*,video/*",
  object: "image/*",
  background: "image/*",
};

interface InlineToolCardProps {
  toolId: "logo" | "watermark" | "object" | "background";
  icon: LucideIcon;
  name: string;
  description: string;
  color: string;
  index: number;
}

export function InlineToolCard({
  toolId,
  icon: Icon,
  name,
  description,
  color,
  index,
}: InlineToolCardProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [objectDesc, setObjectDesc] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { progress, isWaiting } = useProgressSimulator(
    isProcessing,
    DURATION_MAP[toolId] ?? 20000,
  );

  const hasRemoveBgKey = () => !!localStorage.getItem(STORAGE_KEY_REMOVEBG);
  const hasReplicateKey = () => !!localStorage.getItem(STORAGE_KEY_REPLICATE);

  const needsApiKey =
    toolId === "background" ? !hasRemoveBgKey() : !hasReplicateKey();

  const processFile = useCallback(
    async (selectedFile: File) => {
      setFile(selectedFile);
      setResult(null);
      setIsProcessing(true);

      try {
        let output: string | null = null;
        if (toolId === "background") {
          output = await removeBackground(selectedFile);
        } else if (toolId === "logo") {
          output = await removeLogo(selectedFile);
        } else if (toolId === "watermark") {
          output = await removeWatermark(selectedFile);
        } else if (toolId === "object") {
          output = await removeObject(selectedFile, objectDesc);
        }
        if (output) {
          setResult(output);
        }
      } finally {
        setIsProcessing(false);
      }
    },
    [toolId, objectDesc],
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) processFile(selected);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) processFile(dropped);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => setDragOver(false);

  const handleReset = () => {
    setFile(null);
    setResult(null);
    setIsProcessing(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDownload = () => {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result;
    const ext = file?.type.startsWith("video/") ? "mp4" : "png";
    a.download = `${toolId}-result.${ext}`;
    a.click();
  };

  const isVideo = file?.type.startsWith("video/");
  const uploadLabel = toolId === "watermark" ? "image/video" : "image";
  const formatHint =
    toolId === "watermark" ? "JPG, PNG, MP4, MOV" : "JPG, PNG, WEBP";

  const iconBg = `${color.replace(")", " / 0.15)")}`;

  return (
    <motion.div
      key={toolId}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 * index }}
      className="gradient-card card-hover rounded-xl border border-border p-6 h-full flex flex-col"
      data-ocid={`home.tool.card.${index + 1}`}
    >
      {/* Card Header */}
      <div className="flex items-center gap-3 mb-3">
        <div className="rounded-lg p-2.5" style={{ backgroundColor: iconBg }}>
          <Icon className="h-6 w-6" style={{ color }} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-display text-base font-bold text-foreground leading-tight">
            {name}
          </h3>
        </div>
      </div>

      <p className="text-sm text-muted-foreground leading-relaxed mb-4">
        {description}
      </p>

      {/* Object description input */}
      {toolId === "object" && !isProcessing && (
        <div className="mb-3">
          <Input
            placeholder="Describe object to remove..."
            value={objectDesc}
            onChange={(e) => setObjectDesc(e.target.value)}
            className="text-sm border-border bg-input text-foreground h-8"
            data-ocid="home.object.input"
          />
        </div>
      )}

      {/* API key missing warning */}
      {needsApiKey && !isProcessing && (
        <div
          className="mb-3 flex items-center gap-2 rounded-lg px-3 py-2 text-xs"
          style={{
            backgroundColor: "oklch(0.22 0.06 40 / 0.4)",
            borderColor: "oklch(0.6 0.15 40 / 0.3)",
            border: "1px solid",
          }}
        >
          <Settings
            className="h-3.5 w-3.5 shrink-0"
            style={{ color: "oklch(0.75 0.15 60)" }}
          />
          <span style={{ color: "oklch(0.75 0.15 60)" }}>
            API key missing.{" "}
            <a
              href="/settings"
              className="underline font-semibold"
              style={{ color: "oklch(0.75 0.18 145)" }}
            >
              Add in Settings
            </a>
          </span>
        </div>
      )}

      {/* Processing state */}
      {isProcessing && (
        <div className="mt-auto">
          <ProgressLoader
            progress={progress}
            isWaiting={isWaiting}
            label={`Processing ${name}`}
            data-ocid={`home.tool.loading_state.${index + 1}`}
          />
        </div>
      )}

      {/* Result */}
      {result && !isProcessing && (
        <div
          className="mt-3 space-y-2"
          data-ocid={`home.tool.success_state.${index + 1}`}
        >
          {isVideo ? (
            // eslint-disable-next-line jsx-a11y/media-has-caption
            <video
              src={result}
              controls
              className="w-full rounded-lg border border-border max-h-48"
            >
              <track kind="captions" />
            </video>
          ) : (
            <img
              src={result}
              alt={`${name} result`}
              className="w-full rounded-lg border border-border object-contain max-h-48"
            />
          )}
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="flex-1 text-xs border-border hover:border-primary/50 hover:bg-primary/10"
              onClick={handleDownload}
              data-ocid={`home.tool.download.${index + 1}`}
            >
              <Download className="h-3.5 w-3.5 mr-1" />
              Download
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="flex-1 text-xs border-border hover:border-primary/50 hover:bg-primary/10"
              onClick={handleReset}
              data-ocid={`home.tool.edit_button.${index + 1}`}
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1" />
              Try Again
            </Button>
          </div>
        </div>
      )}

      {/* Upload zone — always shown unless processing */}
      {!isProcessing && (
        <div
          className="mt-auto"
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
        >
          <input
            ref={fileInputRef}
            id={`upload-${toolId}`}
            type="file"
            accept={ACCEPT_MAP[toolId] ?? "image/*"}
            className="hidden"
            onChange={handleFileChange}
          />
          <label
            htmlFor={`upload-${toolId}`}
            className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed cursor-pointer transition-all duration-200 py-4 px-3 mt-3"
            style={{
              borderColor: dragOver ? color : "oklch(0.4 0.06 145 / 0.5)",
              backgroundColor: dragOver
                ? `${color.replace(")", " / 0.08)")}`
                : "oklch(0.10 0.02 145 / 0.3)",
            }}
            data-ocid={`home.tool.dropzone.${index + 1}`}
          >
            <Upload
              className="h-5 w-5 mb-1.5 transition-colors"
              style={{ color: dragOver ? color : "oklch(0.55 0.08 145)" }}
            />
            <p
              className="text-xs font-medium text-center"
              style={{ color: dragOver ? color : "oklch(0.65 0.06 145)" }}
            >
              {file && result
                ? `Upload another ${uploadLabel}`
                : `Drop ${uploadLabel} or click to browse`}
            </p>
            {!result && (
              <p
                className="text-xs mt-0.5"
                style={{ color: "oklch(0.5 0.04 145)" }}
              >
                {formatHint}
              </p>
            )}
          </label>

          {file && !result && !isProcessing && (
            <div className="flex items-center gap-1.5 mt-2 px-1">
              <p
                className="text-xs truncate flex-1"
                style={{ color: "oklch(0.6 0.08 145)" }}
              >
                {file.name}
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
                data-ocid={`home.tool.close_button.${index + 1}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
