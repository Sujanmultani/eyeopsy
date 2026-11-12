import React from "react";
import { CheckCircle2, AlertTriangle, Clock, XCircle, Circle } from "lucide-react";

export type SystemStatus =
  // Order statuses
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "PACKED"
  | "SHIPPED"
  | "IN_TRANSIT"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "COMPLETED"
  | "CANCELLED"
  // Payment statuses
  | "PAID"
  | "SUCCESS"
  | "FAILED"
  | "REFUNDED"
  // Quotation statuses
  | "DRAFT"
  | "REQUESTED"
  | "UNDER_REVIEW"
  | "PREPARED"
  | "SENT"
  | "ACCEPTED"
  | "REJECTED"
  | "CONVERTED"
  | "EXPIRED"
  // Verification / KYC statuses
  | "NOT_STARTED"
  | "SUBMITTED"
  | "VERIFIED"
  | "APPROVED"
  | "RESUBMIT"
  // Ticket / Support statuses
  | "CREATED"
  | "OPEN"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "WAITING_FOR_MERCHANT"
  | "RESOLVED"
  | "CLOSED"
  // Stock / Catalog
  | "ACTIVE"
  | "INACTIVE"
  | "IN_STOCK"
  | "LOW_STOCK"
  | "OUT_OF_STOCK"
  | string;

export interface StatusChipProps {
  status: SystemStatus;
  label?: string;
  size?: "sm" | "md";
  className?: string;
}

export function StatusChip({
  status,
  label,
  size = "md",
  className = "",
}: StatusChipProps) {
  const normStatus = (status || "").toUpperCase().replace(/[\s-]/g, "_");

  // Determine semantic category and icon
  let colorStyle = "bg-surface-soft text-text-muted border-border";
  let StatusIcon = Circle;

  switch (normStatus) {
    case "DELIVERED":
    case "COMPLETED":
    case "PAID":
    case "SUCCESS":
    case "ACCEPTED":
    case "CONVERTED":
    case "VERIFIED":
    case "APPROVED":
    case "RESOLVED":
    case "ACTIVE":
    case "IN_STOCK":
      colorStyle = "bg-[#ECFDF5] text-status-success border-[#A7F3D0]";
      StatusIcon = CheckCircle2;
      break;

    case "PENDING":
    case "PROCESSING":
    case "PACKED":
    case "UNDER_REVIEW":
    case "PREPARED":
    case "WAITING_FOR_MERCHANT":
    case "LOW_STOCK":
    case "RESUBMIT":
      colorStyle = "bg-[#FFFBEB] text-status-warning border-[#FDE68A]";
      StatusIcon = AlertTriangle;
      break;

    case "SHIPPED":
    case "IN_TRANSIT":
    case "OUT_FOR_DELIVERY":
    case "SENT":
    case "REQUESTED":
    case "OPEN":
    case "IN_PROGRESS":
    case "SUBMITTED":
      colorStyle = "bg-[#EFF6FF] text-status-info border-[#BFDBFE]";
      StatusIcon = Clock;
      break;

    case "CANCELLED":
    case "FAILED":
    case "REJECTED":
    case "REFUNDED":
    case "OUT_OF_STOCK":
    case "EXPIRED":
      colorStyle = "bg-[#FEF2F2] text-status-danger border-[#FECACA]";
      StatusIcon = XCircle;
      break;

    case "DRAFT":
    case "NOT_STARTED":
    case "CLOSED":
    case "INACTIVE":
    default:
      colorStyle = "bg-surface-soft text-text-muted border-border";
      StatusIcon = Circle;
      break;
  }

  const displayLabel =
    label ||
    normStatus
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());

  const sizeClass =
    size === "sm"
      ? "text-[11px] px-2.5 py-0.5"
      : "text-xs px-3 py-1 font-bold";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-bold uppercase tracking-wider ${sizeClass} ${colorStyle} ${className}`}
    >
      <StatusIcon className="w-3.5 h-3.5 shrink-0 stroke-[2.2]" />
      <span>{displayLabel}</span>
    </span>
  );
}
