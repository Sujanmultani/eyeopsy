import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { listInvoices, createExternalBill } from "@/server/services/invoices";
import { uploadPrivateDocument } from "@/server/lib/storage";
import { sendEmail } from "@/server/lib/email";
import { Merchant } from "@/server/models/Merchant";
import { User } from "@/server/models/User";
import { withApiErrors, AppError } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { logAudit } from "@/server/lib/audit";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";
import { PaginationQuerySchema } from "@/server/validators/admin";

export const GET = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "invoices.read");

  const { searchParams } = req.nextUrl;
  const parsed = PaginationQuerySchema.parse({
    page: searchParams.get("page") || "1",
    limit: searchParams.get("limit") || "20",
    search: searchParams.get("search") || undefined,
  });

  const type = (searchParams.get("type") as "invoice" | "credit_note" | "external_bill") || undefined;
  const merchantId = searchParams.get("merchantId") || undefined;

  const result = await listInvoices({
    merchantId,
    search: parsed.search,
    type,
    page: parsed.page,
    limit: parsed.limit,
  });

  return NextResponse.json(result);
});

export const POST = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  requireAdminPermission(session, "invoices.write");

  const ip = getClientIp(req);
  const rateLimitRes = await checkRateLimit(`admin_invoice_upload:${session!.userId}`, 20, 60);
  if (!rateLimitRes.success) {
    return createRateLimitResponse(rateLimitRes.reset);
  }

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const merchantId = formData.get("merchantId") as string | null;
  const orderId = (formData.get("orderId") as string) || undefined;
  const billNo = formData.get("billNo") as string | null;
  const billDateStr = formData.get("billDate") as string | null;

  if (!file || !merchantId || !billNo || !billDateStr) {
    throw new AppError("file, merchantId, billNo, and billDate are required", 400);
  }

  const allowedTypes = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    throw new AppError("Only PDF or image files (PNG, JPEG, WebP) are allowed", 400);
  }

  const maxSize = 10 * 1024 * 1024;
  if (file.size > maxSize) {
    throw new AppError("File size cannot exceed 10 MB", 400);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const uploadResult = await uploadPrivateDocument(buffer, file.name, file.type);

  const bill = await createExternalBill({
    merchantId,
    orderId,
    billNo: billNo.trim(),
    billDate: new Date(billDateStr),
    fileId: uploadResult.publicId,
    fileName: file.name,
    fileSize: uploadResult.size,
    actorId: session!.userId,
  });

  await logAudit({
    actorId: session!.userId,
    actorRole: session!.adminRole || "admin",
    action: "bill.upload",
    entityType: "Bill",
    entityId: bill._id.toString(),
    ip,
  });

  // Best-effort notification email
  try {
    const merchant = await Merchant.findById(merchantId).select("userId businessName").lean();
    if (merchant) {
      const user = await User.findById(merchant.userId).select("email").lean();
      if (user?.email) {
        await sendEmail({
          to: user.email,
          subject: `New Invoice Uploaded: ${billNo} | EYEOPSY`,
          html: `
            <div style="font-family: sans-serif; padding: 20px;">
              <h2>New Invoice Available</h2>
              <p>An external invoice/bill <strong>${billNo}</strong> has been uploaded to your account.</p>
              <p>You can view and download it anytime from your Merchant Portal.</p>
            </div>
          `,
        });
      }
    }
  } catch (err) {
    console.error("[Email Error]: Failed to send external bill notification email", err);
  }

  return NextResponse.json({ success: true, bill });
});
