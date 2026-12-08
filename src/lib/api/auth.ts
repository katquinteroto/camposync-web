import { authCopy } from "@/lib/copy/auth";
import { apiRequest } from "./client";
import { updateSession } from "./session";
import type { LoginBody, RegisterBody } from "@/lib/auth-form";

export type LoginResponse = {
  access_token: string;
  token_type: "bearer";
  expires_in: number;
  user_id: string;
  profile_id: string;
  farm_id: string;
  role: string;
  permissions: string[];
};

export type RegisteredProfile = {
  id: string;
  auth_user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  is_active: boolean;
};

export function login(body: LoginBody): Promise<LoginResponse> {
  return apiRequest<LoginResponse>({
    path: "auth/login",
    method: "POST",
    body,
    includeAuth: false,
    includeFarmId: false,
  });
}

export function registerUser(body: RegisterBody): Promise<RegisteredProfile> {
  return apiRequest<RegisteredProfile>({
    path: "governance/users",
    method: "POST",
    body,
    includeAuth: true,
    includeFarmId: true,
  });
}

export function storeLogin(response: LoginResponse): void {
  const accessToken = response.access_token?.trim() ?? "";
  const farmId = response.farm_id?.trim() ?? "";
  if (!accessToken || !farmId) throw new Error(authCopy.loginIncomplete);
  updateSession({ accessToken, farmId });
}
