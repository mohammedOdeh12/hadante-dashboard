"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import NextImage from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Globe, Info, Lock, Mail, PhoneCall, Unlock } from "lucide-react";
import type { Dictionary } from "@/i18n/ar";
import { useLanguage } from "@/i18n/LanguageProvider";
import { ApiError } from "@/lib/api/client";
import { SUPPORT_PHONE } from "@/lib/constants";
import { authService } from "@/services/auth.service";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const subscribe = () => () => {};

type ErrorKey = keyof Dictionary["auth"]["errors"];

export function LoginView() {
  const { t, toggleLanguage } = useLanguage();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHint, setShowForgotHint] = useState(false);
  const [errors, setErrors] = useState<{
    email?: ErrorKey;
    password?: ErrorKey;
    form?: ErrorKey;
    formMessage?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);

  const isArabic = /[\u0600-\u06FF]/.test(t.auth.forgotPassword);

  const loggedIn = useSyncExternalStore(subscribe, () => authService.isLoggedIn(), () => false);

  useEffect(() => {
    if (loggedIn) {
      router.replace("/dashboard");
    }
  }, [loggedIn, router]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const cleanEmail = email.trim().toLowerCase();
    const newErrors: typeof errors = {};
    if (!cleanEmail) newErrors.email = "emailRequired";
    else if (!EMAIL_REGEX.test(cleanEmail)) newErrors.email = "emailInvalid";
    if (!password) newErrors.password = "passwordRequired";
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSubmitting(true);
    try {
      await authService.login({ email: cleanEmail, password });
      setEmail("");
      setPassword("");
      setShowPassword(false);
      setShowForgotHint(false);
      setErrors({});
      setSubmitting(false);
      router.replace("/dashboard");
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 400)) {
        setErrors({ form: "invalidCredentials" });
      } else if (err instanceof ApiError && err.status === 403) {
        setErrors({ formMessage: err.message });
      } else {
        setErrors({ form: "generic" });
      }
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center bg-page px-4 py-8">
      <NextImage
        src="/hadante-logo.png"
        alt={t.appName}
        width={420}
        height={150}
        priority
        className="mb-8 h-auto w-64 sm:w-80"
      />

      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-line bg-white shadow-lg">
        <form onSubmit={handleSubmit} autoComplete="off" noValidate className="space-y-5 p-8">
          <div className="text-center">
            <h1 className="text-3xl font-bold">{t.auth.title}</h1>
            <p className="mt-2 text-muted">{t.auth.subtitle}</p>
          </div>

          {/* Email */}
          <div>
            <label htmlFor="email" className="mb-2 block font-bold">
              {t.auth.emailLabel}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute inset-y-0 inset-s-4 my-auto size-5 text-muted" />
              <input
                id="email"
                name="nursery_staff_email"
                type="email"
                inputMode="email"
                autoComplete="off"
                readOnly
                onFocus={(e) => e.currentTarget.removeAttribute("readOnly")}
                dir="ltr"
                placeholder={t.auth.emailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!errors.email}
                className="h-14 w-full rounded-xl border border-line bg-page text-left outline-none focus:border-brand ltr:pl-12 ltr:pr-4 rtl:pl-4 rtl:pr-12"
              />
            </div>
            {errors.email && <p className="mt-1 text-sm text-absent">{t.auth.errors[errors.email]}</p>}
          </div>

          {/* Password */}
          <div>
            <label htmlFor="password" className="mb-2 block font-bold">
              {t.auth.passwordLabel}
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute inset-y-0 inset-s-3 z-10 my-auto flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-white hover:text-brand active:scale-95"
              >
                {showPassword ? (
                  <Unlock className="size-5 text-brand" />
                ) : (
                  <Lock className="size-5" />
                )}
              </button>
              <input
                id="password"
                name="nursery_staff_password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                readOnly
                onFocus={(e) => e.currentTarget.removeAttribute("readOnly")}
                dir="ltr"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={!!errors.password}
                className="h-14 w-full rounded-xl border border-line bg-page text-left outline-none focus:border-brand ltr:pl-12 ltr:pr-4 rtl:pl-4 rtl:pr-12"
              />
            </div>
            {errors.password && <p className="mt-1 text-sm text-absent">{t.auth.errors[errors.password]}</p>}
          </div>

          {/* Forgot password + Hint */}
          <div className="space-y-2.5">
            <div className="flex justify-start">
              <button
                type="button"
                onClick={() => setShowForgotHint((prev) => !prev)}
                className="font-bold text-brand hover:underline"
              >
                {t.auth.forgotPassword}
              </button>
            </div>

            {showForgotHint && (
              <div className="flex items-start gap-2.5 rounded-xl border border-brand/20 bg-brand/5 p-3 text-xs leading-relaxed text-ink">
                <Info className="mt-0.5 size-4 shrink-0 text-brand" />
                <p>
                  {isArabic ? (
                    <>
                      يرجى التواصل مع الدعم الفني على الرقم{" "}
                      <a
                        href={`tel:${SUPPORT_PHONE}`}
                        dir="ltr"
                        className="font-bold text-brand underline"
                      >
                        {SUPPORT_PHONE}
                      </a>{" "}
                      لتعديل بيانات الدخول.
                    </>
                  ) : (
                    <>
                      Please contact technical support at{" "}
                      <a
                        href={`tel:${SUPPORT_PHONE}`}
                        dir="ltr"
                        className="font-bold text-brand underline"
                      >
                        {SUPPORT_PHONE}
                      </a>{" "}
                      to update your account credentials.
                    </>
                  )}
                </p>
              </div>
            )}
          </div>

          {(errors.form || errors.formMessage) && (
            <p className="rounded-lg bg-red-50 p-3 text-center text-sm text-absent">
              {errors.formMessage ?? (errors.form ? t.auth.errors[errors.form] : "")}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-brand text-lg font-bold text-white shadow-lg transition-colors hover:bg-brand-dark disabled:opacity-70"
          >
            <span>{submitting ? t.auth.submitting : t.auth.submit}</span>
            <ArrowRight className="size-5 rtl:rotate-180" />
          </button>
        </form>

        <div className="space-y-4 border-t border-line bg-page p-6 text-center">
          <p className="flex items-center justify-center gap-2 text-lg font-bold text-brand">
            <PhoneCall className="size-5" />
            {t.auth.support}
          </p>
          <a
            href={`tel:${SUPPORT_PHONE}`}
            dir="ltr"
            className="block text-lg font-bold tracking-wider text-ink"
          >
            {SUPPORT_PHONE}
          </a>
          <hr className="mx-auto w-1/2 border-line" />
          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex items-center gap-2 font-semibold text-muted hover:text-ink"
          >
            <Globe className="size-5" />
            <span>{t.common.switchLanguage}</span>
          </button>
        </div>
      </div>

      <p className="mt-8 text-sm text-muted">
        © 2026 {t.auth.rightsReserved}
      </p>
    </div>
  );
}