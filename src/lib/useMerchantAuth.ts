"use client";

import { useState, useEffect } from "react";

export interface MerchantUser {
  id: string;
  email: string;
  mobile?: string;
  role: "merchant" | "admin" | "consumer";
  status: string;
  merchant?: {
    id: string;
    applicationId?: string;
    merchantCode?: string;
    businessName?: string;
    status: string;
    trialUsed?: boolean;
  } | null;
}

export interface MerchantAuthState {
  isLoading: boolean;
  isAuthenticated: boolean;
  isMerchant: boolean;
  user: MerchantUser | null;
}

let cachedState: MerchantAuthState = {
  isLoading: true,
  isAuthenticated: false,
  isMerchant: false,
  user: null,
};
let hasFetched = false;

export function useMerchantAuth(): MerchantAuthState {
  const [state, setState] = useState<MerchantAuthState>(cachedState);

  useEffect(() => {
    let isMounted = true;

    async function checkAuth() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          const user = data.user as MerchantUser;
          const isMerchant = Boolean(
            user && (user.role === "merchant" || user.role === "admin" || user.merchant)
          );
          const newState: MerchantAuthState = {
            isLoading: false,
            isAuthenticated: true,
            isMerchant,
            user,
          };
          cachedState = newState;
          hasFetched = true;
          if (isMounted) setState(newState);
        } else {
          const newState: MerchantAuthState = {
            isLoading: false,
            isAuthenticated: false,
            isMerchant: false,
            user: null,
          };
          cachedState = newState;
          hasFetched = true;
          if (isMounted) setState(newState);
        }
      } catch {
        const newState: MerchantAuthState = {
          isLoading: false,
          isAuthenticated: false,
          isMerchant: false,
          user: null,
        };
        cachedState = newState;
        hasFetched = true;
        if (isMounted) setState(newState);
      }
    }

    if (!hasFetched) {
      checkAuth();
    } else {
      setState(cachedState);
    }

    return () => {
      isMounted = false;
    };
  }, []);

  return state;
}

