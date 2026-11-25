export interface BillingProfile {
  plan: "starter" | "pro" | "enterprise";
  currency: "USD" | "EUR";
  taxConfig: {
    region: string;
    vatExempt: boolean;
  };
}

export interface Workspace {
  id: string;
  name: string;
  accountType: "self-serve" | "enterprise-invoice";
  /**
   * Self-serve accounts store Stripe tax & plan details here.
   * Offline-invoiced enterprise accounts billed via PO have no Stripe billingProfile.
   */
  billingProfile: BillingProfile | null;
}

export interface UserAccount {
  id: string;
  email: string;
  name: string;
  role: "owner" | "admin" | "member";
  passwordHash: string;
  workspace: Workspace;
}

const ACCOUNTS: UserAccount[] = [
  {
    id: "usr_01J9ALEX8812",
    email: "alex@pulsepay.io",
    name: "Alex Rivera",
    role: "owner",
    passwordHash: "demo1234",
    workspace: {
      id: "ws_pulsepay_ops",
      name: "PulsePay Operations",
      accountType: "self-serve",
      billingProfile: {
        plan: "pro",
        currency: "USD",
        taxConfig: {
          region: "us-east",
          vatExempt: false,
        },
      },
    },
  },
  {
    id: "usr_01J9MARC4410",
    email: "marcus@northstar.io",
    name: "Marcus Lindholm",
    role: "admin",
    passwordHash: "demo1234",
    workspace: {
      id: "ws_northstar_eu",
      name: "Northstar Logistics",
      accountType: "self-serve",
      billingProfile: {
        plan: "starter",
        currency: "EUR",
        taxConfig: {
          region: "eu-west",
          vatExempt: true,
        },
      },
    },
  },
  {
    id: "usr_01J9SARA9401",
    email: "sarah@acme-corp.io",
    name: "Sarah Chen",
    role: "admin",
    passwordHash: "demo1234",
    workspace: {
      id: "ws_acme_global",
      name: "Acme Corp Global",
      accountType: "enterprise-invoice",
      billingProfile: null,
    },
  },
];

export function findUserByEmail(rawEmail: string): UserAccount | null {
  const normalized = rawEmail.trim().toLowerCase();
  return ACCOUNTS.find((account) => account.email === normalized) ?? null;
}
