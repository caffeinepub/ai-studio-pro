import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Eye, EyeOff, Key, Save, Shield } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

const STORAGE_KEY_REMOVEBG = "ai_studio_removebg_key";
const STORAGE_KEY_REPLICATE = "ai_studio_replicate_key";

export function Settings() {
  const [removeBgKey, setRemoveBgKey] = useState(
    () => localStorage.getItem(STORAGE_KEY_REMOVEBG) || "",
  );
  const [replicateKey, setReplicateKey] = useState(
    () => localStorage.getItem(STORAGE_KEY_REPLICATE) || "",
  );
  const [showRemoveBg, setShowRemoveBg] = useState(false);
  const [showReplicate, setShowReplicate] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (removeBgKey.trim()) {
      localStorage.setItem(STORAGE_KEY_REMOVEBG, removeBgKey.trim());
    } else {
      localStorage.removeItem(STORAGE_KEY_REMOVEBG);
    }

    if (replicateKey.trim()) {
      localStorage.setItem(STORAGE_KEY_REPLICATE, replicateKey.trim());
    } else {
      localStorage.removeItem(STORAGE_KEY_REPLICATE);
    }

    setSaved(true);
    toast.success("API keys saved!", {
      description:
        "Aapki API keys secure ho gayi hain. Ab AI tools use kar sakte hain.",
    });
    setTimeout(() => setSaved(false), 3000);
  };

  const handleClear = (which: "removebg" | "replicate") => {
    if (which === "removebg") {
      setRemoveBgKey("");
      localStorage.removeItem(STORAGE_KEY_REMOVEBG);
    } else {
      setReplicateKey("");
      localStorage.removeItem(STORAGE_KEY_REPLICATE);
    }
    toast.success("Key removed.");
  };

  const removeBgSaved = !!localStorage.getItem(STORAGE_KEY_REMOVEBG);
  const replicateSaved = !!localStorage.getItem(STORAGE_KEY_REPLICATE);

  return (
    <div className="container mx-auto px-4 md:px-6 py-8 pt-24 max-w-2xl">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex items-center gap-3 mb-2">
          <div
            className="rounded-lg p-2"
            style={{ backgroundColor: "oklch(0.55 0.18 145 / 0.15)" }}
          >
            <Key
              className="h-6 w-6"
              style={{ color: "oklch(0.65 0.18 145)" }}
            />
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground">
            API Settings
          </h1>
        </div>
        <p className="text-muted-foreground mb-8 ml-1">
          Apni API keys yahan save karein. Keys sirf aapke browser mein store
          hoti hain -- kisi server par nahi jaatein.
        </p>

        {/* Security Notice */}
        <div
          className="flex items-start gap-3 rounded-xl border p-4 mb-8"
          style={{
            borderColor: "oklch(0.55 0.18 145 / 0.3)",
            backgroundColor: "oklch(0.12 0.02 145)",
          }}
        >
          <Shield
            className="h-5 w-5 mt-0.5 shrink-0"
            style={{ color: "oklch(0.65 0.18 145)" }}
          />
          <div className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">
              Secure Storage:
            </span>{" "}
            Aapki keys browser ke localStorage mein encrypted nahi hoti, lekin
            sirf aapki device par store hoti hain. Shared/public computers par
            is app ko use karne ke baad keys clear kar dein.
          </div>
        </div>

        <div className="space-y-6">
          {/* Remove.bg Key */}
          <div
            className="rounded-xl border border-border p-6 space-y-4"
            style={{ backgroundColor: "oklch(0.13 0.015 145)" }}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-foreground text-lg">
                  Remove.bg API Key
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Background removal ke liye.{" "}
                  <a
                    href="https://www.remove.bg/api"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                    style={{ color: "oklch(0.65 0.18 145)" }}
                  >
                    Key yahan se milegi
                  </a>
                </p>
              </div>
              {removeBgSaved && (
                <Badge
                  className="text-xs shrink-0"
                  style={{
                    backgroundColor: "oklch(0.2 0.05 145)",
                    color: "oklch(0.75 0.18 145)",
                    borderColor: "oklch(0.55 0.18 145 / 0.3)",
                  }}
                >
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Saved
                </Badge>
              )}
            </div>

            <div className="relative">
              <input
                type={showRemoveBg ? "text" : "password"}
                value={removeBgKey}
                onChange={(e) => setRemoveBgKey(e.target.value)}
                placeholder="Enter your Remove.bg API key..."
                data-ocid="settings.removebg.input"
                className="w-full rounded-lg border border-border bg-input px-3 py-2.5 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <button
                type="button"
                onClick={() => setShowRemoveBg((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showRemoveBg ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            {removeBgSaved && (
              <button
                type="button"
                onClick={() => handleClear("removebg")}
                className="text-xs text-destructive hover:underline"
              >
                Remove saved key
              </button>
            )}
          </div>

          {/* Replicate Key */}
          <div
            className="rounded-xl border border-border p-6 space-y-4"
            style={{ backgroundColor: "oklch(0.13 0.015 145)" }}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-foreground text-lg">
                  Replicate API Key
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Logo/watermark/object removal aur image/video generation ke
                  liye.{" "}
                  <a
                    href="https://replicate.com/account/api-tokens"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                    style={{ color: "oklch(0.65 0.18 145)" }}
                  >
                    Key yahan se milegi
                  </a>
                </p>
              </div>
              {replicateSaved && (
                <Badge
                  className="text-xs shrink-0"
                  style={{
                    backgroundColor: "oklch(0.2 0.05 145)",
                    color: "oklch(0.75 0.18 145)",
                    borderColor: "oklch(0.55 0.18 145 / 0.3)",
                  }}
                >
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Saved
                </Badge>
              )}
            </div>

            <div className="relative">
              <input
                type={showReplicate ? "text" : "password"}
                value={replicateKey}
                onChange={(e) => setReplicateKey(e.target.value)}
                placeholder="Enter your Replicate API key..."
                data-ocid="settings.replicate.input"
                className="w-full rounded-lg border border-border bg-input px-3 py-2.5 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <button
                type="button"
                onClick={() => setShowReplicate((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showReplicate ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            {replicateSaved && (
              <button
                type="button"
                onClick={() => handleClear("replicate")}
                className="text-xs text-destructive hover:underline"
              >
                Remove saved key
              </button>
            )}
          </div>
        </div>

        {/* Save Button */}
        <div className="mt-8">
          <Button
            onClick={handleSave}
            data-ocid="settings.save_button"
            className="w-full font-semibold text-base py-3 glow-green-sm"
            style={{
              backgroundColor: "oklch(0.55 0.18 145)",
              color: "oklch(0.98 0 0)",
            }}
          >
            {saved ? (
              <>
                <CheckCircle2 className="mr-2 h-5 w-5" />
                Keys Saved!
              </>
            ) : (
              <>
                <Save className="mr-2 h-5 w-5" />
                Save API Keys
              </>
            )}
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
