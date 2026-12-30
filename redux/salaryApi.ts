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
export type SalaryPayment = { rankAtMonth: string; amount: number; paidAt: string; month: string };
export type Review = {
  customerId: string; userId: string; name: string; month: string; version: number;
  paid: SalaryPayment | null;
  history: SalaryPayment[];
  rules: (Rule & { eligible: boolean; directCount: number; invested: number; members: number; total: number })[];
};
export type RosterQuery = { search: string; status: "all" | "eligible" | "pending" | "paid"; after?: string };
type Roster = {
  month: string;
  next: string | null;
  rows: (Pick<Review, "customerId" | "userId" | "name" | "paid"> & {
    eligible: Pick<Rule, "name" | "salary">[];
    status: Exclude<RosterQuery["status"], "all">;
  })[];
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
    salaryUsers: builder.query<Roster, RosterQuery>({
      query: params => ({ url: "/admin/rank-salary/users", params }),
      keepUnusedDataFor: 0,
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
