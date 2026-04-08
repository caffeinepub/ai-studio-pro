import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, Key, Loader2, Upload, X } from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { MediaTool, MediaType } from "../backend";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useProgressSimulator } from "../hooks/useProgressSimulator";
import { useAddMediaItem } from "../hooks/useQueries";
import {
  removeBackground,
  removeLogo,
  removeObject,
  removeWatermark,
} from "../services/aiService";
import { ProgressLoader } from "./ProgressLoader";

interface ToolModalProps {
  isOpen: boolean;
  onClose: () => void;
  toolId: string;
  toolName: string;
  toolDescription: string;
}

const TOOL_CONFIG: Record<
  string,
  {
    mediaTool: MediaTool;
    acceptFiles: string;
    showDescription: boolean;
    descriptionPlaceholder?: string;
  }
> = {
  logo: {
    mediaTool: MediaTool.logoRemoval,
    acceptFiles: "image/*",
    showDescription: false,
  },
  watermark: {
    mediaTool: MediaTool.watermarkRemoval,
    acceptFiles: "image/*,video/*",
    showDescription: false,
  },
  object: {
    mediaTool: MediaTool.objectRemoval,
    acceptFiles: "image/*",
    showDescription: true,
    descriptionPlaceholder:
      "Describe the object to remove (e.g., 'red car on the left')",
  },
  background: {
    mediaTool: MediaTool.backgroundRemoval,
    acceptFiles: "image/*",
    showDescription: false,
  },
};

const STORAGE_KEY_REMOVEBG = "ai_studio_removebg_key";
const STORAGE_KEY_REPLICATE = "ai_studio_replicate_key";

export function ToolModal({
  isOpen,
  onClose,
  toolId,
  toolName,
}: ToolModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [description, setDescription] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const { identity } = useInternetIdentity();
  const { mutateAsync: addMediaItem } = useAddMediaItem();
  const { progress, isWaiting } = useProgressSimulator(isProcessing, 20000);

  const config = TOOL_CONFIG[toolId] || TOOL_CONFIG.logo;

  const relevantKey =
    toolId === "background"
      ? localStorage.getItem(STORAGE_KEY_REMOVEBG)
      : localStorage.getItem(STORAGE_KEY_REPLICATE);

  const keyMissing = !relevantKey;

  const handleFile = useCallback((f: File) => {
    setFile(f);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const f = e.dataTransfer.files[0];
      if (f) handleFile(f);
    },
    [handleFile],
  );

  const handleProcess = async () => {
    if (!file) return;
    setIsProcessing(true);
    // Keep existing result visible until new one arrives

    try {
      let outputUrl: string | null = null;

      if (toolId === "background") {
        outputUrl = await removeBackground(file);
      } else if (toolId === "logo") {
        outputUrl = await removeLogo(file);
      } else if (toolId === "watermark") {
        outputUrl = await removeWatermark(file);
      } else if (toolId === "object") {
        outputUrl = await removeObject(file, description);
      }

      if (outputUrl) {
        setResult(outputUrl);
        toast.success("Processing complete!", {
          description: `${toolName} applied successfully.`,
        });

        if (identity) {
          await addMediaItem({
            title: `${toolName} - ${file.name}`,
            mediaType: file.type.startsWith("video/")
              ? MediaType.video
              : MediaType.photo,
            toolUsed: config.mediaTool,
            isPublic: false,
            outputUrl,
          });
        }
      }
      // If outputUrl is null, aiService already showed an error toast
    } catch (err) {
      toast.error("Processing failed", {
        description: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setResult(null);
    setDescription("");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent
        className="max-w-lg border-border bg-card"
        data-ocid="tool.dialog"
      >
        <DialogHeader>
          <DialogTitle className="text-lg font-display font-bold text-foreground">
            {toolName}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* API Key Notice */}
          {keyMissing && (
            <div
              className="flex items-start gap-2 rounded-md border p-3 text-sm"
              style={{
                borderColor: "oklch(0.55 0.18 145 / 0.3)",
                backgroundColor: "oklch(0.12 0.02 145)",
              }}
            >
              <Key
                className="h-4 w-4 mt-0.5 shrink-0"
                style={{ color: "oklch(0.55 0.18 145)" }}
              />
              <span className="text-muted-foreground">
                API key configure nahi hai.{" "}
                <Link
                  to="/settings"
                  onClick={handleClose}
                  className="font-semibold underline"
                  style={{ color: "oklch(0.65 0.18 145)" }}
                >
                  Settings par jayein
                </Link>{" "}
                aur apni key add karein.
              </span>
            </div>
          )}

          {/* File Drop Zone */}
          <label
            data-ocid="tool.dropzone"
            htmlFor="tool-file-input"
            onDrop={handleDrop}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 transition-colors cursor-pointer ${
              dragOver
                ? "border-primary bg-primary/10"
                : file
                  ? "border-primary/50 bg-primary/5"
                  : "border-border hover:border-primary/40 hover:bg-secondary/50"
            }`}
          >
            <input
              id="tool-file-input"
              type="file"
              className="hidden"
              accept={config.acceptFiles}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
            {file ? (
              <div className="flex items-center gap-3">
                <CheckCircle2
                  className="h-6 w-6"
                  style={{ color: "oklch(0.55 0.18 145)" }}
                />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {file.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                    setResult(null);
                  }}
                  className="ml-auto text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <>
                <Upload className="h-10 w-10 text-muted-foreground mb-3" />
                <p className="text-sm font-medium text-foreground">
                  Drop file here or click to browse
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Accepts: {config.acceptFiles.split(",").join(", ")}
                </p>
              </>
            )}
          </label>

          {/* Description Input */}
          {config.showDescription && (
            <Textarea
              data-ocid="tool.textarea"
              placeholder={config.descriptionPlaceholder}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="resize-none border-border bg-input text-foreground"
              rows={2}
            />
          )}

          {/* Process Button */}
          <Button
            data-ocid="tool.submit_button"
            onClick={handleProcess}
            disabled={!file || isProcessing}
            className="w-full font-semibold"
            style={{
              backgroundColor: "oklch(0.55 0.18 145)",
              color: "oklch(0.98 0 0)",
            }}
          >
            {isProcessing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              "Process with AI"
            )}
          </Button>

          {/* Progress Indicator */}
          {isProcessing && (
            <ProgressLoader progress={progress} isWaiting={isWaiting} />
          )}

          {/* Result Preview - show even while processing a new request on same file */}
          {result && (
            <div className="space-y-2" data-ocid="tool.success_state">
              <div className="flex items-center gap-2">
                <Badge
                  className="text-xs"
                  style={{
                    backgroundColor: "oklch(0.2 0.05 145)",
                    color: "oklch(0.75 0.18 145)",
                    borderColor: "oklch(0.55 0.18 145 / 0.3)",
                  }}
                >
                  {isProcessing ? "Previous Result" : "Result"}
                </Badge>
              </div>
              <img
                src={result}
                alt="Processed result"
                className="w-full rounded-lg border border-border object-contain max-h-64"
              />
              <Button
                variant="outline"
                size="sm"
                className="w-full border-border"
                onClick={() => window.open(result, "_blank")}
              >
                Download Result
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
