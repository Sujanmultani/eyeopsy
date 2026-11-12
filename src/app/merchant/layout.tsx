import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getServerSession } from "@/server/lib/auth";
import MerchantLayoutClient from "./MerchantLayoutClient";

export const metadata: Metadata = {
  title: "Merchant Portal | EYEOPSY",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function MerchantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const headerList = await headers();
  const pathname = headerList.get("x-pathname") || "";

  // 1. /merchant/signup and /merchant/terms are public pages with their own headers
  if (
    pathname === "/merchant/signup" ||
    pathname.startsWith("/merchant/signup") ||
    pathname === "/merchant/terms" ||
    pathname.startsWith("/merchant/terms")
  ) {
    return <>{children}</>;
  }

  // 2. /merchant/application-status is a standalone status tracking page with its own header
  if (
    pathname === "/merchant/application-status" ||
    pathname.startsWith("/merchant/application-status")
  ) {
    return <>{children}</>;
  }

  const session = await getServerSession();
  if (!session || session.role !== "merchant") {
    // If an unauthenticated user somehow reached this layout without x-pathname,
    // middleware already protects all other merchant routes by redirecting to /login.
    // The only unauthenticated path permitted through middleware is /merchant/signup.
    if (!pathname) {
      return <>{children}</>;
    }
    redirect("/login");
  }

  return (
    <MerchantLayoutClient session={session}>
      {children}
    </MerchantLayoutClient>
  );
}
