export type UserRole = "superadmin" | "portfolio_owner" | "editor";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  is_superuser: boolean;
  token_version?: number;
  last_login_at?: string | null;
  created_at: string;
}

export interface PortfolioSummary {
  id: string;
  slug: string;
  title: string;
  is_default: boolean;
  is_suspended?: boolean;
  custom_domain?: string | null;
  draft_version: number;
}

export interface UserProfileSummary {
  id: string;
  headline?: string | null;
  avatar_url?: string | null;
  avatar_media_id?: string | null;
  cv_url?: string | null;
  cv_media_id?: string | null;
  cv_filename?: string | null;
  job_availability?: string | null;
}

export interface AdminUserDetail {
  user: User;
  portfolio: PortfolioSummary | null;
  profile?: UserProfileSummary | null;
}

export interface AuthState {
  user: User | null;
  portfolio: PortfolioSummary | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}
