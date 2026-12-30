const actions:Record<string,string> = {
  "/agent-login": "agent_login",
  "/admin/login": "admin_login",
  "/login": "login",
  "/register": "register",
  "/request-password-reset": "reset_request",
  "/resend-verification-email": "resend",
  "/send-otp-to-email": "email_code",
  "/send-pass-code": "pin_code",
  "/kyc/profile": "kyc_profile",
  "/kyc/documents": "kyc_documents",
  "/new-withdraw-request": "withdraw",
  "/add-user-payment-method": "payment_method",
  "/change-password": "change_password",
  "/account/email": "change_email",
  "/send-usdt": "send_money",
  "/transfer": "transfer",
  "/security-pin": "security_pin",
  "/reset-forgot-password": "reset_finish",
  "/account/phone": "change_phone"
};

export function protectedAction(path:string) {
  if (/^\/accounts\/[a-f0-9]{24}\/transfer$/.test(path)) return "transfer";
  if (/^\/admin\/users\/[a-f0-9]{24}\/password$/.test(path)) return "admin_password";
  if (/^\/admin\/users\/[a-f0-9]{24}\/profile$/.test(path)) return "admin_profile";
  if (/^\/admin\/users\/[a-f0-9]{24}\/balance$/.test(path)) return "admin_balance";
  return Object.prototype.hasOwnProperty.call(actions,path) ? actions[path] : undefined;
}

type Widget = {
  render:(target:HTMLElement, options:Record<string,unknown>)=>string;
  remove:(id:string)=>void;
};
type TurnstileWindow = Window & {turnstile?:Widget};
let loading:Promise<Widget>|undefined;

export function loadWidget(){
  const current=(window as TurnstileWindow).turnstile;
  if(current?.render) return Promise.resolve(current);
  if(loading) return loading;
  const script=document.createElement("script");
  loading=new Promise<Widget>((resolve,reject)=>{
    const fail=()=>{
      clearTimeout(timer);
      script.remove();
      loading=undefined;
      reject(new Error("Verification unavailable. Please retry."));
    };
    const timer=window.setTimeout(fail,15000);
    script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async=true;
    script.onload=()=>{
      const widget=(window as TurnstileWindow).turnstile;
      if(!widget?.render) return fail();
      clearTimeout(timer);
      resolve(widget);
    };
    script.onerror=fail;
    document.head.append(script);
  });
  return loading;
}

export function actionForUrl(url:string){
  const path=new URL(url,"https://local.invalid").pathname.toLowerCase()
    .replace(/^\/api\/v1(?=\/)/,"").replace(/\/+$/,"");
  return protectedAction(path);
}

export function turnstileSiteKey() {
  const key = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  const production = process.env.NODE_ENV === "production";
  if (!key && !production && process.env.NEXT_PUBLIC_TURNSTILE_REQUIRED !== "true") return "";
  if (!key || (production && /^[123]x0{10,}/.test(key))) throw new Error("Verification is not configured.");
  return key;
}

export async function challenge(url:string,signal?:AbortSignal){
  const action=actionForUrl(url);
  if(!action)return "";
  const sitekey=turnstileSiteKey();
  if (!sitekey) return "";
  if(signal?.aborted)throw new Error("Verification cancelled");
  const widget=await loadWidget();
  if(signal?.aborted)throw new Error("Verification cancelled");
  return new Promise<string>((resolve,reject)=>{
    const dialog=document.createElement("dialog");
    const label=document.createElement("p");
    const target=document.createElement("div");
    const cancel=document.createElement("button");
    label.textContent="Security verification";
    label.style.cssText="margin:0 0 12px;font-size:16px;font-weight:600";
    cancel.type="button";
    cancel.textContent="Cancel";
    cancel.style.cssText="padding:10px 20px;border-radius:8px;background:#273449;margin-top:12px;min-height:44px";
    dialog.setAttribute("aria-label","Security verification");
    dialog.style.cssText="margin:auto;max-width:calc(100vw - 16px);padding:12px;border-radius:14px;background:#111827;color:white;text-align:center";
    dialog.append(label,target,cancel);
    document.body.append(dialog);
    let id:string|undefined;
    let settled=false;
    const abort=()=>finish();
    const finish=(token?:string)=>{
      if(settled)return;
      settled=true;
      window.clearTimeout(timer);
      signal?.removeEventListener("abort",abort);
      try{if(id!==undefined)widget.remove(id);}finally{dialog.remove();}
      if(typeof token==="string" && token.length>0)resolve(token);
      else reject(new Error("Verification failed. Please retry."));
    };
    const timer=window.setTimeout(abort,120000);
    signal?.addEventListener("abort",abort,{once:true});
    cancel.onclick=abort;
    dialog.oncancel=abort;
    try{
      if(typeof dialog.showModal==="function")dialog.showModal();
      else {
        dialog.setAttribute("open","");
        dialog.style.position="fixed";
        dialog.style.inset="0";
        dialog.style.zIndex="2147483647";
      }
      id=widget.render(target,{
        sitekey,action,theme:"dark",size:window.innerWidth<350?"compact":"normal",
        callback:finish,"error-callback":abort,"timeout-callback":abort,
        "expired-callback":abort,"unsupported-callback":abort,retry:"never"
      });
    }catch{finish();}
  });
}
