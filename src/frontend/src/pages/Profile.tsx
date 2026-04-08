import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useNavigate } from "@tanstack/react-router";
import {
  Edit3,
  Eraser,
  Film,
  Image as ImageIcon,
  ImageOff,
  Layers,
  Loader2,
  Save,
  Sparkles,
  Trash2,
  Video,
  Wand2,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { MediaTool } from "../backend";
import type { MediaItem } from "../backend";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useDeleteMediaItem,
  useGallery,
  useSaveProfile,
  useUserProfile,
} from "../hooks/useQueries";

const TOOL_LABELS: Record<
  MediaTool,
  { label: string; icon: React.ElementType }
> = {
  [MediaTool.logoRemoval]: { label: "Logo Remove", icon: Layers },
  [MediaTool.watermarkRemoval]: { label: "Watermark", icon: Wand2 },
  [MediaTool.objectRemoval]: { label: "Object Remove", icon: Eraser },
  [MediaTool.backgroundRemoval]: { label: "BG Remove", icon: ImageOff },
  [MediaTool.videoGeneration]: { label: "Veo Video", icon: Video },
  [MediaTool.textToImage]: { label: "Text-to-Image", icon: Sparkles },
};

function GalleryCard({
  item,
  index,
  onDelete,
}: {
  item: MediaItem;
  index: number;
  onDelete: (id: string) => void;
}) {
  const tool = TOOL_LABELS[item.toolUsed] || {
    label: item.toolUsed,
    icon: Film,
  };
  const ToolIcon = tool.icon;
  const date = new Date(Number(item.created) / 1_000_000).toLocaleDateString();

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="gradient-card rounded-xl border border-border overflow-hidden group"
      data-ocid={`profile.gallery.item.${index + 1}`}
    >
      {/* Media Preview */}
      <div className="relative aspect-video bg-secondary overflow-hidden">
        {item.mediaType === "video" ? (
          <video
            src={item.outputUrl || item.outputBlob?.getDirectURL()}
            className="w-full h-full object-cover"
            muted
          >
            <track kind="captions" />
          </video>
        ) : (
          <img
            src={item.outputUrl || item.outputBlob?.getDirectURL()}
            alt={item.title}
            className="w-full h-full object-cover transition-transform group-hover:scale-105"
          />
        )}

        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

        {/* Type badge */}
        <div className="absolute top-2 left-2">
          {item.mediaType === "video" ? (
            <Video className="h-4 w-4 text-foreground drop-shadow" />
          ) : (
            <ImageIcon className="h-4 w-4 text-foreground drop-shadow" />
          )}
        </div>

        {/* Delete button */}
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button
                type="button"
                data-ocid={`profile.gallery.delete_button.${index + 1}`}
                className="rounded-lg p-1.5 bg-black/50 hover:bg-destructive/80 text-foreground transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent
              className="border-border bg-card"
              data-ocid="profile.delete.dialog"
            >
              <AlertDialogHeader>
                <AlertDialogTitle className="text-foreground">
                  Delete Media
                </AlertDialogTitle>
                <AlertDialogDescription className="text-muted-foreground">
                  This will permanently delete "{item.title}" from your gallery.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel
                  className="border-border"
                  data-ocid="profile.delete.cancel_button"
                >
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => onDelete(item.title)}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/80"
                  data-ocid="profile.delete.confirm_button"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* Card Info */}
      <div className="p-3">
        <p className="text-sm font-medium text-foreground truncate mb-1">
          {item.title}
        </p>
        <div className="flex items-center justify-between">
          <Badge
            variant="outline"
            className="text-xs flex items-center gap-1"
            style={{
              borderColor: "oklch(0.55 0.18 145 / 0.3)",
              color: "oklch(0.65 0.12 145)",
            }}
          >
            <ToolIcon className="h-3 w-3" />
            {tool.label}
          </Badge>
          <span className="text-xs text-muted-foreground">{date}</span>
        </div>
      </div>
    </motion.div>
  );
}

