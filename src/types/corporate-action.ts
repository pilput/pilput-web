export type CorporateActionType = "dividend" | "rups" | "right_issue";

export interface CorporateActionItem {
  symbol: string;
  name: string;
  type: CorporateActionType;
  /** Ex-date for dividends and right issues, meeting date for RUPS (YYYY-MM-DD) */
  date: string;
  /** Cum-date: last trading date still entitled to the dividend or rights (YYYY-MM-DD) */
  cum_date: string | null;
  /** Recording date used to determine the shareholder register (YYYY-MM-DD) */
  rec_date: string | null;
  pay_date: string | null;
  /** Dividend per share, or the right issue exercise price */
  amount: number | null;
  currency: string;
  note: string;
  market: string;
}

export interface CorporateActionCalendarResponse {
  from: string;
  to: string;
  actions: CorporateActionItem[];
  total: number;
  cached: boolean;
}
