/* Small HTTP client for Supabase Auth / PostgREST. All authority stays in RLS. */
(() => {
  'use strict';
  const config = JSON.parse(document.querySelector('#cms-config')?.textContent || '{}');
  const key = 'larina-studio-session-v2';
  let session = null, refreshPromise = null, lastActivity = Date.now();
  const configured = Boolean(config.configured && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(config.url) && /^sb_publishable_/.test(config.key));
  try { session = JSON.parse(sessionStorage.getItem(key)); } catch { /* No persistence is required for authorization. */ }
  if(session?.last_activity)lastActivity=session.last_activity;
  function remember(value) { if(value)value.last_activity ||= Date.now();session = value; try { if(value) sessionStorage.setItem(key, JSON.stringify(value)); else sessionStorage.removeItem(key); } catch {} }
  async function raw(path, options = {}, token = null) {
    if (!configured) throw new Error('尚未設定 Supabase。請先完成 SUPABASE_SETUP.md。');
    const headers = {apikey: config.key, ...options.headers};
    if (token) headers.Authorization = 'Bearer ' + token;
    if (options.body && !(options.body instanceof Blob)) headers['Content-Type'] ||= 'application/json';
    let response;
    try { response = await fetch(config.url + path, {...options, headers, signal: AbortSignal.timeout(20000)}); }
    catch { throw new Error('連線失敗，請確認網路後重試。'); }
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      const error = new Error(response.status === 401 || response.status === 403 ? '權限不足或登入已到期。' : response.status === 429 ? '請求過於頻繁，請稍後重試。' : '操作未完成，請重試並檢查服務設定。');
      error.status = response.status; throw error;
    }
    return result;
  }
  async function accessToken() {
    if (!session?.access_token) throw new Error('請先登入管理員帳號。');
    if (Date.now() - lastActivity > 30 * 60 * 1000) { await logout(); throw new Error('閒置登入已到期，請重新登入。'); }
    if (session.expires_at * 1000 > Date.now() + 60000) return session.access_token;
    if (!refreshPromise) refreshPromise = raw('/auth/v1/token?grant_type=refresh_token', {method:'POST',body:JSON.stringify({refresh_token:session.refresh_token})}).then(data => {
      remember({access_token:data.access_token,refresh_token:data.refresh_token,expires_at:Math.floor(Date.now()/1000)+data.expires_in}); return data.access_token;
    }).catch(error => {remember(null);document.dispatchEvent(new Event('cms-session-expired'));throw error;}).finally(()=>{refreshPromise=null;});
    return refreshPromise;
  }
  async function request(path, options={}, authenticated=false) { return raw(path, options, authenticated ? await accessToken() : null); }
  async function rpc(name, data={}, authenticated=false) { return request('/rest/v1/rpc/'+name, {method:'POST',body:JSON.stringify(data)},authenticated); }
  async function signIn(email,password) {
    const data = await raw('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})});
    remember({access_token:data.access_token,refresh_token:data.refresh_token,expires_at:Math.floor(Date.now()/1000)+data.expires_in}); lastActivity=Date.now();
    const factor=(data.user?.factors||[]).find(f=>f.factor_type==='totp'&&f.status==='verified');
    if(factor)return {factorId:factor.id};
    try { await validate(); } catch(error) { await logout(); throw error; }
    return {factorId:null};
  }
  async function completeMFA(factorId,code){
    if(!/^[0-9a-f-]{36}$/i.test(factorId)||!/^\d{6}$/.test(code))throw new Error('請輸入六位驗證碼。');
    const challenge=await request('/auth/v1/factors/'+factorId+'/challenge',{method:'POST',body:'{}'},true);
    const data=await request('/auth/v1/factors/'+factorId+'/verify',{method:'POST',body:JSON.stringify({challenge_id:challenge.id,code})},true);
    if(!data.access_token||!data.refresh_token)throw new Error('第二因素驗證未完成。');
    remember({access_token:data.access_token,refresh_token:data.refresh_token,expires_at:Math.floor(Date.now()/1000)+data.expires_in});
    await validate();
  }
  async function validate() {
    await request('/auth/v1/user',{},true);
    if (await rpc('is_admin',{},true) !== true) throw new Error('此帳號沒有 Larina Studio 管理權限。');
    return true;
  }
  async function logout() {
    const token=session?.access_token; remember(null);
    document.dispatchEvent(new Event('cms-session-expired'));
    if (token) { try { await raw('/auth/v1/logout',{method:'POST'},token); return true; } catch { return false; } }
    return true;
  }
  async function recover(email){
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('請輸入有效的電子郵件。');
    return raw('/auth/v1/recover',{method:'POST',body:JSON.stringify({email})});
  }
  async function verifyRecovery(email,token,password){
    if(!/^\d{6,10}$/.test(token)||password.length<12)throw new Error('請輸入郵件驗證碼與至少 12 字元的新密碼。');
    const data=await raw('/auth/v1/verify',{method:'POST',body:JSON.stringify({type:'recovery',email,token})});
    if(!data?.access_token)throw new Error('驗證碼已到期或無效。');
    await raw('/auth/v1/user',{method:'PUT',body:JSON.stringify({password})},data.access_token);
    await raw('/auth/v1/logout',{method:'POST'},data.access_token);
  }
  const rows = (table, query='', auth=false) => request('/rest/v1/'+table+'?'+query,{},auth);
  const mutate = (table,method,data,filter='') => request('/rest/v1/'+table+'?'+filter,{method,headers:{Prefer:'return=representation'},body:data===undefined?undefined:JSON.stringify(data)},true);
  const invoke = (name,data,auth=false) => request('/functions/v1/'+name,{method:'POST',body:JSON.stringify(data)},auth);
  function localUrl(path) { const root=document.querySelector('meta[name="site-root"]').content;return root.replace(/\/$/,'')+'/'+path.replace(/^\//,''); }
  function text(value,lang=document.documentElement.lang==='en'?'en':'zh') { return typeof value==='string'?value:(value?.[lang]||value?.zh||value?.en||''); }
  function due(item) { return ['published','scheduled'].includes(item.status) && item.visibility==='public' && Number.isFinite(Date.parse(item.published_at)) && Date.parse(item.published_at)<=Date.now(); }
  async function publicRows(kind) {
    const q=new URLSearchParams({kind:'eq.'+kind,status:'in.(published,scheduled)',visibility:'eq.public',published_at:'lte.'+new Date().toISOString(),show_in_list:'eq.true',order:'sort_order.asc,published_at.desc'});
    return (await allRows('content_items',q.toString(),false)).filter(due);
  }
  async function allRows(table,query='',auth=true) {
    let output=[];
    for(let offset=0;offset<100000;offset+=1000) {const batch=await rows(table,query+'&limit=1000&offset='+offset,auth);output.push(...batch);if(batch.length<1000)return output;}
    throw new Error('資料量超過匯出上限，請使用資料庫備份工具。');
  }
  function activity(){const now=Date.now();if(session&&now-lastActivity>30*60*1000){logout();return;}lastActivity=now;if(session&&now-(session.last_activity||0)>5000){session.last_activity=now;remember(session);}}
  ['pointerdown','keydown','touchstart'].forEach(event=>document.addEventListener(event,activity,{passive:true}));
  setInterval(()=>{if(session&&Date.now()-lastActivity>30*60*1000)logout();},60000);
  window.PortfolioCMS={config,configured,request,rpc,signIn,completeMFA,validate,logout,recover,verifyRecovery,rows,mutate,invoke,publicRows,allRows,localUrl,text,due,
    hasSession:()=>Boolean(session?.access_token)};
})();
