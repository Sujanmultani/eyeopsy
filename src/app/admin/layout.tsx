import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerSession } from "@/server/lib/auth";
import AdminLayoutClient from "./AdminLayoutClient";

export const metadata: Metadata = {
  title: "Admin Portal | EYEOPSY",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (!session || session.role !== "admin") {
    redirect("/login");
  }

  return (
    <AdminLayoutClient adminEmail={session.email} adminRole={session.adminRole || "super_admin"}>
      {children}
    </AdminLayoutClient>
  );
}
