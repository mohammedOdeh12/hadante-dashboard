const rawApiUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(/\/+$/, "");

export const config = {
  apiUrl: rawApiUrl,
  baseUrl: rawApiUrl.replace(/\/api$/, ""),
} as const;