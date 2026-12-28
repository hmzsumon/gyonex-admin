import {askChangeCode} from "./changeCode";
import { challenge, actionForUrl } from "./challenge";
// ✅ baseQueryWithReauth.ts – RTK Query Auto-Refresh Access Token Middleware

import baseUrl from "@/config/baseUrl";
import type { BaseQueryFn } from "@reduxjs/toolkit/query";
import {
  FetchArgs,
  fetchBaseQuery,
  FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";

// const url = `${baseUrl}/api/v1`;

// ⚙️ Normal baseQuery with credentials (cookie auth)
const baseQuery = fetchBaseQuery({
  baseUrl, // ✅ Use baseUrl from config
  credentials: "include", // ✅ send cookies automatically
});

// 🔁 Middleware-enhanced baseQuery with refresh retry logic
export const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const action=typeof args==="string" ? undefined : actionForUrl(args.url);
  const financial=typeof args!=="string" &&
    (action==="transfer" || action==="withdraw" || action==="send_money" ||
      args.url.split("?")[0]==="/binance-trade/order" ||
      /\/(?:lucky\/buy|loans\/[^/]+\/repay)\/?(?:\?|$)/i.test(args.url));
  const key=financial ? globalThis.crypto.randomUUID() : undefined;
  const preverified = typeof args !== "string" && new Headers(args.headers as HeadersInit).has("x-turnstile-token");
  const execute = async (code?:string) => {
    try {
      if(typeof args !== "string"){
        const token=preverified ? "" : await challenge(args.url,api.signal);
        if(token||code||key){
          const headers=new Headers(args.headers as HeadersInit);
          if(key && !headers.has("Idempotency-Key"))headers.set("Idempotency-Key",key);
          if(token)headers.set("x-turnstile-token",token);
          if(code)headers.set("x-change-code",code);
          return baseQuery({...args,headers},api,extraOptions);
        }
      }
      return baseQuery(args,api,extraOptions);
    } catch {
      return {error:{status:403,data:{message:"Security verification failed. Please retry.",error:"Security verification failed. Please retry."}}};
    }
  };
  let result = await execute();
  if (result.error?.status===403 && (result.error.data as {code?:string})?.code==="TURNSTILE_RETRY" && !api.signal.aborted && !preverified) {
    result=await execute();
  }

  if (result.error && result.error.status === 401 && !preverified) {
    // 🔄 try to get new access token
    console.warn("🔁 Access token expired. Trying refresh...");
    const refreshResult = await baseQuery("/refresh-token", api, extraOptions);

    if (refreshResult.data) {
      console.info("✅ Token refreshed. Retrying original request...");
      // ✅ retry original query
      result = await execute();
    } else {
      // ❌ Refresh failed, log user out (optional)
      console.warn("Refresh token failed, forcing logout");
      // e.g., api.dispatch(logout())
    }
  }

  if(result.error?.status===403 && (result.error.data as {code?:string})?.code==="CHANGE_CODE"){
    const code=await askChangeCode();
    if(code)return execute(code);
    return {error:{status:403,data:{message:"Change cancelled",error:"Change cancelled"}}};
  }
  return result;
};
