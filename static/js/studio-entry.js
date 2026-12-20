/* The entry dialog works even if the authenticated workspace cannot load. */
(() => {
  const trigger=document.querySelector('#studioOpen'),dialog=document.querySelector('#studioLoginDialog');
  if(!trigger||!dialog)return;
  let focus;
  trigger.addEventListener('click',()=>{
    focus=document.activeElement;
    document.dispatchEvent(new Event('journal-login-request'));
    if(!dialog.open)dialog.showModal();
  });
  dialog.querySelector('[data-login-close]').addEventListener('click',()=>dialog.close());
  dialog.querySelector('[data-login-reload]').addEventListener('click',()=>location.reload());
  dialog.addEventListener('close',()=>{dialog.querySelectorAll('input[name=password],input[autocomplete=current-password]').forEach(i=>{i.value='';});if(focus?.isConnected)focus.focus();});
})();
