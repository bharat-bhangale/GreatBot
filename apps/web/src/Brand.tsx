import { APP_NAME } from "@greatbot/shared";
import type { ReactNode } from "react";

export function Brand({ children }: { children: ReactNode }) {
  return <header><div className="brand">
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
      <rect width="34" height="34" rx="10" fill="#173c38" />
      <path d="M8 10h18v13H15l-5 4v-4H8Z" fill="#92efbf" />
      <path d="M14 15v4m6-4v4" stroke="#173c38" strokeWidth="2.5" />
    </svg>
    {APP_NAME}
    {children}
  </div></header>;
}
