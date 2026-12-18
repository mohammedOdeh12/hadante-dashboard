"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AlertCircle, Eye, EyeOff, Pencil, UserPlus, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { parentsService } from "@/services/parents.service";
import { SelectDropdown, type SelectOption } from "@/components/ui/SelectDropdown";
import type { Parent } from "@/types";

interface ParentFormModalProps {
  open: boolean;
  parent: Parent | null;
  onClose: () => void;
  onSaved: () => void;
}

export function ParentFormModal({
  open,
  parent,
  onClose,
  onSaved,
}: ParentFormModalProps) {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";
  const isEdit = Boolean(parent);

  const [firstName, setFirstName] = useState(parent?.firstName ?? "");
  const [lastName, setLastName] = useState(parent?.lastName ?? "");
  const [phone, setPhone] = useState(parent?.phone ?? "");
  const [email, setEmail] = useState(parent?.email ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isActive, setIsActive] = useState<string>(
    parent ? (parent.isActive ? "true" : "false") : "true"
  );

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const statusOptions = useMemo<SelectOption[]>(
    () => [
      { value: "true", label: isArabic ? "نشط" : "Active", dotClass: "bg-present" },
      { value: "false", label: isArabic ? "موقوف" : "Inactive", dotClass: "bg-gray-400" },
    ],
    [isArabic]
  );

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !submitting) onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);

    if (!firstName.trim() || !lastName.trim()) {
      setErrorMessage(
        isArabic ? "يرجى إدخال الاسم الأول واسم العائلة" : "Please enter first and last name"
      );
      return;
    }

    if (!phone.trim()) {
      setErrorMessage(
        isArabic ? "رقم الهاتف مطلوب لإنشاء حساب ولي الأمر" : "Phone number is required"
      );
      return;
    }

    if (!isEdit && !password.trim()) {
      setErrorMessage(
        isArabic ? "كلمة المرور مطلوبة لحساب ولي الأمر" : "Password is required"
      );
      return;
    }

    if (password.trim() && password.trim().length < 6) {
      setErrorMessage(
        isArabic
          ? "كلمة المرور يجب أن تتكون من 6 خانات على الأقل"
          : "Password must be at least 6 characters"
      );
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit && parent) {
        await parentsService.update(parent.id, {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          isActive: isActive === "true",
          password: password.trim() || undefined,
        });
      } else {
        await parentsService.create({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          password: password.trim(),
        });
      }
      onSaved();
    } catch (err) {
      setErrorMessage(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "حدث خطأ أثناء حفظ بيانات ولي الأمر"
            : "Failed to save parent details"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="parent-modal-title"
      className="fixed inset-0 z-100 flex items-center justify-center p-4"
    >
      <div
        onClick={() => !submitting && onClose()}
        aria-hidden="true"
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity duration-200"
      />

      <div className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
              {isEdit ? <Pencil className="size-5" /> : <UserPlus className="size-5" />}
            </span>
            <div>
              <h2 id="parent-modal-title" className="text-xl font-bold text-ink">
                {isEdit
                  ? isArabic
                    ? "تعديل بيانات ولي الأمر"
                    : "Edit Parent"
                  : isArabic
                    ? "إضافة ولي أمر جديد"
                    : "Add New Parent"}
              </h2>
              <p className="text-xs text-muted">
                {isEdit
                  ? isArabic
                    ? "تحديث معلومات التواصل أو حالة الحساب أو كلمة المرور"
                    : "Update contact details, account status, or password"
                  : isArabic
                    ? "إنشاء حساب ولي أمر لتسجيل الدخول إلى تطبيق الأهل"
                    : "Create a parent account for the mobile app"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close"
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-page hover:text-ink disabled:opacity-50"
          >
            <X className="size-5" />
          </button>
        </div>

        {errorMessage && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-absent/30 bg-red-50 p-3.5 text-sm text-absent">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "الاسم الأول *" : "First Name *"}
              </label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder={isArabic ? "مثال: خالد" : "e.g. Khaled"}
                className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "اسم العائلة *" : "Last Name *"}
              </label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder={isArabic ? "مثال: العبدالله" : "e.g. Al-Abdullah"}
                className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "رقم الهاتف *" : "Phone Number *"}
              </label>
              <input
                type="tel"
                required
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0790000000"
                className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "البريد الإلكتروني (اختياري)" : "Email (Optional)"}
              </label>
              <input
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="parent@example.com"
                className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
              />
            </div>
          </div>

          <div className={isEdit ? "grid gap-4 sm:grid-cols-2" : ""}>
            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isEdit
                  ? isArabic
                    ? "كلمة مرور جديدة (اختياري)"
                    : "New Password (Optional)"
                  : isArabic
                    ? "كلمة المرور *"
                    : "Password *"}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required={!isEdit}
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    isEdit
                      ? isArabic
                        ? "اتركه فارغاً للإبقاء على الحالية"
                        : "Leave blank to keep current"
                      : "••••••"
                  }
                  className="h-11 w-full rounded-xl border border-line bg-page pe-10 ps-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 inset-e-2.5 flex items-center text-muted hover:text-ink"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            {isEdit && (
              <div>
                <label className="mb-1.5 block text-sm font-bold text-ink">
                  {isArabic ? "حالة الحساب" : "Account Status"}
                </label>
                <SelectDropdown
                  value={isActive}
                  options={statusOptions}
                  onChange={setIsActive}
                />
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-11 rounded-xl border border-line bg-white px-5 text-sm font-semibold text-ink transition-colors hover:bg-page disabled:opacity-50"
            >
              {isArabic ? "إلغاء" : "Cancel"}
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="h-11 rounded-xl bg-primary px-6 text-sm font-bold text-white shadow-sm transition-all hover:bg-primary/90 active:scale-95 disabled:opacity-60"
            >
              {submitting
                ? isArabic
                  ? "جارٍ الحفظ..."
                  : "Saving..."
                : isEdit
                  ? isArabic
                    ? "حفظ التعديلات"
                    : "Save Changes"
                  : isArabic
                    ? "إضافة ولي الأمر"
                    : "Add Parent"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
