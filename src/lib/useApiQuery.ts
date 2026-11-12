"use client";

import { useState, useEffect, useCallback, useRef } from "react";

export interface UseApiQueryResult<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useApiQuery<T>(url: string | null): UseApiQueryResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(url));
  const [error, setError] = useState<string | null>(null);
  const activeUrlRef = useRef<string | null>(url);

  useEffect(() => {
    activeUrlRef.current = url;
  }, [url]);

  const executeFetch = useCallback(
    async (targetUrl: string, isAsyncRefetch = false) => {
      if (isAsyncRefetch) {
        setIsLoading(true);
      }
      setError(null);

      try {
        const res = await fetch(targetUrl);
        if (!res.ok) {
          const errorBody = await res.json().catch(() => ({}));
          throw new Error(errorBody.error || `Request failed with status ${res.status}`);
        }
        const json = await res.json();
        if (activeUrlRef.current === targetUrl) {
          setData(json);
        }
      } catch (err: unknown) {
        if (activeUrlRef.current === targetUrl) {
          setError((err as Error).message || "An unexpected error occurred");
        }
      } finally {
        if (activeUrlRef.current === targetUrl) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (!url) {
      return;
    }

    const timer = setTimeout(() => {
      executeFetch(url);
    }, 0);

    return () => clearTimeout(timer);
  }, [url, executeFetch]);

  const refetch = useCallback(async () => {
    if (url) {
      await executeFetch(url, true);
    }
  }, [url, executeFetch]);

  return { data, isLoading, error, refetch };
}
