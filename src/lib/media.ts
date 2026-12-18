import { config } from "@/lib/config";
import type { NurseryLogo } from "@/types/login";

export function getNurseryLogoUrl(logo: NurseryLogo | string | null | undefined): string | null {
  if (!logo) return null;

  const rawPath =
    typeof logo === "string"
      ? logo
      : logo.file_url || logo.url || logo.file_path || logo.path;

  if (!rawPath) return null;

  if (rawPath.startsWith("http://") || rawPath.startsWith("https://")) {
    return rawPath;
  }

  const serverRoot = config.baseUrl.replace(/\/api\/?$/, "");
  const cleanPath = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
  return `${serverRoot}${cleanPath}`;
}