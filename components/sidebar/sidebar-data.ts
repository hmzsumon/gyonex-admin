// Central place to edit menu items
import type { LucideIcon } from "lucide-react";
import {
  Bot,
  ChartCandlestick,
  Clock4,
  Download,
  Grid2x2,
  Landmark,
  LifeBuoy,
  MessageSquare,
  Settings,
  Sparkles,
  SquareGanttChart,
  TicketMinus,
  Upload,
  Users,
  Wallet,
} from "lucide-react";

export type NavChild = { label: string; sublabel?: string; href: string };
export type NavItem = {
  key: string;
  label: string;
  icon: LucideIcon;
  href?: string;
  badge?: "new" | number;
  children?: NavChild[];
  section?: "default" | "bottom";
};

export const NAV_ITEMS: NavItem[] = [
  { key: "staking", label: "Staking Management", icon: Settings, href: "/staking" },
  { key: "dashboard", label: "Dashboard", icon: Grid2x2, href: "/dashboard" },
  { key: "users", label: "All Users", icon: Users, href: "/users" },

  {
    key: "accounts",
    label: "Live Accounts",
    icon: ChartCandlestick,
    href: "/accounts",
  },
  {
    key: "ai-accounts",
    label: "Smart Trade Accounts",
    icon: Bot,
    href: "/ai-accounts",
    children: [
      { label: "All Accounts", href: "/ai-accounts" },
      { label: "Manage Plans", href: "/ai-accounts/plans" },
    ],
  },

  {
    key: "deposits",
    label: "Deposits",
    icon: Download,

    children: [
      { label: "All Deposits", href: "/deposits/all" },
      {
        label: "Manual Deposits",
        href: "/deposits/manual",
      },
    ],
  },

  {
    key: "withdraw",
    label: "Withdrawals",
    icon: Upload,

    children: [
      { label: "All Withdrawals", href: "/withdrawals/all" },
      {
        label: "Pending Withdrawals",
        href: "/withdrawals/pending",
      },
      {
        label: "Withdraw Management",
        href: "/withdrawals/management",
      },
    ],
  },

  { key: "lottery", label: "Lottery", icon: TicketMinus, href: "/lottary" },
  {
    key: "lucky-card",
    label: "Lucky Card",
    icon: Sparkles,
    href: "/lucky-cards",
    children: [
      { label: "Manage", href: "/lucky-cards" },
      { label: "Gift a Package", href: "/lucky-cards/gift" },
    ],
  },
  { key: "loan", label: "Loan", icon: Landmark, href: "/loans" },

  {
    key: "positions",
    label: "Positions",
    icon: ChartCandlestick,

    children: [
      { label: "Open", href: "/positions" },

      {
        label: "Closed",
        href: "/closed-positions",
      },

      {
        label: "Smart Trade Loss Positions",
        href: "/ai-loss-positions",
      },
    ],
  },

  {
    key: "wallet",
    label: "Wallet",
    icon: Wallet,

    children: [
      { label: "P2P", href: "/wallet/p2p" },
      {
        label: "Internal Transfer",
        href: "/wallet/transfer",
      },
    ],
  },
  {
    key: "history",
    label: "Transaction history",
    icon: Clock4,
    href: "/dashboard/history",
  },

  {
    key: "settings",
    label: "Settings",
    icon: Settings,

    children: [
      { label: "Profile", href: "/settings/profile" },
      {
        label: "Security",
        href: "/settings/security",
      },
    ],
  },

  {
    key: "chat",
    label: "Live Chat",
    icon: MessageSquare,
    href: "/dashboard/chat",
    section: "bottom",
  },
  {
    key:"security-logs", label:"Security Logs", icon:Settings, href:"/security-logs",
  },
  {
    key: "rank-salary", label: "Rank & Salary", icon: Landmark, href: "/rank-salary",
  },
  {
    key: "salary-reviews", label: "Salary Reviews", icon: Landmark, href: "/rank-salary/reviews",
  },
  {
    key: "support",
    label: "Support",
    icon: LifeBuoy,
    href: "/dashboard/support",
  },
  { key: "kyc", label: "KYC Requests", icon: MessageSquare, href: "/kyc" },
];

export const INVITE_CARD = {
  title: "Invite friends and earn money",
  icon: SquareGanttChart,
  href: "/dashboard/referrals",
};
