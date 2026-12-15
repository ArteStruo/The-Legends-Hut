/* Service worker for the staff dashboard (scope /admin): shows push alerts
   for new orders, room requests and enquiries, and opens the right page when
   one is tapped. It does not cache anything. */

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "The Legends Hut", body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "The Legends Hut";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      tag: data.tag || undefined,
      renotify: !!data.tag,
      requireInteraction: true,
      icon: "/icons/admin-192.png",
      badge: "/icons/admin-badge-96.png",
      vibrate: [200, 100, 200, 100, 300],
      data: { url: data.url || "/admin" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/admin", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows.find((w) => new URL(w.url).pathname.startsWith("/admin"));
      if (open) {
        await open.focus();
        if ("navigate" in open) return open.navigate(target).catch(() => undefined);
        return undefined;
      }
      return self.clients.openWindow(target);
    })(),
  );
});
