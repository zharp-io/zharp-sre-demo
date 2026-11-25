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

const ACCOUNTS: UserAccount[] = [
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
];

export function findUserByEmail(rawEmail: string): UserAccount | null {
  const normalized = rawEmail.trim().toLowerCase();
  return ACCOUNTS.find((account) => account.email === normalized) ?? null;
}
