import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Merchant } from "@/server/models/Merchant";
import { SupportTicket } from "@/server/models/SupportTicket";
import { generateTicketNumber } from "@/server/lib/counter";
import { sendEmail, renderBrandedEmailHtml } from "@/server/lib/email";
import { logAudit } from "@/server/lib/audit";
import { withApiErrors, AppError } from "@/server/lib/errors";

const createTicketSchema = z.object({
  category: z.string().trim().min(2).max(100),
  subject: z.string().trim().min(3, "Subject must be at least 3 characters").max(200),
  orderNo: z.string().trim().max(60).optional().or(z.literal("")),
  message: z.string().trim().min(5, "Message must be at least 5 characters").max(4000),
});

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export const GET = withApiErrors(async () => {
  const session = await getServerSession();
  if (!session || session.role !== "merchant") {
    throw new AppError("Unauthorized: Merchant access required", 401);
  }

  await connectToDatabase();
  const merchant = await Merchant.findOne({ userId: session.userId }).lean();
  if (!merchant) {
    throw new AppError("Merchant profile not found", 404);
  }

  const tickets = await SupportTicket.find({ merchantId: merchant._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return NextResponse.json({
    tickets: tickets.map((t) => ({
      id: t._id.toString(),
      ticketNo: t.ticketNo,
      subject: t.subject,
      category: t.category,
      status: t.status,
      orderNo: t.orderNo,
      message: t.message,
      lastReply: t.lastReply,
      createdAt: t.createdAt,
      repliedAt: t.repliedAt,
    })),
  });
});

export const POST = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  if (!session || session.role !== "merchant") {
    throw new AppError("Unauthorized: Merchant access required", 401);
  }

  const body = await req.json();
  const validated = createTicketSchema.parse(body);

  await connectToDatabase();
  const merchant = await Merchant.findOne({ userId: session.userId }).lean();
  if (!merchant) {
    throw new AppError("Merchant profile not found", 404);
  }

  const ticketNo = await generateTicketNumber();

  const created = await SupportTicket.create({
    ticketNo,
    source: "merchant_portal",
    merchantId: merchant._id,
    userId: session.userId,
    contactName: merchant.authorizedPerson?.fullName || merchant.businessName,
    businessName: merchant.businessName,
    contactEmail: merchant.businessEmail,
    contactPhone: merchant.mobile,
    category: validated.category,
    subject: validated.subject,
    orderNo: validated.orderNo || undefined,
    message: validated.message,
    status: "OPEN",
    lastReply: "Your request has been assigned to an Optical Account Manager.",
  });

  const supportDeskEmail = process.env.SUPPORT_EMAIL || "eyeopsysupport@gmail.com";
  await sendEmail({
    to: supportDeskEmail,
    subject: `[${ticketNo}] Merchant Support: ${validated.subject} (${merchant.businessName})`,
    html: renderBrandedEmailHtml({
      heading: `Merchant Support Ticket ${ticketNo}`,
      subheading: `${merchant.businessName} (${merchant.merchantCode || merchant.applicationId})`,
      bodyHtml: `
        <p><strong>Category:</strong> ${escapeHtml(validated.category)}</p>
        <p><strong>Subject:</strong> ${escapeHtml(validated.subject)}</p>
        ${validated.orderNo ? `<p><strong>Order Ref:</strong> ${escapeHtml(validated.orderNo)}</p>` : ""}
        <p><strong>Merchant Email:</strong> ${escapeHtml(merchant.businessEmail)} | <strong>Mobile:</strong> ${escapeHtml(merchant.mobile)}</p>
        <div style="margin-top: 14px; padding: 14px; background: #F5F8FC; border: 1px solid #E4E8EF; border-radius: 10px;">
          <p style="white-space: pre-wrap; margin: 0;">${escapeHtml(validated.message)}</p>
        </div>
      `,
    }),
  }).catch(() => {});

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";

  await logAudit({
    actorId: session.userId,
    actorRole: "merchant",
    action: "merchant.support_ticket_created",
    entityType: "SupportTicket",
    entityId: created._id.toString(),
    ip,
    after: {
      ticketNo,
      category: validated.category,
      subject: validated.subject,
      orderNo: validated.orderNo,
    },
  }).catch(() => {});

  return NextResponse.json(
    {
      success: true,
      ticket: {
        id: created._id.toString(),
        ticketNo: created.ticketNo,
        subject: created.subject,
        category: created.category,
        status: created.status,
        orderNo: created.orderNo,
        message: created.message,
        lastReply: created.lastReply,
        createdAt: created.createdAt,
      },
    },
    { status: 201 }
  );
});
