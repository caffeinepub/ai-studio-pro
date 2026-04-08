import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Eraser,
  Film,
  ImageOff,
  Layers,
  Sparkles,
  Wand2,
} from "lucide-react";
import { motion } from "motion/react";
import { InlineToolCard } from "../components/InlineToolCard";

const TOOLS = [
  {
    id: "logo" as const,
    icon: Layers,
    name: "Logo Remove",
    description:
      "Instantly remove logos and overlaid graphics from any image using advanced AI inpainting.",
    color: "oklch(0.6 0.18 145)",
  },
  {
    id: "watermark" as const,
    icon: Wand2,
    name: "Watermark Remove",
    description:
      "Clean watermarks from photos seamlessly. AI reconstructs hidden content behind the mark.",
    color: "oklch(0.6 0.18 160)",
  },
  {
    id: "object" as const,
    icon: Eraser,
    name: "Object Remove",
    description:
      "Describe any object and watch AI erase it precisely, filling the gap with natural background.",
    color: "oklch(0.6 0.18 130)",
  },
  {
    id: "background" as const,
    icon: ImageOff,
    name: "Background Remove",
    description:
      "One-click background removal with professional edge detection. Download transparent PNG instantly.",
    color: "oklch(0.6 0.18 150)",
  },
];

export function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative pt-32 pb-20 overflow-hidden gradient-hero">
        <div className="absolute inset-0 overflow-hidden">
          <img
            src="/assets/generated/hero-ai-studio.dim_1600x600.jpg"
            alt=""
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/60 to-background" />
        </div>

        <div className="container mx-auto px-4 md:px-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="max-w-3xl mx-auto text-center"
          >
            <Badge
              className="mb-6 text-xs px-3 py-1"
              style={{
                backgroundColor: "oklch(0.2 0.05 145)",
                color: "oklch(0.75 0.18 145)",
                borderColor: "oklch(0.55 0.18 145 / 0.3)",
              }}
            >
              <Sparkles className="inline h-3 w-3 mr-1" />
              Powered by Replicate &amp; Remove.bg AI
            </Badge>

            <h1 className="font-display text-5xl md:text-7xl font-bold leading-tight mb-6">
              <span className="text-foreground">AI Studio</span>{" "}
              <span
                className="text-glow-green"
                style={{ color: "oklch(0.7 0.18 145)" }}
              >
                Pro
              </span>
            </h1>

            <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
              Professional AI-powered media editing at your fingertips. Remove
              logos, watermarks, and objects — or generate stunning visuals from
              text.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                asChild
                size="lg"
                className="text-base px-8 font-semibold glow-green"
                style={{
                  backgroundColor: "oklch(0.55 0.18 145)",
                  color: "oklch(0.98 0 0)",
                }}
                data-ocid="home.primary_button"
              >
                <Link to="/studio">
                  <Sparkles className="mr-2 h-5 w-5" />
                  Open AI Studio
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="text-base px-8 border-border hover:border-primary/50"
                data-ocid="home.secondary_button"
              >
                <Link to="/profile">
                  View My Gallery
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Tools Grid */}
      <section className="py-20 container mx-auto px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-center mb-14"
        >
          <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
            Powerful AI Tools
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Upload your image and let AI do the work — instantly.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {TOOLS.map((tool, index) => (
            <InlineToolCard
              key={tool.id}
              toolId={tool.id}
              icon={tool.icon}
              name={tool.name}
              description={tool.description}
              color={tool.color}
              index={index}
            />
          ))}

          {/* Video Merge — Coming Soon */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.5 }}
            className="gradient-card rounded-xl border border-border p-6 flex flex-col"
            data-ocid="home.tool.card.5"
          >
            <div className="flex items-center gap-3 mb-3">
              <div
                className="rounded-lg p-2.5"
                style={{
                  backgroundColor: "oklch(0.6 0.15 145 / 0.12)",
                }}
              >
                <Film
                  className="h-6 w-6"
                  style={{ color: "oklch(0.6 0.15 145)" }}
                />
              </div>
              <div className="flex-1">
                <h3 className="font-display text-base font-bold text-foreground">
                  Video Merge
                </h3>
              </div>
              <Badge
                variant="outline"
                className="text-xs shrink-0"
                style={{
                  borderColor: "oklch(0.55 0.18 145 / 0.3)",
                  color: "oklch(0.65 0.12 145)",
                }}
              >
                Coming Soon
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed flex-1 mb-4">
              Combine multiple video clips into a seamless final cut. Drag,
              drop, arrange, and export in seconds.
            </p>
            <div
              className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-6 px-3 mt-auto opacity-50"
              style={{ borderColor: "oklch(0.4 0.06 145 / 0.4)" }}
            >
              <Film
                className="h-8 w-8 mb-2"
                style={{ color: "oklch(0.5 0.06 145)" }}
              />
              <p
                className="text-xs font-medium"
                style={{ color: "oklch(0.55 0.06 145)" }}
              >
                Feature coming soon
              </p>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