export function Profile() {
  const navigate = useNavigate();
  const { identity } = useInternetIdentity();
  const { data: profile, isLoading: profileLoading } = useUserProfile();
  const { data: gallery, isLoading: galleryLoading } = useGallery();
  const { mutateAsync: saveProfile, isPending: isSaving } = useSaveProfile();
  const { mutateAsync: deleteMediaItem } = useDeleteMediaItem();

  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");

  // Redirect if not logged in
  useEffect(() => {
    if (!identity) {
      navigate({ to: "/" });
    }
  }, [identity, navigate]);

  // Populate form from profile
  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || "");
      setBio(profile.bio || "");
    }
  }, [profile]);

  if (!identity) return null;

  const principal = identity.getPrincipal().toString();
  const initials = principal.slice(0, 2).toUpperCase();
  const shortPrincipal = `${principal.slice(0, 8)}...${principal.slice(-4)}`;

  const handleSaveProfile = async () => {
    try {
      await saveProfile({
        displayName: displayName || shortPrincipal,
        bio,
        avatarUrl: "",
      });
      setIsEditing(false);
      toast.success("Profile saved!");
    } catch {
      toast.error("Failed to save profile");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteMediaItem(id);
      toast.success("Deleted from gallery");
    } catch {
      toast.error("Failed to delete");
    }
  };

  return (
    <div className="container mx-auto px-4 md:px-6 py-8 pt-24 space-y-8">
      {/* Profile Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="gradient-card rounded-xl border border-border p-6 md:p-8"
        data-ocid="profile.section"
      >
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          {/* Avatar */}
          <Avatar className="h-20 w-20 border-2 border-primary glow-green shrink-0">
            <AvatarFallback
              className="text-2xl font-display font-bold"
              style={{
                backgroundColor: "oklch(0.18 0.05 145)",
                color: "oklch(0.75 0.18 145)",
              }}
            >
              {initials}
            </AvatarFallback>
          </Avatar>

          {/* Profile Info */}
          <div className="flex-1 min-w-0">
            {isEditing ? (
              <div className="space-y-3">
                <Input
                  data-ocid="profile.name.input"
                  placeholder="Your display name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="border-border bg-input text-foreground max-w-sm"
                />
                <Textarea
                  data-ocid="profile.bio.textarea"
                  placeholder="Tell the world about yourself..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="resize-none border-border bg-input text-foreground max-w-sm"
                  rows={2}
                />
                <div className="flex gap-2">
                  <Button
                    onClick={handleSaveProfile}
                    disabled={isSaving}
                    size="sm"
                    className="font-medium"
                    style={{
                      backgroundColor: "oklch(0.55 0.18 145)",
                      color: "oklch(0.98 0 0)",
                    }}
                    data-ocid="profile.save_button"
                  >
                    {isSaving ? (
                      <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="mr-2 h-3.5 w-3.5" />
                    )}
                    Save Profile
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsEditing(false)}
                    className="border-border"
                    data-ocid="profile.cancel_button"
                  >
                    <X className="mr-2 h-3.5 w-3.5" />
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {profileLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-40" />
                    <Skeleton className="h-4 w-64" />
                  </div>
                ) : (
                  <>
                    <h2 className="font-display text-2xl font-bold text-foreground">
                      {profile?.displayName || shortPrincipal}
                    </h2>
                    <p className="text-muted-foreground mt-1 text-sm">
                      {profile?.bio || "No bio yet. Click Edit to add one."}
                    </p>
                    <p className="text-xs text-muted-foreground/60 mt-2 font-mono">
                      {shortPrincipal}
                    </p>
                  </>
                )}
              </>
            )}
          </div>

          {!isEditing && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(true)}
              className="border-border hover:border-primary/50 shrink-0"
              data-ocid="profile.edit_button"
            >
              <Edit3 className="mr-2 h-3.5 w-3.5" />
              Edit Profile
            </Button>
          )}
        </div>

        {/* Stats */}
        <div className="mt-6 flex gap-6 border-t border-border pt-6">
          <div className="text-center">
            <p
              className="text-2xl font-display font-bold"
              style={{ color: "oklch(0.65 0.18 145)" }}
            >
              {gallery?.length || 0}
            </p>
            <p className="text-xs text-muted-foreground">Media Items</p>
          </div>
          <div className="text-center">
            <p
              className="text-2xl font-display font-bold"
              style={{ color: "oklch(0.65 0.18 145)" }}
            >
              {gallery?.filter((i) => i.mediaType === "photo").length || 0}
            </p>
            <p className="text-xs text-muted-foreground">Photos</p>
          </div>
          <div className="text-center">
            <p
              className="text-2xl font-display font-bold"
              style={{ color: "oklch(0.65 0.18 145)" }}
            >
              {gallery?.filter((i) => i.mediaType === "video").length || 0}
            </p>
            <p className="text-xs text-muted-foreground">Videos</p>
          </div>
        </div>
      </motion.div>

      {/* Gallery */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-2xl font-bold text-foreground">
            My Gallery
          </h2>
          <Badge
            variant="outline"
            style={{
              borderColor: "oklch(0.55 0.18 145 / 0.3)",
              color: "oklch(0.65 0.12 145)",
            }}
          >
            {gallery?.length || 0} items
          </Badge>
        </div>

        {galleryLoading ? (
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
            data-ocid="profile.gallery.loading_state"
          >
            {Array.from({ length: 6 }, (_, i) => i).map((i) => (
              <Skeleton key={`sk-${i}`} className="aspect-video rounded-xl" />
            ))}
          </div>
        ) : gallery && gallery.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {gallery.map((item, i) => (
              <GalleryCard
                key={item.title || String(Number(item.created))}
                item={item}
                index={i}
                onDelete={handleDelete}
              />
            ))}
          </div>
        ) : (
          <div
            className="flex flex-col items-center justify-center py-20 rounded-xl border border-dashed border-border"
            data-ocid="profile.gallery.empty_state"
          >
            <div
              className="rounded-full p-5 mb-4"
              style={{ backgroundColor: "oklch(0.14 0.02 145)" }}
            >
              <Film
                className="h-10 w-10"
                style={{ color: "oklch(0.45 0.1 145)" }}
              />
            </div>
            <h3 className="font-display text-lg font-semibold text-foreground mb-2">
              Your gallery is empty
            </h3>
            <p className="text-sm text-muted-foreground text-center max-w-xs">
              Start creating with AI Studio tools — your generated images and
              videos will appear here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
