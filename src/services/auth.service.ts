import { api, clearAuthSession, getToken, setToken } from "@/lib/api/client";
import type { LoginRequest, LoginResponse, User } from "@/types/login";
import { resetNurseryTheme } from "@/lib/theme";

const USER_KEY = "nursery_user";

function getStoredUser(): User | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

function setStoredUser(user: User | null) {
  if (typeof window === "undefined") return;
  if (user) window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  else window.localStorage.removeItem(USER_KEY);
}

export const authService = {
  async login(data: LoginRequest): Promise<User> {
    let res: LoginResponse;

      res = await api.post<LoginResponse>("/staff/login", {
        email: data.email,
        password: data.password,
      });

    if (!res?.token || !res?.user) {
      throw new Error(res?.message || "Invalid login response");
    }

    setToken(res.token);
    setStoredUser(res.user);
    return res.user;
  },

  async getCurrentUser(): Promise<User> {

    const token = getToken();
    const storedUser = getStoredUser();
    if (!token || !storedUser) {
      clearAuthSession();
      throw new Error("Not authenticated");
    }

    return storedUser;
  },

  isLoggedIn(): boolean {
    return getToken() !== null && getStoredUser() !== null;
  },

  async logout(): Promise<void> {
    clearAuthSession();
    resetNurseryTheme();
  },
};
