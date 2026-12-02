import type { Metadata } from "next";
import { AdminProviders } from "@/components/admin/admin-shell";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s | Legends Hut admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AdminProviders>{children}</AdminProviders>;
}
