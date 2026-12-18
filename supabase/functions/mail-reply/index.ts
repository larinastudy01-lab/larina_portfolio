import {serve,input,requireAdmin,db,env,sendMail,uuid,HTTPError,rate} from '../_shared/service.ts';
serve(async req=>{
  await requireAdmin(req);const p=await input(req);
  if(p.preview===true)return {from:env('MAIL_FROM')||null,configured:Boolean(env('RESEND_API_KEY')&&env('MAIL_FROM'))};
  if(!uuid(p.message_id)||!uuid(p.request_key)||typeof p.subject!=='string'||!p.subject.trim()||p.subject.length>200||/[\r\n]/.test(p.subject)||typeof p.body!=='string'||!p.body.trim()||p.body.length>10000)throw new HTTPError(400);
  await rate(req,'admin-reply',30,3600);
  const messages=await db('/rest/v1/contact_messages?id=eq.'+p.message_id+'&select=id,email');
  const message=messages[0];if(!message)throw new HTTPError(404);
  const existing=await db('/rest/v1/email_logs?request_key=eq.'+p.request_key);
  if(existing[0]?.status==='sent')return {sent:true,status:'sent'};
  if(existing[0]&&(existing[0].message_id!==p.message_id||existing[0].body!==p.body||existing[0].subject!==p.subject))throw new HTTPError(409);
  // Destination always comes from the private inbox record, never the request.
  const result=await sendMail(message.email,p.subject,p.body,'portfolio-reply-'+p.request_key);
  await db('/rest/v1/email_logs?on_conflict=request_key',{method:'POST',headers:{Prefer:'resolution=merge-duplicates'},body:JSON.stringify({
    message_id:message.id,request_key:p.request_key,direction:'reply',recipient:message.email,subject:p.subject,body:p.body,status:result.status,provider_id:result.provider_id
  })});
  if(result.status==='sent')await db('/rest/v1/contact_messages?id=eq.'+message.id,{method:'PATCH',body:JSON.stringify({status:'replied'})});
  return {sent:result.status==='sent',status:result.status};
});
