import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/server/lib/db";
import { SupportTicket } from "@/server/models/SupportTicket";
import { generateTicketNumber } from "@/server/lib/counter";
import { sendEmail, renderBrandedEmailHtml } from "@/server/lib/email";
import { logAudit } from "@/server/lib/audit";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";
import { withApiErrors } from "@/server/lib/errors";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
  businessName: z.string().trim().max(150).optional().or(z.literal("")),
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  message: z.string().trim().min(5, "Please enter a message (min 5 characters)").max(4000),
});

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export const POST = withApiErrors(async (req: NextRequest) => {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";

  const ipLimit = await checkRateLimit(`contact_form:ip:${ip}`, 10, 3600);
  if (!ipLimit.success && !ipLimit.serviceUnavailable) {
    return createRateLimitResponse(ipLimit.reset);
  }

  const body = await req.json();
  const validated = contactSchema.parse(body);

  await connectToDatabase();
  const ticketNo = await generateTicketNumber();

  await SupportTicket.create({
    ticketNo,
    source: "contact_form",
    contactName: validated.name,
    businessName: validated.businessName || undefined,
    contactEmail: validated.email,
    contactPhone: validated.phone || undefined,
    category: "Website Inquiry",
    subject: `Website Contact Inquiry from ${validated.name}`,
    message: validated.message,
    status: "OPEN",
    lastReply: "Thank you for contacting EYEOPSY. Our team will respond within 24 hours.",
  });

  const supportDeskEmail = process.env.SUPPORT_EMAIL || "eyeopsysupport@gmail.com";

  // Notify admin support email + send acknowledgement to sender (best-effort)
  await Promise.allSettled([
    sendEmail({
      to: supportDeskEmail,
      subject: `[${ticketNo}] New Website Inquiry from ${validated.name}`,
      html: renderBrandedEmailHtml({
        heading: `New Contact Inquiry (${ticketNo})`,
        subheading: "Submitted via eyeopsy.com/contact",
        bodyHtml: `
          <p><strong>Name:</strong> ${escapeHtml(validated.name)}</p>
          ${validated.businessName ? `<p><strong>Optical Store / Clinic:</strong> ${escapeHtml(validated.businessName)}</p>` : ""}
          <p><strong>Email:</strong> ${escapeHtml(validated.email)}</p>
          ${validated.phone ? `<p><strong>Phone:</strong> ${escapeHtml(validated.phone)}</p>` : ""}
          <div style="margin-top: 14px; padding: 14px; background: #F5F8FC; border: 1px solid #E4E8EF; border-radius: 10px;">
            <strong>Message:</strong><br/>
            <p style="white-space: pre-wrap; margin: 6px 0 0 0;">${escapeHtml(validated.message)}</p>
          </div>
        `,
      }),
    }),
    sendEmail({
      to: validated.email,
      subject: `We Received Your Inquiry (${ticketNo}) | EYEOPSY`,
      html: renderBrandedEmailHtml({
        heading: "Inquiry Received",
        subheading: `Reference Number: ${ticketNo}`,
        bodyHtml: `
          <p>Dear ${escapeHtml(validated.name)},</p>
          <p>Thank you for reaching out to EYEOPSY. Your inquiry has been logged under ticket <strong>${ticketNo}</strong>.</p>
          <p>Our optical accounts and support desk will get back to you within 24 hours (Mon–Sat, 8:30 AM – 8:30 PM IST).</p>
        `,
      }),
    }),
  ]);

  await logAudit({
    actorId: validated.email,
    actorRole: "consumer",
    action: "contact.inquiry_created",
    entityType: "SupportTicket",
    entityId: ticketNo,
    ip,
    after: {
      ticketNo,
      email: validated.email,
      businessName: validated.businessName,
    },
  }).catch(() => {});

  return NextResponse.json(
    {
      success: true,
      ticketNo,
      message: `Thank you for reaching out! Inquiry ${ticketNo} has been received — our optical accounts team will respond within 24 hours.`,
    },
    { status: 201 }
  );
});
