export interface UserAccount {
  id: string;
  email: string;
  name: string;
  role: "owner" | "admin";
  passwordHash: string;
  workspace: {
    id: string;
    name: string;
    plan: "starter" | "pro" | "enterprise";
    defaultBankAccount: string;
  };
}

export const ACCOUNTS: UserAccount[] = [
  {
    id: "usr_01J9ALEX8812",
    email: "alex@pulsepay.io",
    name: "Alex Rivera",
    role: "owner",
    passwordHash: "demo1234",
    workspace: {
      id: "ws_pulsepay_treasury",
      name: "PulsePay Treasury",
      plan: "pro",
      defaultBankAccount: "Mercury Checking ·••• 4821",
    },
  },
  {
    id: "usr_01J9SARA9401",
    email: "sarah@acme-corp.io",
    name: "Sarah Chen",
    role: "admin",
    passwordHash: "demo1234",
    workspace: {
      id: "ws_acme_treasury",
      name: "Acme Corp Treasury",
      plan: "enterprise",
      defaultBankAccount: "JPMorgan Commercial ·••• 9034",
    },
  },
  {
    id: "usr_01J9MARC7730",
    email: "marcus@northstar-ops.io",
    name: "Marcus Vance",
    role: "admin",
    passwordHash: "demo1234",
    workspace: {
      id: "ws_northstar_ops",
      name: "Northstar Logistics",
      plan: "pro",
      defaultBankAccount: "Silicon Valley Commercial ·••• 3104",
    },
  },
  {
    id: "usr_01J9ELEN6519",
    email: "elena@meridian-health.io",
    name: "Elena Rostova",
    role: "owner",
    passwordHash: "demo1234",
    workspace: {
      id: "ws_meridian_fin",
      name: "Meridian Health Billing",
      plan: "enterprise",
      defaultBankAccount: "First Republic Treasury ·••• 6620",
    },
  },
];

export function findUserByEmail(rawEmail: string): UserAccount | null {
  const normalized = rawEmail.trim().toLowerCase();
  return ACCOUNTS.find((account) => account.email === normalized) ?? null;
}

export function findUserById(id: string | undefined | null): UserAccount | null {
  if (!id) return null;
  return ACCOUNTS.find((account) => account.id === id) ?? null;
}

export function resolveRequestUser(cookieUserId?: string | null): UserAccount {
  return findUserById(cookieUserId) ?? ACCOUNTS[0];
}
