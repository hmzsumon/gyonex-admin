import { apiSlice } from "@/redux/features/api/apiSlice";

export type Contact = {
  id: string;
  kind: "email" | "telegram" | "hotline";
  title: string;
  badge: string;
  value: string;
  link: string;
};

export const supportApi = apiSlice.injectEndpoints({
  endpoints: builder => ({
    supportContacts: builder.query<Contact[], void>({
      query: () => "/support/contacts",
      keepUnusedDataFor: 0,
    }),
    saveContacts: builder.mutation<Contact[], Contact[]>({
      query: body => ({ url: "/admin/support/contacts", method: "PUT", body }),
    }),
  }),
});
