"use client";

import { useEffect, useState } from "react";
import NextImage from "next/image";
import { Film, ImageOff, Loader2, Play } from "lucide-react";
import type { ChildMediaType } from "@/types";

interface MediaPreviewProps {
  url: string;
  type: ChildMediaType;
  alt: string;
  mode?: "card" | "lightbox";
  className?: string;
}

export function MediaPreview({
  url,
  type,
  alt,
  mode = "card",
  className = "",
}: MediaPreviewProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [ngrokBlob, setNgrokBlob] = useState<{ source: string; blob: string } | null>(
    null
  );

  const isLocalBlob = url.startsWith("blob:") || url.startsWith("data:");
  const isNgrok = Boolean(url && !isLocalBlob && url.includes("ngrok"));

  useEffect(() => {
    if (!url || !isNgrok) return;

    let active = true;
    let objectUrl: string | null = null;

    fetch(url, {
      headers: { "ngrok-skip-browser-warning": "true" },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load media");
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setNgrokBlob({ source: url, blob: objectUrl });
      })
      .catch(() => {
        if (active) setFailedUrl(url);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url, isNgrok]);

  const resolvedSrc = !url
    ? null
    : isNgrok
      ? ngrokBlob?.source === url
        ? ngrokBlob.blob
        : null
      : url;

  const hasError = !url || failedUrl === url;

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-page text-muted ${className}`}
      >
        {type === "video" ? (
          <Film className="size-8 opacity-50" />
        ) : (
          <ImageOff className="size-8 opacity-50" />
        )}
      </div>
    );
  }

  if (!resolvedSrc) {
    return (
      <div
        className={`flex items-center justify-center bg-page text-primary ${className}`}
      >
        <Loader2 className="size-6 animate-spin" />
      </div>
    );
  }

  if (type === "video") {
    if (mode === "lightbox") {
      return (
        <video
          key={resolvedSrc}
          src={resolvedSrc}
          controls
          playsInline
          onError={() => setFailedUrl(url)}
          className={`max-h-[70vh] w-full rounded-xl bg-black object-contain ${className}`}
        />
      );
    }

    return (
      <div className={`relative overflow-hidden bg-slate-900 ${className}`}>
        <video
          src={resolvedSrc}
          muted
          playsInline
          preload="metadata"
          onError={() => setFailedUrl(url)}
          className="h-full w-full object-cover opacity-90"
        />
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
          <span className="flex size-12 items-center justify-center rounded-full bg-white/90 text-primary shadow-md backdrop-blur-xs">
            <Play className="ms-0.5 size-5 fill-current" />
          </span>
        </span>
      </div>
    );
  }

  if (mode === "lightbox") {
    return (
      <div className={`relative flex max-h-[70vh] w-full items-center justify-center bg-black/5 ${className}`}>
        <NextImage
          src={resolvedSrc}
          alt={alt}
          width={1200}
          height={900}
          unoptimized
          onError={() => setFailedUrl(url)}
          className="max-h-[70vh] w-auto rounded-xl object-contain"
        />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-page ${className}`}>
      <NextImage
        src={resolvedSrc}
        alt={alt}
        fill
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        unoptimized
        onError={() => setFailedUrl(url)}
        className="object-cover transition-transform duration-300 group-hover:scale-105"
      />
    </div>
  );
}
