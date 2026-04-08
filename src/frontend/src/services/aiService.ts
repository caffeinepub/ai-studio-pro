import { toast } from "sonner";
import { createActorWithConfig } from "../config";

const STORAGE_KEY_REMOVEBG = "ai_studio_removebg_key";
const STORAGE_KEY_REPLICATE = "ai_studio_replicate_key";

function getRemoveBgKey(): string {
  return localStorage.getItem(STORAGE_KEY_REMOVEBG) || "";
}

function getReplicateKey(): string {
  return localStorage.getItem(STORAGE_KEY_REPLICATE) || "";
}

function navigateToSettings() {
  window.location.href = "/settings";
}

function checkApiKey(key: string, name: string): boolean {
  if (!key) {
    toast.error("API key configure nahi hai", {
      description: `${name} API key add karein Settings page par.`,
      action: {
        label: "Settings",
        onClick: navigateToSettings,
      },
    });
    return false;
  }
  return true;
}

async function getActor() {
  return createActorWithConfig();
}

// Strip data URL prefix to get pure base64
function stripDataUrlPrefix(dataUrl: string): string {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx !== -1) return dataUrl.slice(commaIdx + 1);
  return dataUrl;
}

// Parse backend error response to get a human-readable message
function parseApiError(raw: string): string {
  try {
    const json = JSON.parse(raw);
    if (json.detail) return String(json.detail);
    if (json.error) return String(json.error);
    if (json.message) return String(json.message);
    if (json.errors && Array.isArray(json.errors) && json.errors[0]?.title)
      return json.errors[0].title;
  } catch {
    // not JSON
  }
  return raw.slice(0, 200);
}

// Sleep helper
function sleep(ms: number): Promise<void> {
  return new Promise((res) => setTimeout(res, ms));
}

export async function removeBackground(file: File): Promise<string | null> {
  const apiKey = getRemoveBgKey();
  if (!checkApiKey(apiKey, "Remove.bg")) return null;

  try {
    const actor = await getActor();
    const imageBase64 = stripDataUrlPrefix(await fileToBase64(file));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = await (actor as any).proxyRemoveBg(imageBase64, apiKey);

    if (result.startsWith("ERROR:")) {
      throw new Error(parseApiError(result.slice(6)));
    }

    try {
      const json = JSON.parse(result);
      if (json.errors) {
        throw new Error(json.errors[0]?.title || "Remove.bg API error");
      }
      if (json.image_file_b64) {
        return `data:image/png;base64,${json.image_file_b64}`;
      }
    } catch (parseErr) {
      if (
        parseErr instanceof Error &&
        parseErr.message !== "Unexpected token"
      ) {
        throw parseErr;
      }
    }
    return `data:image/png;base64,${result}`;
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    toast.error("Background removal failed", { description: msg });
    return null;
  }
}

interface ReplicatePrediction {
  id: string;
  status: string;
  output?: string[] | string;
  error?: string;
  detail?: string;
}

async function pollReplicatePrediction(
  predictionId: string,
  apiKey: string,
): Promise<string | null> {
  const actor = await getActor();
  // Poll up to 5 minutes (100 attempts x 3s = 5 min)
  const maxAttempts = 100;
  let attempt = 0;

  while (attempt < maxAttempts) {
    attempt++;
    await sleep(3000);

    let rawResult: string;
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      rawResult = await (actor as any).proxyReplicatePoll(predictionId, apiKey);
    } catch (_networkErr) {
      // Network hiccup -- retry silently (don't count as a fatal error)
      if (attempt >= maxAttempts) {
        throw new Error("Network error during polling. Please try again.");
      }
      continue;
    }

    if (rawResult.startsWith("ERROR:")) {
      throw new Error(parseApiError(rawResult.slice(6)));
    }

    let prediction: ReplicatePrediction;
    try {
      prediction = JSON.parse(rawResult);
    } catch {
      // Malformed JSON -- skip this poll attempt and retry
      continue;
    }

    if (prediction.status === "succeeded") {
      if (Array.isArray(prediction.output) && prediction.output[0])
        return prediction.output[0];
      if (typeof prediction.output === "string") return prediction.output;
      throw new Error("Prediction succeeded but output was empty");
    }
    if (prediction.status === "failed") {
      throw new Error(
        prediction.error || prediction.detail || "Prediction failed",
      );
    }
    if (prediction.status === "canceled") {
      throw new Error("Prediction was canceled");
    }
    // status is 'starting' or 'processing' -- keep polling
  }

  throw new Error(
    "Processing timed out after 5 minutes. Replicate model may be overloaded -- please try again.",
  );
}

