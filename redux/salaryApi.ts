import { apiSlice } from "@/redux/features/api/apiSlice";

export type Rule = {
  name: string;
  direct: number;
  investment: number;
  generations: number;
  team: number;
  volume: number;
  salary: number;
};
export type Config = { version: number; rules: Rule[] };
export type Review = {
  customerId: string; userId: string; name: string; month: string; version: number;
  paid: { rankAtMonth: string; amount: number } | null;
  rules: (Rule & { eligible: boolean; directCount: number; invested: number; members: number; total: number })[];
};
export const salaryApi = apiSlice.injectEndpoints({
  endpoints: builder => ({
    salaryRules: builder.query<Config, void>({
      query: () => "/rank-salary",
      keepUnusedDataFor: 0,
    }),
    saveSalary: builder.mutation<Config, Config>({
      query: body => ({ url: "/admin/rank-salary", method: "PUT", body }),
    }),
    reviewSalary: builder.query<Review, string>({
      query: customerId => ({ url: "/admin/rank-salary/review", params: { customerId } }),
      keepUnusedDataFor: 0,
    }),
    paySalary: builder.mutation<{ success: boolean }, Pick<Review, "userId" | "customerId" | "month" | "version"> & { rank: string; amount: number }>({
      query: body => ({ url: "/admin/rank-salary/pay", method: "POST", body }),
    }),
  }),
});
