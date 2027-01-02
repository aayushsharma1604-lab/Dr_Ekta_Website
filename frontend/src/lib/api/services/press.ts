import { publicApi } from "../client";
import { PUBLIC_API } from "@/lib/config";
import type { PagedResponse } from "../types";

/** GET /api/public/press-mentions/?page&limit — published mentions, newest first */
export interface PressMention {
  _id: string;
  type: "article" | "podcast" | "magazine" | "video" | "award";
  title: string;
  publication: string;
  date: string;
  url: string;
  excerpt?: string;
  featured?: boolean;
  image?: { url?: string; optimizedUrl?: string } | null;
}

export function getPressMentions(params?: { page?: number; limit?: number }): Promise<PagedResponse<PressMention>> {
  return publicApi.get<PagedResponse<PressMention>>("/press-mentions/", {
    params: params as Record<string, unknown>,
  });
}

/** Download address of the media kit uploaded in the admin panel */
export const MEDIA_KIT_URL = `${PUBLIC_API}/media-kit`;

export function getMediaKitInfo(): Promise<{ exists: boolean }> {
  return publicApi.get<{ exists: boolean }>("/media-kit/info");
}