async function createReplicatePrediction(
  version: string,
  input: Record<string, unknown>,
  apiKey: string,
  retries = 2,
): Promise<string> {
  const actor = await getActor();
  const inputJson = JSON.stringify(input);

  for (let attempt = 0; attempt <= retries; attempt++) {
    let result: string;
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      result = await (actor as any).proxyReplicateCreate(
        version,
        inputJson,
        apiKey,
      );
    } catch (_networkErr) {
      if (attempt >= retries) {
        throw new Error(
          "Network error creating prediction. Please check your connection and try again.",
        );
      }
      await sleep(2000);
      continue;
    }

    if (result.startsWith("ERROR:")) {
      const msg = parseApiError(result.slice(6));
      // Don't retry on auth errors
      if (
        msg.toLowerCase().includes("unauthorized") ||
        msg.toLowerCase().includes("invalid token")
      ) {
        throw new Error(
          "Invalid Replicate API key. Please check your key in Settings.",
        );
      }
      if (attempt >= retries) throw new Error(msg);
      await sleep(2000);
      continue;
    }

    let prediction: ReplicatePrediction;
    try {
      prediction = JSON.parse(result);
    } catch {
      if (attempt >= retries) {
        throw new Error(
          `Invalid response from Replicate: ${result.slice(0, 100)}`,
        );
      }
      await sleep(2000);
      continue;
    }

    if ((prediction as { detail?: string }).detail) {
      const detail = (prediction as { detail?: string }).detail!;
      if (
        detail.toLowerCase().includes("authentication") ||
        detail.toLowerCase().includes("forbidden")
      ) {
        throw new Error(
          "Invalid Replicate API key. Please check your key in Settings.",
        );
      }
      if (attempt >= retries) throw new Error(detail);
      await sleep(2000);
      continue;
    }

    if (!prediction.id) {
      if (attempt >= retries) {
        throw new Error(`No prediction ID returned: ${result.slice(0, 200)}`);
      }
      await sleep(2000);
      continue;
    }

    return prediction.id;
  }

  throw new Error("Failed to create prediction after multiple attempts.");
}

export async function removeLogo(file: File): Promise<string | null> {
  const apiKey = getReplicateKey();
  if (!checkApiKey(apiKey, "Replicate")) return null;

  try {
    const imageBase64 = await fileToBase64(file);
    const predictionId = await createReplicatePrediction(
      "9283608cc6b7be6b65a8e44983db012355fea4adfd42bfb7f912668af3158dce",
      { image: imageBase64, mask: imageBase64 },
      apiKey,
    );
    return await pollReplicatePrediction(predictionId, apiKey);
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    toast.error("Logo removal failed", { description: msg });
    return null;
  }
}

export async function removeWatermark(file: File): Promise<string | null> {
  const apiKey = getReplicateKey();
  if (!checkApiKey(apiKey, "Replicate")) return null;

  try {
    const imageBase64 = await fileToBase64(file);
    const predictionId = await createReplicatePrediction(
      "9283608cc6b7be6b65a8e44983db012355fea4adfd42bfb7f912668af3158dce",
      { image: imageBase64 },
      apiKey,
    );
    return await pollReplicatePrediction(predictionId, apiKey);
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    toast.error("Watermark removal failed", { description: msg });
    return null;
  }
}

export async function removeObject(
  file: File,
  description: string,
): Promise<string | null> {
  const apiKey = getReplicateKey();
  if (!checkApiKey(apiKey, "Replicate")) return null;

  try {
    const imageBase64 = await fileToBase64(file);
    const predictionId = await createReplicatePrediction(
      "9283608cc6b7be6b65a8e44983db012355fea4adfd42bfb7f912668af3158dce",
      { image: imageBase64, prompt: description },
      apiKey,
    );
    return await pollReplicatePrediction(predictionId, apiKey);
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    toast.error("Object removal failed", { description: msg });
    return null;
  }
}

export async function textToImage(
  prompt: string,
  style: string,
): Promise<string | null> {
  const apiKey = getReplicateKey();
  if (!checkApiKey(apiKey, "Replicate")) return null;

  const stylePrompts: Record<string, string> = {
    Realistic: "photorealistic, highly detailed, 8k resolution",
    Anime: "anime style, vibrant colors, detailed illustration",
    Artistic: "artistic, oil painting style, creative composition",
  };

  const fullPrompt = `${prompt}, ${stylePrompts[style] || stylePrompts.Realistic}`;

  try {
    const predictionId = await createReplicatePrediction(
      "ac732df83cea7fff18b8472768c88ad041fa750ff7682a21affe81863cbe77e4",
      { prompt: fullPrompt, width: 1024, height: 1024, num_outputs: 1 },
      apiKey,
    );
    return await pollReplicatePrediction(predictionId, apiKey);
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    toast.error("Image generation failed", { description: msg });
    return null;
  }
}

export async function generateVideo(prompt: string): Promise<string | null> {
  const apiKey = getReplicateKey();
  if (!checkApiKey(apiKey, "Replicate")) return null;

  try {
    const predictionId = await createReplicatePrediction(
      "9f747673945c62801b13b84701c783929c0ee784e4748ec062204894dda1a351",
      { prompt, num_frames: 25, fps: 8 },
      apiKey,
    );
    return await pollReplicatePrediction(predictionId, apiKey);
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    toast.error("Video generation failed", { description: msg });
    return null;
  }
}

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
