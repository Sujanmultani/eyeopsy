import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { getShipmentByOrderId, createOrUpdateShipment } from "@/server/services/shipments";
import { checkRateLimit, createRateLimitResponse } from "@/server/lib/rate-limit";
import { withApiErrors } from "@/server/lib/errors";
import { requireAdminPermission } from "@/server/lib/permissions";
import { getClientIp } from "@/server/lib/ip";
import { z } from "zod";

const shipmentInputSchema = z.object({
  courier: z.string().trim().min(2, "Courier name is required"),
  awb: z.string().trim().min(3, "AWB / Tracking number is required"),
  trackingUrl: z.string().trim().optional(),
  status: z.enum([
    "manifested",
    "picked_up",
    "in_transit",
    "out_for_delivery",
    "delivered",
    "rto_initiated",
    "rto_delivered",
  ]),
  note: z.string().optional(),
});

export const GET = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "orders.read");

    const { id } = await params;
    const shipment = await getShipmentByOrderId(id);

    return NextResponse.json({ shipment });
  }
);

export const POST = withApiErrors(
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const session = await getServerSession();
    requireAdminPermission(session, "orders.ship");

    const ip = getClientIp(req);
    const rateLimitRes = await checkRateLimit(`admin_shipment:${session!.userId}`, 30, 60);
    if (!rateLimitRes.success) {
      return createRateLimitResponse(rateLimitRes.reset);
    }

    const { id } = await params;
    const body = await req.json();
    const validated = shipmentInputSchema.parse(body);

    const shipment = await createOrUpdateShipment({
      orderId: id,
      courier: validated.courier,
      awb: validated.awb,
      trackingUrl: validated.trackingUrl,
      status: validated.status,
      note: validated.note,
      adminId: session!.userId,
      ip,
    });

    return NextResponse.json({
      success: true,
      shipment,
    });
  }
);
