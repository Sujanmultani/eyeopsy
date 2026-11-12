import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/server/lib/auth";
import { connectToDatabase } from "@/server/lib/db";
import { Merchant } from "@/server/models/Merchant";
import { Order } from "@/server/models/Order";
import { Product } from "@/server/models/Product";
import { Quotation } from "@/server/models/Quotation";
import { Invoice } from "@/server/models/Invoice";
import { withApiErrors } from "@/server/lib/errors";
import { hasAdminPermission, AdminRole } from "@/server/lib/permissions";
import { escapeRegex } from "@/server/lib/search";

export const GET = withApiErrors(async (req: NextRequest) => {
  const session = await getServerSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = req.nextUrl;
  const q = searchParams.get("q") || "";
  if (!q.trim()) {
    return NextResponse.json({
      merchants: [],
      orders: [],
      products: [],
      quotations: [],
      invoices: [],
    });
  }

  const escaped = escapeRegex(q, 100);
  const regex = new RegExp(escaped, "i");
  const role = (session.adminRole as AdminRole) || "super_admin";

  await connectToDatabase();

  const [merchants, orders, products, quotations, invoices] = await Promise.all([
    hasAdminPermission(role, "merchants.read")
      ? Merchant.find({
          $or: [
            { businessName: regex },
            { merchantCode: regex },
            { gstin: regex },
            { applicationId: regex },
          ],
        })
          .limit(5)
          .select("businessName merchantCode applicationId status")
          .lean()
      : [],

    hasAdminPermission(role, "orders.read")
      ? Order.find({ orderNo: regex })
          .limit(5)
          .select("orderNo grandTotalPaise status paymentStatus createdAt")
          .lean()
      : [],

    hasAdminPermission(role, "catalogue.read")
      ? Product.find({
          $or: [{ name: regex }, { sku: regex }, { brand: regex }],
        })
          .limit(5)
          .select("name sku brand status")
          .lean()
      : [],

    hasAdminPermission(role, "quotations.read")
      ? Quotation.find({ quotationNo: regex })
          .limit(5)
          .select("quotationNo grandTotalPaise status validTill")
          .lean()
      : [],

    hasAdminPermission(role, "invoices.read")
      ? Invoice.find({
          $or: [{ invoiceNo: regex }, { "externalBill.billNo": regex }],
        })
          .limit(5)
          .select("invoiceNo orderNo type grandTotalPaise createdAt")
          .lean()
      : [],
  ]);

  return NextResponse.json({
    merchants: merchants.map((m) => ({
      id: m._id.toString(),
      title: m.businessName,
      subtitle: `Code: ${m.merchantCode || m.applicationId || "Pending"} (${m.status})`,
      href: `/admin/merchants/${m._id}`,
    })),
    orders: orders.map((o) => ({
      id: o._id.toString(),
      title: `Order ${o.orderNo}`,
      subtitle: `${o.status} • ₹${(o.grandTotalPaise / 100).toLocaleString("en-IN")}`,
      href: `/admin/orders/${o._id}`,
    })),
    products: products.map((p) => ({
      id: p._id.toString(),
      title: p.name,
      subtitle: `SKU: ${p.sku} • ${p.brand}`,
      href: `/admin/products/${p._id}`,
    })),
    quotations: quotations.map((q) => ({
      id: q._id.toString(),
      title: `Quotation ${q.quotationNo}`,
      subtitle: `${q.status} • ₹${(q.grandTotalPaise / 100).toLocaleString("en-IN")}`,
      href: `/admin/quotations/${q._id}`,
    })),
    invoices: invoices.map((i) => ({
      id: i._id.toString(),
      title: `${i.type.toUpperCase()}: ${i.invoiceNo}`,
      subtitle: `₹${(((i.immutableSnapshot?.grandTotalPaise || 0) / 100)).toLocaleString("en-IN")}`,
      href: `/admin/invoices`,
    })),
  });
});
