import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  Upload,
  Video,
  Wand2,
} from "lucide-react";
import { motion } from "motion/react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { MediaTool, MediaType } from "../backend";
import { ProgressLoader } from "../components/ProgressLoader";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useProgressSimulator } from "../hooks/useProgressSimulator";
import { useAddMediaItem } from "../hooks/useQueries";
import { generateVideo, textToImage } from "../services/aiService";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const AI_RESPONSES = [
  "That's a great creative direction! For best results with AI generation, try adding style keywords like 'cinematic lighting' or 'hyperrealistic' to your prompts.",
  "I can help with that! For video editing prompts, describe the mood, color palette, and transitions you want to achieve.",
  "Interesting! You might also try using negative prompts to exclude unwanted elements from your generated images.",
  "Great question! The Text-to-Image tool uses Stable Diffusion XL for photorealistic results. Try prompts like 'golden hour photography, shallow depth of field'.",
  "For Veo-style video generation, descriptive prompts with action verbs work best. Example: 'A drone slowly descending over a misty mountain valley at dawn'.",
  "I recommend using the Style selector for consistent results — Realistic for photos, Anime for illustrations, and Artistic for creative compositions.",
];

export function Studio() {
  // Text to Image
  const [imagePrompt, setImagePrompt] = useState("");
  const [imageStyle, setImageStyle] = useState("Realistic");
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);

  // Video Generation
  const [videoPrompt, setVideoPrompt] = useState("");
  const [videoDuration, setVideoDuration] = useState("5");
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [generatedVideo, setGeneratedVideo] = useState<string | null>(null);

  // AI Video Editing
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editPrompt, setEditPrompt] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  // AI Chat
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Namaste! Main aapka AI Studio assistant hoon. Aap mujhse AI image/video creation ke baare mein kuch bhi puch sakte hain. How can I help you today? 🎨",
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [isChatting, setIsChatting] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const { identity } = useInternetIdentity();
  const { mutateAsync: addMediaItem } = useAddMediaItem();

  // Progress simulators for each tool
  const imageProgressState = useProgressSimulator(isGeneratingImage, 25000);
  const videoProgressState = useProgressSimulator(isGeneratingVideo, 60000);
  const editProgressState = useProgressSimulator(isEditing, 15000);

  const handleGenerateImage = async () => {
    if (!imagePrompt.trim()) return;
    setIsGeneratingImage(true);

    try {
      const result = await textToImage(imagePrompt, imageStyle);
      if (result) {
        setGeneratedImage(result);
        toast.success("Image generated!");
        if (identity) {
          await addMediaItem({
            title: imagePrompt.slice(0, 60),
            mediaType: MediaType.photo,
            toolUsed: MediaTool.textToImage,
            isPublic: false,
            outputUrl: result,
          });
        }
      }
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleGenerateVideo = async () => {
    if (!videoPrompt.trim()) return;
    setIsGeneratingVideo(true);

    try {
      const result = await generateVideo(videoPrompt);
      if (result) {
        setGeneratedVideo(result);
        toast.success("Video generated!");
        if (identity) {
          await addMediaItem({
            title: videoPrompt.slice(0, 60),
            mediaType: MediaType.video,
            toolUsed: MediaTool.videoGeneration,
            isPublic: false,
            outputUrl: result,
          });
        }
      }
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  const handleVideoEdit = async () => {
    if (!editFile || !editPrompt.trim()) return;
    setIsEditing(true);
    try {
      await new Promise((r) => setTimeout(r, 2000));
      toast.info("AI Video Editing", {
        description:
          "This feature requires a configured video editing API. Add your Replicate API key to enable it.",
      });
    } finally {
      setIsEditing(false);
    }
  };

  const handleSendChat = async () => {
    if (!chatInput.trim()) return;
    const userMsg = chatInput.trim();
    setChatInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    setIsChatting(true);

    await new Promise((r) => setTimeout(r, 800 + Math.random() * 800));
    const response =
      AI_RESPONSES[Math.floor(Math.random() * AI_RESPONSES.length)];
    setMessages((prev) => [...prev, { role: "assistant", content: response }]);
    setIsChatting(false);
    setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  return (
    <div className="container mx-auto px-4 md:px-6 py-8 pt-24 space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-2">
          AI Studio
        </h1>
        <p className="text-muted-foreground">
          Generate images, edit videos, and chat with AI — all in one creative
          workspace.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Text to Image */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="gradient-card rounded-xl border border-border p-6 space-y-4"
          data-ocid="studio.text-to-image.card"
        >
          <div className="flex items-center gap-3">
            <div
              className="rounded-lg p-2"
              style={{ backgroundColor: "oklch(0.55 0.18 145 / 0.15)" }}
            >
              <ImageIcon
                className="h-5 w-5"
                style={{ color: "oklch(0.65 0.18 145)" }}
              />
            </div>
            <div>
              <h3 className="font-display font-bold text-foreground">
                Text to Image
              </h3>
              <p className="text-xs text-muted-foreground">
                Stable Diffusion XL via Replicate
              </p>
            </div>
          </div>

          <Textarea
            data-ocid="studio.image.textarea"
            placeholder="A futuristic cityscape at night, neon lights reflecting on wet streets, cinematic photography..."
            value={imagePrompt}
            onChange={(e) => setImagePrompt(e.target.value)}
            className="resize-none border-border bg-input text-foreground min-h-[100px]"
            rows={4}
          />

          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground whitespace-nowrap">
              Style:
            </span>
            <Select value={imageStyle} onValueChange={setImageStyle}>
              <SelectTrigger
                className="border-border bg-input"
                data-ocid="studio.image.select"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-border bg-popover">
                <SelectItem value="Realistic">Realistic</SelectItem>
                <SelectItem value="Anime">Anime</SelectItem>
                <SelectItem value="Artistic">Artistic</SelectItem>
              </SelectContent>
            </Select>
            <Button
              onClick={handleGenerateImage}
              disabled={!imagePrompt.trim() || isGeneratingImage}
              className="flex-1 font-semibold"
              style={{
                backgroundColor: "oklch(0.55 0.18 145)",
                color: "oklch(0.98 0 0)",
              }}
              data-ocid="studio.image.submit_button"
            >
              {isGeneratingImage ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" /> Generate
                </>
              )}
            </Button>
          </div>

          {isGeneratingImage && (
            <ProgressLoader
              progress={imageProgressState.progress}
              isWaiting={imageProgressState.isWaiting}
              label="Generating image"
              data-ocid="studio.image.loading_state"
            />
          )}
          {generatedImage && (
            <div data-ocid="studio.image.success_state">
              <img
                src={generatedImage}
                alt="Generated"
                className="w-full rounded-lg border border-border object-cover"
              />
            </div>
          )}
        </motion.div>

        {/* AI Video Editing */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
          className="gradient-card rounded-xl border border-border p-6 space-y-4"
          data-ocid="studio.video-edit.card"
        >
          <div className="flex items-center gap-3">
            <div
              className="rounded-lg p-2"
              style={{ backgroundColor: "oklch(0.6 0.18 160 / 0.15)" }}
            >
              <Wand2
                className="h-5 w-5"
                style={{ color: "oklch(0.65 0.18 160)" }}
              />
            </div>
            <div>
              <h3 className="font-display font-bold text-foreground">
                AI Video Editing
              </h3>
              <p className="text-xs text-muted-foreground">
                Describe edits in natural language
              </p>
            </div>
          </div>

          {/* Prominent upload area */}
          <label
            htmlFor="studio-video-input"
            className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed cursor-pointer transition-all duration-200 py-8 px-4"
            style={{
              borderColor: editFile
                ? "oklch(0.55 0.18 160 / 0.6)"
                : "oklch(0.45 0.1 160 / 0.5)",
              backgroundColor: editFile
                ? "oklch(0.6 0.18 160 / 0.08)"
                : "oklch(0.10 0.02 160 / 0.4)",
            }}
            data-ocid="studio.video-edit.dropzone"
          >
            <input
              id="studio-video-input"
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => setEditFile(e.target.files?.[0] || null)}
            />
            <Upload
              className="h-10 w-10 mb-3"
              style={{
                color: editFile
                  ? "oklch(0.65 0.18 160)"
                  : "oklch(0.5 0.08 160)",
              }}
            />
            <p
              className="text-sm font-semibold text-center mb-1"
              style={{
                color: editFile
                  ? "oklch(0.75 0.18 160)"
                  : "oklch(0.65 0.08 160)",
              }}
            >
              {editFile ? editFile.name : "Upload your video to start editing"}
            </p>
            <p
              className="text-xs text-center"
              style={{ color: "oklch(0.5 0.05 160)" }}
            >
              {editFile
                ? "Click to change video"
                : "Drag & drop or click to browse — MP4, MOV, AVI"}
            </p>
          </label>

          <Textarea
            data-ocid="studio.video-edit.textarea"
            placeholder="Add cinematic color grading with warm tones, smooth transitions between scenes..."
            value={editPrompt}
            onChange={(e) => setEditPrompt(e.target.value)}
            className="resize-none border-border bg-input text-foreground"
            rows={3}
          />

          <Button
            onClick={handleVideoEdit}
            disabled={!editFile || !editPrompt.trim() || isEditing}
            className="w-full font-semibold"
            style={{
              backgroundColor: "oklch(0.55 0.18 145)",
              color: "oklch(0.98 0 0)",
            }}
            data-ocid="studio.video-edit.submit_button"
          >
            {isEditing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Applying Edits...
              </>
            ) : (
              "Apply AI Edits"
            )}
          </Button>

          {isEditing && (
            <ProgressLoader
              progress={editProgressState.progress}
              isWaiting={editProgressState.isWaiting}
              label="Applying edits"
              data-ocid="studio.video-edit.loading_state"
            />
          )}
        </motion.div>

        {/* Veo Video Generation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="gradient-card rounded-xl border border-border p-6 space-y-4"
          data-ocid="studio.veo.card"
        >
          <div className="flex items-center gap-3">
            <div
              className="rounded-lg p-2"
              style={{ backgroundColor: "oklch(0.6 0.15 130 / 0.15)" }}
            >
              <Video
                className="h-5 w-5"
                style={{ color: "oklch(0.65 0.15 130)" }}
              />
            </div>
            <div>
              <h3 className="font-display font-bold text-foreground">
                Veo Video Generation
              </h3>
              <p className="text-xs text-muted-foreground">
                Text-to-video via Replicate
              </p>
            </div>
          </div>

          <Textarea
            data-ocid="studio.veo.textarea"
            placeholder="A lone astronaut walking across a red desert at sunset, dust swirling in slow motion..."
            value={videoPrompt}
            onChange={(e) => setVideoPrompt(e.target.value)}
            className="resize-none border-border bg-input text-foreground min-h-[100px]"
            rows={4}
          />

          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground whitespace-nowrap">
              Duration:
            </span>
            <Select value={videoDuration} onValueChange={setVideoDuration}>
              <SelectTrigger
                className="border-border bg-input w-32"
                data-ocid="studio.veo.select"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-border bg-popover">
                <SelectItem value="3">3 seconds</SelectItem>
                <SelectItem value="5">5 seconds</SelectItem>
                <SelectItem value="10">10 seconds</SelectItem>
              </SelectContent>
            </Select>
            <Button
              onClick={handleGenerateVideo}
              disabled={!videoPrompt.trim() || isGeneratingVideo}
              className="flex-1 font-semibold"
              style={{
                backgroundColor: "oklch(0.55 0.18 145)",
                color: "oklch(0.98 0 0)",
              }}
              data-ocid="studio.veo.submit_button"
            >
              {isGeneratingVideo ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" /> Generate
                </>
              )}
            </Button>
          </div>

          {isGeneratingVideo && (
            <ProgressLoader
              progress={videoProgressState.progress}
              isWaiting={videoProgressState.isWaiting}
              label="Generating video"
              data-ocid="studio.veo.loading_state"
            />
          )}
          {generatedVideo && (
            <div data-ocid="studio.veo.success_state">
              {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
              <video
                src={generatedVideo}
                controls
                className="w-full rounded-lg border border-border"
              >
                <track kind="captions" />
              </video>
            </div>
          )}
        </motion.div>

        {/* AI Chat */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
          className="gradient-card rounded-xl border border-border p-6 flex flex-col"
          style={{ minHeight: "420px" }}
          data-ocid="studio.chat.card"
        >
          <div className="flex items-center gap-3 mb-4">
            <div
              className="rounded-lg p-2"
              style={{ backgroundColor: "oklch(0.6 0.12 140 / 0.15)" }}
            >
              <MessageSquare
                className="h-5 w-5"
                style={{ color: "oklch(0.65 0.12 140)" }}
              />
            </div>
            <div>
              <h3 className="font-display font-bold text-foreground">
                AI Chat
              </h3>
              <p className="text-xs text-muted-foreground">
                Ask anything about AI media creation
              </p>
            </div>
            <Badge
              className="ml-auto text-xs"
              style={{
                backgroundColor: "oklch(0.2 0.05 145)",
                color: "oklch(0.65 0.15 145)",
                borderColor: "oklch(0.55 0.18 145 / 0.2)",
              }}
            >
              AI Assistant
            </Badge>
          </div>

          <Separator className="mb-4 bg-border" />

          <ScrollArea className="flex-1 mb-4" style={{ height: "220px" }}>
            <div className="space-y-3 pr-2">
              {messages.map((msg, i) => (
                <div
                  key={`${msg.role}-${msg.content.slice(0, 10)}`}
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                  data-ocid={`studio.chat.item.${i + 1}`}
                >
                  <div
                    className="max-w-[85%] rounded-xl px-4 py-2.5 text-sm text-foreground"
                    style={{
                      backgroundColor:
                        msg.role === "user"
                          ? "oklch(0.35 0.1 145)"
                          : "oklch(0.14 0.01 145)",
                    }}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              {isChatting && (
                <div className="flex justify-start">
                  <div
                    className="rounded-xl px-4 py-2.5 text-sm"
                    style={{ backgroundColor: "oklch(0.14 0.01 145)" }}
                    data-ocid="studio.chat.loading_state"
                  >
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
          </ScrollArea>

          <div className="flex gap-2">
            <input
              data-ocid="studio.chat.input"
              type="text"
              placeholder="Ask about AI tools, prompts, techniques..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && !e.shiftKey && handleSendChat()
              }
              className="flex-1 rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <Button
              onClick={handleSendChat}
              disabled={!chatInput.trim() || isChatting}
              size="sm"
              className="shrink-0"
              style={{
                backgroundColor: "oklch(0.55 0.18 145)",
                color: "oklch(0.98 0 0)",
              }}
              data-ocid="studio.chat.submit_button"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
