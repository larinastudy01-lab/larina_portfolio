export class HTTPError extends Error { constructor(public status: number, message = 'Request could not be completed') { super(message); } }
export const env = (name: string) => Deno.env.get(name) || '';
export const uuid = (value: unknown) => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
export const email = (value: unknown) => typeof value === 'string' && value.length <= 254 && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(value);

export async function db(path: string, options: RequestInit = {}, token?: string) {
  const secret = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!env('SUPABASE_URL') || !secret) throw new HTTPError(503);
  const response = await fetch(env('SUPABASE_URL') + path, {
    ...options, headers: {apikey: secret, Authorization: 'Bearer ' + (token || secret),
      'Content-Type': 'application/json', ...options.headers}, signal: AbortSignal.timeout(15000)
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new HTTPError(response.status === 409 ? 409 : 502);
  return data;
}
export const rpc = (name: string, body: object, token?: string) => db('/rest/v1/rpc/' + name, {method: 'POST', body: JSON.stringify(body)}, token);
export async function requireAdmin(req: Request) {
  const match = req.headers.get('authorization')?.match(/^Bearer (.+)$/);
  if (!match) throw new HTTPError(401);
  try {
    const user = await db('/auth/v1/user', {}, match[1]);
    if (!user?.id || await rpc('is_admin', {}, match[1]) !== true) throw new HTTPError(403);
    return user;
  } catch { throw new HTTPError(403); }
}
export async function input(req: Request) {
  if (!req.headers.get('content-type')?.includes('application/json')) throw new HTTPError(415);
  const body = await req.text(); if (body.length > 24000) throw new HTTPError(413);
  try { const value = JSON.parse(body); if (!value || Array.isArray(value) || typeof value !== 'object') throw 0; return value; }
  catch { throw new HTTPError(400); }
}
export async function rate(req: Request, scope: string, limit: number, seconds: number, extra = '') {
  const secret = env('RATE_LIMIT_SECRET'); if (secret.length < 32) throw new HTTPError(503);
  // Use the edge platform's forwarded client address; never persist the full IP.
  const ip = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown';
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), {name:'HMAC',hash:'SHA-256'}, false, ['sign']);
  const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(scope + ':' + ip + ':' + extra));
  const p_key = Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,'0')).join('');
  if (await rpc('consume_rate', {p_key,p_limit:limit,p_window:seconds}) !== true) throw new HTTPError(429);
}
export function serve(handler: (req: Request) => Promise<unknown>) {
  Deno.serve(async req => {
    const origin = req.headers.get('origin');
    const origins = (env('ALLOWED_ORIGINS') || 'https://larinastudy01-lab.github.io').split(',').map(v=>v.trim());
    const allowed = !origin || origins.includes(origin);
    const headers: Record<string,string> = {'Content-Type':'application/json','Cache-Control':'no-store', 'Vary':'Origin',
      'Access-Control-Allow-Headers':'authorization, apikey, content-type', 'Access-Control-Allow-Methods':'POST, OPTIONS'};
    if (origin && allowed) headers['Access-Control-Allow-Origin'] = origin;
    if (!allowed) return new Response(JSON.stringify({error:'Origin not allowed'}),{status:403,headers});
    if (req.method === 'OPTIONS') return new Response(null,{status:204,headers});
    if (req.method !== 'POST') return new Response(JSON.stringify({error:'Method not allowed'}),{status:405,headers});
    try { return new Response(JSON.stringify(await handler(req)),{status:200,headers}); }
    catch(error) {
      const status = error instanceof HTTPError ? error.status : 500;
      console.error('Portfolio request failed', status); // No bodies, tokens or addresses in platform logs.
      return new Response(JSON.stringify({error:'Request could not be completed'}),{status,headers});
    }
  });
}
export async function sendMail(to: string, subject: string, text: string, idempotency: string) {
  if (!env('RESEND_API_KEY') || !env('MAIL_FROM')) return {status:'unconfigured', provider_id:null};
  if (!email(to) || /[\r\n]/.test(subject)) throw new HTTPError(400);
  try {
    const response = await fetch('https://api.resend.com/emails', {method:'POST',headers:{
      Authorization:'Bearer '+env('RESEND_API_KEY'),'Content-Type':'application/json','Idempotency-Key':idempotency
    },body:JSON.stringify({from:env('MAIL_FROM'),to:[to],subject,text}),signal:AbortSignal.timeout(15000)});
    const result = await response.json();
    return response.ok && result.id ? {status:'sent',provider_id:result.id} : {status:'failed',provider_id:null};
  } catch { return {status:'failed',provider_id:null}; }
}
