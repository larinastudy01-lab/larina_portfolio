import {serve,input,rate,db,email,uuid,env,sendMail,HTTPError} from '../_shared/service.ts';
serve(async req => {
  const p=await input(req);
  const validText=(v:unknown,min:number,max:number)=>typeof v==='string'&&v.trim().length>=min&&v.length<=max;
  if(!validText(p.name,1,100)||!email(p.email)||!validText(p.subject,1,200)||/[\r\n]/.test(p.subject)||
    !validText(p.message,10,5000)||!validText(p.organization||'',0,160)||p.consent!==true||!uuid(p.idempotency_key)||
    !['research','collaboration','opportunity','technical','feedback','other'].includes(p.purpose)||p.website||
    !Number.isFinite(p.started_at)||Date.now()-p.started_at<1500||Date.now()-p.started_at>86400000)throw new HTTPError(400);
  await rate(req,'contact-ip',5,3600);
  await rate(req,'contact-email',3,3600,p.email.toLowerCase());
  if(env('TURNSTILE_SECRET_KEY')) {
    const response=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:env('TURNSTILE_SECRET_KEY'),response:String(p.captcha_token||'')})});
    if(!(await response.json()).success)throw new HTTPError(400);
  }
  let rows=await db('/rest/v1/contact_messages?idempotency_key=eq.'+p.idempotency_key+'&select=id,notification_status');
  if(!rows.length){
    rows=await db('/rest/v1/contact_messages?on_conflict=idempotency_key',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=representation'},body:JSON.stringify({
      idempotency_key:p.idempotency_key,name:p.name.trim(),email:p.email.trim().toLowerCase(),organization:(p.organization||'').trim(),purpose:p.purpose,subject:p.subject.trim(),message:p.message.trim()
    })});
    if(!rows.length)rows=await db('/rest/v1/contact_messages?idempotency_key=eq.'+p.idempotency_key+'&select=id,notification_status');
  }
  const message=rows[0];if(!message)throw new HTTPError(502);
  if(message.notification_status==='sent')return {saved:true,notification:'sent'};
  const recipient=env('NOTIFICATION_TO').trim();
  // Exactly one server-configured recipient. No CC/BCC or client recipient fields.
  const result=email(recipient)?await sendMail(recipient,'[Portfolio] '+p.subject,
    `From: ${p.name} <${p.email}>\nOrganization: ${p.organization||''}\nPurpose: ${p.purpose}\n\n${p.message}`,'portfolio-contact-'+p.idempotency_key):{status:'unconfigured',provider_id:null};
  await db('/rest/v1/contact_messages?id=eq.'+message.id,{method:'PATCH',body:JSON.stringify({notification_status:result.status})});
  await db('/rest/v1/email_logs?on_conflict=request_key',{method:'POST',headers:{Prefer:'resolution=merge-duplicates'},body:JSON.stringify({
    message_id:message.id,request_key:p.idempotency_key,direction:'notification',recipient:recipient||'(not configured)',subject:p.subject,status:result.status,provider_id:result.provider_id
  })});
  return {saved:true,notification:result.status};
});
