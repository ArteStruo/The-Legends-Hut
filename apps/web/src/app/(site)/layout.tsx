import { Suspense } from "react";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { BasketSheet } from "@/components/site/basket-sheet";
import { BasketHydrator } from "@/components/site/basket-hydrator";
import { Toaster } from "@/components/ui/sonner";
import { ActionBar } from "@/components/site/action-bar";
import { WhatsAppButton } from "@/components/site/whatsapp-button";
import { SettingsProvider } from "@/components/site/settings-provider";
import { getSettings } from "@/lib/data";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const settings = await getSettings();
  return (
    <SettingsProvider value={settings}>
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-gold px-4 py-2 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Suspense fallback={<div className="h-16 border-b border-white/10 sm:h-18" />}>
        <Header />
      </Suspense>
      <main id="main" className="flex flex-1 flex-col">
        {children}
      </main>
      <Footer hours={settings.hours} />
      <Suspense fallback={null}>
        <ActionBar />
      </Suspense>
      <Suspense fallback={null}>
        <WhatsAppButton />
      </Suspense>
      <BasketSheet />
      <BasketHydrator />
      <Toaster theme="dark" position="top-center" richColors />
    </SettingsProvider>
  );
}
