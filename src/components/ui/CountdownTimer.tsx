"use client";

import React, { useState, useEffect, useRef } from "react";
import { Clock } from "lucide-react";

export interface CountdownTimerProps {
  initialSeconds?: number;
  targetDate?: string;
  onExpire?: () => void;
  label?: string;
  className?: string;
}

export function CountdownTimer({
  initialSeconds = 0,
  targetDate,
  onExpire,
  label = "Expires in",
  className = "",
}: CountdownTimerProps) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const onExpireRef = useRef(onExpire);
  const hasExpiredRef = useRef(false);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    hasExpiredRef.current = false;

    // Calculate expiry timestamp once
    const expiryTimestamp = targetDate
      ? new Date(targetDate).getTime()
      : Date.now() + initialSeconds * 1000;

    const timerId = setInterval(() => {
      const remaining = Math.max(0, Math.floor((expiryTimestamp - Date.now()) / 1000));
      setSecondsLeft(remaining);

      if (remaining <= 0) {
        if (!hasExpiredRef.current) {
          hasExpiredRef.current = true;
          onExpireRef.current?.();
        }
        clearInterval(timerId);
      }
    }, 1000);

    return () => clearInterval(timerId);
  }, [initialSeconds, targetDate]);

  if (secondsLeft === null) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold font-mono tracking-wider border border-border bg-surface-soft text-text-muted ${className}`}
      >
        <Clock className="w-3.5 h-3.5" />
        <span>Calculating...</span>
      </div>
    );
  }

  const isExpired = secondsLeft <= 0;
  if (isExpired) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold font-mono tracking-wider border bg-status-danger/10 text-status-danger border-status-danger/30 ${className}`}
      >
        <Clock className="w-3.5 h-3.5" />
        <span>Expired</span>
      </div>
    );
  }

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const isUrgent = secondsLeft < 180; // under 3 minutes

  const formatted = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold font-mono tracking-wider border ${
        isUrgent
          ? "bg-status-danger/10 text-status-danger border-status-danger/30 animate-pulse"
          : "bg-status-warning/10 text-status-warning border-status-warning/30"
      } ${className}`}
    >
      <Clock className="w-3.5 h-3.5" />
      <span>
        {label}: {formatted}
      </span>
    </div>
  );
}
