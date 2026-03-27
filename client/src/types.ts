export type Status = "APPLIED" | "INTERVIEW" | "OFFER" | "REJECTED" | "WITHDRAWN";

export type User = {
  id: string;
  name: string;
  email: string;
};

export type Application = {
  id: string;
  company: string;
  role: string;
  status: Status;
  platform?: string | null;
  appliedAt: string;
  followUpAt?: string | null;
  firstContactAt?: string | null;
  notes?: string | null;
  link?: string | null;
};

export type DashboardStats = {
  total: number;
  inProgress: number;
  interviews: number;
  offers: number;
  responseRate: number;
  avgResponseDays: number | null;
  monthly: Array<{ month: string; count: number }>;
  platformResponses: Array<{ platform: string; count: number }>;
};
