export function askChangeCode():Promise<string|null>{
  return new Promise(resolve=>{
    const dialog=document.createElement("dialog");
    dialog.style.cssText="margin:auto;max-width:min(92vw,400px);padding:22px;border-radius:16px;background:#111827;color:white";
    const form=document.createElement("form");
    const label=document.createElement("label");
    label.textContent="Confirm account change with the code sent to your current email. It expires in 5 minutes.";
    const field=document.createElement("input");
    field.required=true;
    field.inputMode="numeric";
    field.pattern="[0-9]{6}";
    field.maxLength=6;
    field.autocomplete="one-time-code";
    field.placeholder="6-digit code";
    field.style.cssText="display:block;padding:12px;width:100%;margin:16px 0;color:white;background:#1f2937;border-radius:8px";
    const submit=document.createElement("button");
    submit.textContent="Confirm";
    submit.style.cssText="background:#5eead4;color:black;padding:8px 16px;border-radius:8px;margin-right:20px";
    const cancel=document.createElement("button");
    cancel.type="button";
    cancel.textContent="Cancel";
    const finish=(code:string|null)=>{dialog.remove();resolve(code)};
    form.onsubmit=e=>{e.preventDefault();finish(field.value)};
    cancel.onclick=dialog.oncancel=()=>finish(null);
    label.append(field);
    form.append(label,submit,cancel);
    dialog.append(form);
    document.body.append(dialog);
    dialog.showModal();
    field.focus();
  });
}
