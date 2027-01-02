/**
 * "In the Media" types and helpers. The mentions themselves come from the
 * backend and are managed in the admin panel under Press Mentions.
 */

export type MediaType = "article" | "podcast" | "magazine" | "video" | "award";

export interface MediaItem {
  id: string;
  type: MediaType;
  title: string;
  publication: string;
  /** ISO date (YYYY-MM-DD) — used for sorting and the year filter. */
  date: string;
  /** Absolute URL; links open in a new tab. */
  url: string;
  /** Thumbnail; any image path works (public/ folder or remote URL). */
  image: string;
  excerpt: string;
  /** Highlighted above the grid. */
  featured?: boolean;
  /** YouTube id — enables the inline podcast/video embed. */
  youtubeId?: string;
}

/** Badge label, icon and CTA wording per media type. */
export const MEDIA_TYPE_META: Record<MediaType, { label: string; icon: string; cta: string }> = {
  article: { label: "Article", icon: "article", cta: "Read Article" },
  podcast: { label: "Podcast", icon: "podcasts", cta: "Listen Now" },
  magazine: { label: "Magazine", icon: "auto_stories", cta: "View Issue" },
  video: { label: "Video / TV", icon: "play_circle", cta: "Watch Now" },
  award: { label: "Award", icon: "emoji_events", cta: "View Recognition" },
};

/** Filter pills, in display order. */
export const MEDIA_TYPE_FILTERS: { value: MediaType | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "article", label: "Articles" },
  { value: "podcast", label: "Podcasts" },
  { value: "magazine", label: "Magazines" },
  { value: "video", label: "Video / TV" },
  { value: "award", label: "Awards" },
];

/** Newest first — the default order on the page. */
export function sortByDateDesc(items: MediaItem[]): MediaItem[] {
  return [...items].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

/** Distinct years present in the data, newest first. */
export function mediaYears(items: MediaItem[]): string[] {
  return [...new Set(items.map((item) => item.date.slice(0, 4)))].sort((a, b) => Number(b) - Number(a));
}

export function formatMediaDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
