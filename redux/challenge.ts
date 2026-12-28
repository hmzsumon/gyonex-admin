const actions:Record<string,string> = {
  "/admin/login":"admin_login","/login":"login","/register":"register",
  "/request-password-reset":"reset_request","/resend-verification-email":"resend",
  "/send-otp-to-email":"email_code","/send-pass-code":"pin_code",
  "/kyc/profile":"kyc_profile","/kyc/documents":"kyc_documents",
  "/new-withdraw-request":"withdraw","/add-user-payment-method":"payment_method",
  "/change-password":"change_password","/account/email":"change_email"
};
type Widget = {
  render:(target:HTMLElement, options:Record<string,unknown>)=>string;
  remove:(id:string)=>void;
};
let ready:Promise<Widget>|undefined;
function loadWidget(){
  if(!ready)ready=new Promise<Widget>((resolve,reject)=>{
    const script=document.createElement("script");
    script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.onload=()=>resolve((window as unknown as Window & {turnstile:Widget}).turnstile);
    script.onerror=()=>{ready=undefined;reject(new Error("Verification unavailable"));};
    document.head.append(script);
  });
  return ready;
}
export async function challenge(path:string){
  const action=actions[path.split("?")[0]];
  const sitekey=process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ||
    (typeof window!=="undefined" && ["www.gyonex.com","gyonexadmin.vercel.app"].includes(window.location.hostname)
      ? "0x4AAAAAAHFaHlPTOoK11p7i" : "");
  if(!action||!sitekey)return "";
  const widget=await loadWidget();
  return new Promise<string>((resolve,reject)=>{
    const dialog=document.createElement("dialog");
    const target=document.createElement("div");
    const cancel=document.createElement("button");
    cancel.textContent="Cancel verification";
    dialog.style.cssText="margin:auto;padding:12px;border-radius:14px;background:#111827;color:white";
    dialog.append(target,cancel);
    document.body.append(dialog);
    let id:string;
    const finish=(token?:string)=>{
      clearTimeout(timer);
      if(id)widget.remove(id);
      dialog.remove();
      if(token)resolve(token);else reject(new Error("Verification failed"));
    };
    const timer=setTimeout(()=>finish(),120000);
    cancel.onclick=()=>finish();
    dialog.oncancel=()=>finish();
    try{
      dialog.showModal();
      id=widget.render(target,{sitekey,action,theme:"dark",callback:finish,
        "error-callback":()=>finish(),"expired-callback":()=>finish()});
    }catch{finish();}
  });
}
