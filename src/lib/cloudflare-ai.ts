// Open picture models on Cloudflare Workers AI. Optional: works only when both
// keys are set. No "@/" imports, so the tests can load this file directly.

export interface AiKeys { account: string; token: string }

export function aiKeys(): AiKeys | null {
  const { CF_ACCOUNT_ID: account, CF_AI_TOKEN: token } = process.env;
  return account && token ? { account, token } : null;
}

export async function runImageModel({ account, token }: AiKeys, model: string, input: FormData | object): Promise<{ image: string } | { error: "aiQuota" | "aiFailed" }> {
  const form = input instanceof FormData;
  try {
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${model}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, ...(form ? {} : { "Content-Type": "application/json" }) },
      body: form ? input : JSON.stringify(input),
      signal: AbortSignal.timeout(50_000),
    });
    const image = (await res.json().catch(() => null))?.result?.image;
    if (!res.ok || typeof image !== "string") return { error: res.status === 429 ? "aiQuota" : "aiFailed" };
    return { image: `data:image/jpeg;base64,${image}` };
  } catch {
    return { error: "aiFailed" };
  }
}
