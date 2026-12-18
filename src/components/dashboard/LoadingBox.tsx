"use client";

import { useLanguage } from "@/i18n/LanguageProvider";

export function LoadingBox({ error, onRetry }: { error?: Error | null; onRetry?: () => void }) {
  const { t } = useLanguage();
  return (
    <div className="flex h-full min-h-40 flex-col items-center justify-center gap-3 text-sm text-muted">
      {error ? (
        <>
          <p>{t.common.error}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="rounded-lg bg-primary px-4 py-2 font-semibold text-white"
            >
              {t.common.retry}
            </button>
          )}
        </>
      ) : (
        <p className="animate-pulse">{t.common.loading}</p>
      )}
    </div>
  );
}