import type { Metadata } from "next";
import { LoginView } from "@/components/auth/LoginView";

export const metadata: Metadata = { title: "تسجيل الدخول | Log in" };

export default function LoginPage() {
  return <LoginView />;
}