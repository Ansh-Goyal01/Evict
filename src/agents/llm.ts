export type Message = { role: 'system' | 'user' | 'assistant'; content: string };

/** Any service that speaks the OpenAI chat format. No SDK, so nobody new to trust. */
export async function chat(messages: Message[]): Promise<string> {
  const key = process.env.EVICT_API_KEY, model = process.env.EVICT_MODEL;
  const base = (process.env.EVICT_BASE_URL ?? 'https://api.openai.com/v1').replace(/\/$/, '');
  if (!key || !model) throw new Error('Set EVICT_API_KEY and EVICT_MODEL first. For a service other than OpenAI, set EVICT_BASE_URL too.');
  const res = await fetch(`${base}/chat/completions`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` }, body: JSON.stringify({ model, messages }) });
  if (!res.ok) throw new Error(`The model service answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = body.choices?.[0]?.message?.content;
  if (!text) throw new Error('The model service sent an empty answer.');
  return text;
}
/** The first code block, or the whole answer if there is none. */
export const code = (answer: string): string => (/```(?:ts|typescript|js|javascript)?\s*\n([\s\S]*?)```/.exec(answer)?.[1] ?? answer).trim() + '\n';
