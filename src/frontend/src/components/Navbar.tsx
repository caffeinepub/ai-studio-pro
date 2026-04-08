import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link, useRouterState } from "@tanstack/react-router";
import { Loader2, LogOut, Settings, User, Zap } from "lucide-react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/studio", label: "AI Studio" },
  { href: "/profile", label: "Profile" },
];

export function Navbar() {
  const routerState = useRouterState();
  const pathname = routerState.location.pathname;

  const { identity, login, clear, isLoggingIn, isInitializing } =
    useInternetIdentity();

  const isLoggedIn = !!identity;
  const principal = identity?.getPrincipal().toString();
  const initials = principal ? principal.slice(0, 2).toUpperCase() : "AI";

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/90 backdrop-blur-md">
      <nav className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-2 font-display font-bold text-xl text-foreground"
          data-ocid="nav.link"
        >
          <img
            src="/assets/generated/logo-ai-studio-transparent.dim_64x64.png"
            alt="AI Studio Pro"
            className="h-8 w-8 rounded-md"
          />
          <span className="text-glow-green">
            AI Studio <span style={{ color: "oklch(0.55 0.18 145)" }}>Pro</span>
          </span>
        </Link>

        {/* Nav Links */}
        <div className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                to={link.href}
                data-ocid={`nav.${link.label.toLowerCase().replace(" ", "-")}.link`}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary/20 text-primary border border-primary/30"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Auth Button */}
        <div className="flex items-center gap-3">
          {isInitializing ? (
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          ) : isLoggedIn ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  data-ocid="nav.avatar.button"
                  className="focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-full"
                >
                  <Avatar className="h-8 w-8 border-2 border-primary glow-green-sm cursor-pointer">
                    <AvatarFallback
                      className="text-xs font-bold"
                      style={{
                        backgroundColor: "oklch(0.2 0.05 145)",
                        color: "oklch(0.75 0.18 145)",
                      }}
                    >
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-48 border-border bg-popover"
                data-ocid="nav.dropdown_menu"
              >
                <DropdownMenuItem asChild>
                  <Link
                    to="/profile"
                    className="flex items-center gap-2 cursor-pointer"
                    data-ocid="nav.profile.link"
                  >
                    <User className="h-4 w-4" />
                    Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    to="/settings"
                    className="flex items-center gap-2 cursor-pointer"
                    data-ocid="nav.settings.link"
                  >
                    <Settings className="h-4 w-4" />
                    API Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={clear}
                  className="flex items-center gap-2 text-destructive cursor-pointer focus:text-destructive"
                  data-ocid="nav.signout.button"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/settings"
                data-ocid="nav.settings_guest.link"
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${
                  pathname === "/settings"
                    ? "bg-primary/20 text-primary border border-primary/30"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                }`}
              >
                <Settings className="h-3.5 w-3.5" />
                Settings
              </Link>
              <Button
                onClick={login}
                disabled={isLoggingIn}
                size="sm"
                data-ocid="nav.signin.button"
                className="glow-green-sm font-medium"
                style={{
                  backgroundColor: "oklch(0.55 0.18 145)",
                  color: "oklch(0.98 0 0)",
                }}
              >
                {isLoggingIn ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing In...
                  </>
                ) : (
                  <>
                    <Zap className="mr-2 h-4 w-4" />
                    Sign In
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
