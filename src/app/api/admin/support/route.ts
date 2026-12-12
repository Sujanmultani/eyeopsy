import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { SupportTicket } from "@/server/models/SupportTicket";
import { requireAdminPermission } from "@/server/lib/permissions";
import { sendEmail, renderBrandedEmailHtml } from "@/server/lib/email";
import { logAudit } from "@/server/lib/audit";
import { withApiErrors, AppError } from "@/server/lib/errors";

const updateTicketSchema = z.object({
  ticketId: z.string().min(1),
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]).optional(),
  lastReply: z.string().trim().min(2).max(2000).optional(),
});

export const GET = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "merchants.read");

  await connectToDatabase();
  const status = req.nextUrl.searchParams.get("status");
  const source = req.nextUrl.searchParams.get("source");

  const query: Record<string, unknown> = {};
  if (status && status !== "all") query.status = status;
  if (source && source !== "all") query.source = source;

  const tickets = await SupportTicket.find(query)
    .populate("merchantId", "businessName merchantCode applicationId")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return NextResponse.json({ tickets });
});

export const PATCH = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "merchants.read");

  const body = await req.json();
  const validated = updateTicketSchema.parse(body);

  if (!mongoose.Types.ObjectId.isValid(validated.ticketId)) {
    throw new AppError("Invalid ticketId", 400);
  }

  await connectToDatabase();
  const ticket = await SupportTicket.findById(validated.ticketId);
  if (!ticket) {
    throw new AppError("Support ticket not found", 404);
  }

  if (validated.status) ticket.status = validated.status;
  if (validated.lastReply) {
    ticket.lastReply = validated.lastReply;
    ticket.repliedBy = new mongoose.Types.ObjectId(session!.userId);
    ticket.repliedAt = new Date();
  }
  await ticket.save();

  if (validated.lastReply && ticket.contactEmail) {
    await sendEmail({
      to: ticket.contactEmail,
      subject: `Update on Ticket ${ticket.ticketNo}: ${ticket.subject} | EYEOPSY`,
      html: renderBrandedEmailHtml({
        heading: `Support Ticket Updated (${ticket.ticketNo})`,
        subheading: `Current Status: ${ticket.status}`,
        bodyHtml: `
          <p><strong>Subject:</strong> ${ticket.subject}</p>
          <p><strong>Support Team Reply:</strong></p>
          <div style="margin-top: 8px; padding: 14px; background: #F5F8FC; border: 1px solid #E4E8EF; border-radius: 10px;">
            ${ticket.lastReply}
          </div>
        `,
      }),
    }).catch(() => {});
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";

  await logAudit({
    actorId: session!.userId,
    actorRole: "admin",
    action: "admin.support_ticket_updated",
    entityType: "SupportTicket",
    entityId: ticket._id.toString(),
    ip,
    after: {
      ticketNo: ticket.ticketNo,
      status: ticket.status,
      lastReply: ticket.lastReply,
    },
  }).catch(() => {});

  return NextResponse.json({ success: true, ticket });
});
