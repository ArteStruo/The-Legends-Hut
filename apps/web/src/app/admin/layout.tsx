import type { Metadata, Viewport } from "next";
import { AdminProviders } from "@/components/admin/admin-shell";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s | Legends Hut admin" },
  robots: { index: false, follow: false },
  // Staff can install the dashboard as an app (phone home screen or desktop) to get push alerts.
  manifest: "/admin.webmanifest",
  applicationName: "Legends Admin",
  appleWebApp: { capable: true, title: "Legends Admin", statusBarStyle: "black-translucent" },
  icons: { apple: "/icons/admin-apple-180.png" },
};

export const viewport: Viewport = { themeColor: "#0b0b0b" };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AdminProviders>{children}</AdminProviders>;
}
