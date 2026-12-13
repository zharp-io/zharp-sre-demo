type Attributes = Record<string, unknown>;

async function getZharp() {
  if (!process.env.ZHARP_KEY) return null;
  try {
    const mod = await import("@zharp/node");
    return mod.Zharp;
  } catch {
    return null;
  }
}

export async function logInfo(message: string, attributes?: Attributes) {
  console.info(`[PulsePay] ${message}`, attributes ?? "");
  const zharp = await getZharp();
  zharp?.log.info(message, attributes);
}

export async function logWarn(message: string, attributes?: Attributes) {
  console.warn(`[PulsePay] ${message}`, attributes ?? "");
  const zharp = await getZharp();
  zharp?.log.warn(message, attributes);
}

export async function logError(message: string, attributes?: Attributes) {
  console.error(`[PulsePay] ${message}`, attributes ?? "");
  const zharp = await getZharp();
  zharp?.log.error(message, attributes);
}

export async function captureServerError(error: unknown, attributes?: Attributes) {
  const err = error instanceof Error ? error : new Error(String(error));
  console.error(`[PulsePay] ${err.name}: ${err.message}`, attributes ?? "");
  const zharp = await getZharp();
  zharp?.captureError(err, attributes);
}

export async function setServerUser(user: { id: string; email: string; name?: string }) {
  const zharp = await getZharp();
  zharp?.setUser(user);
}

export async function setServerTag(
  key: string,
  value: string | number | boolean | null | undefined
) {
  const zharp = await getZharp();
  zharp?.setTag(key, value);
}

export async function setServerRequestContext(
  account: {
    id: string;
    email: string;
    name: string;
    role: string;
    workspace: { id: string; name: string; plan: string };
  },
  extraTags?: Record<string, string | number | boolean | null | undefined>
) {
  const zharp = await getZharp();
  if (!zharp) return;
  zharp.setUser({
    id: account.id,
    email: account.email,
    name: account.name,
  });
  zharp.setTag("workspace.id", account.workspace.id);
  zharp.setTag("workspace.name", account.workspace.name);
  zharp.setTag("workspace.plan", account.workspace.plan);
  zharp.setTag("user.role", account.role);
  if (extraTags) {
    for (const [key, value] of Object.entries(extraTags)) {
      zharp.setTag(key, value);
    }
  }
}

export async function flushTelemetry() {
  const zharp = await getZharp();
  if (!zharp) return;
  try {
    await zharp.flush();
  } catch {
    // Do not block responses if telemetry export fails.
  }
}
