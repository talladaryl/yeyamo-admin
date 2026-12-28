import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AdminShell } from "@/components/admin-shell";
import { AdminProviders } from "@/components/admin/admin-providers";

import "./admin.css";
import "./shell.css";
import "./flat-stat.css";
import "./fields.css";

export const metadata: Metadata = {
  title: "YeYamo Administration",
  description: "Dashboard administrateur YeYamo"
};

export default function AdminLayout({
  children
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <AdminProviders>
      <AdminShell>{children}</AdminShell>
    </AdminProviders>
  );
}
