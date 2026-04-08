import { Zap } from "lucide-react";

export function Footer() {
  const year = new Date().getFullYear();
  const hostname = window.location.hostname;
  const caffeineUrl = `https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(hostname)}`;

  return (
    <footer className="border-t border-border mt-auto">
      <div className="container mx-auto flex flex-col md:flex-row items-center justify-between gap-4 px-4 py-6 md:px-6">
        <p className="text-sm text-muted-foreground">
          © {year} AI Studio Pro. All rights reserved.
        </p>
        <a
          href={caffeineUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors"
        >
          Built with{" "}
          <Zap
            className="h-3.5 w-3.5"
            style={{ color: "oklch(0.55 0.18 145)" }}
          />{" "}
          using{" "}
          <span
            className="font-medium"
            style={{ color: "oklch(0.55 0.18 145)" }}
          >
            caffeine.ai
          </span>
        </a>
      </div>
    </footer>
  );
}
