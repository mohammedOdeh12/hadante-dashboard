export interface LoginRequest {
  email: string;
  password: string;
}

export interface NurseryLogo {
  id?: number;
  file_name?: string;
  file_url?: string;
  file_type?: string;
  url?: string;
  file_path?: string;
  path?: string;
}

export interface NurserySummary {
  id: number;
  name: string;
  main_color: string | null;
  logo: NurseryLogo | null;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: "Admin" | "Teacher" | string;
  nursery: NurserySummary | null;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  token: string;
  user: User;
}