"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Bell, BellOff, BellRing, Smartphone, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client-api";

/**
 * Dashboard-wide alerts: whatever page staff are on, a new order, room
 * request, party enquiry or contact message plays a chime, shows a toast and
 * puts the waiting count in the browser tab title. Room requests that are
 * still waiting chime again every few minutes. "Notifications on this device"
 * adds phone and desktop notifications through web push, which also work when
 * the dashboard is closed.
 */

export type InboxCounts = {
  Inquiries: number;
  messages: number;
  bookings: number;
  orders: number;
  latest: { order: string | null; booking: string | null; enquiry: string | null; message: string | null };
};

const SOUND_KEY = "lh-admin-sound";
const NOTIFY_KEY = "lh-admin-notify";
const POLL_MS = 10_000;
/** Waiting room requests chime again this often. */
const REMIND_MS = 3 * 60_000;
const SW_URL = "/admin-sw.js";
const SW_SCOPE = "/admin";

// ---------- Tiny shared store (sound and device state) ----------

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

const store = {
  get: (key: string) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set: (key: string, value: string) => {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* storage blocked */
    }
  },
};

// ---------- Sound ----------

let audio: AudioContext | null = null;

function context() {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  if (!audio) {
    audio = new AudioContext();
    audio.onstatechange = emit;
  }
  return audio;
}

/** Browsers only allow sound after the person has clicked or typed on the page. */
function unlock() {
  const ctx = context();
  if (ctx && ctx.state === "suspended") void ctx.resume().then(emit, () => undefined);
}

/** A short two-tone chime, played twice, made with Web Audio (no sound file needed). */
export function chime() {
  const ctx = context();
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") void ctx.resume();
    [880, 1320, 880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = "sine";
      const t = ctx.currentTime + i * 0.22 + (i > 1 ? 0.35 : 0);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  } catch {
    /* audio blocked */
  }
}

const readSound = () => store.get(SOUND_KEY) !== "off"; // on unless turned off

export function setSoundEnabled(on: boolean) {
  store.set(SOUND_KEY, on ? "on" : "off");
  emit();
  if (on) chime(); // the click also unlocks audio
}

/** Sound preference, shared by every component that shows or uses it. */
export function useSoundEnabled() {
  return useSyncExternalStore(subscribe, readSound, () => true);
}

/** True while sound is wanted but the browser is still waiting for a click. */
function useSoundLocked() {
  return useSyncExternalStore(
    subscribe,
    () => audio?.state === "suspended",
    () => false,
  );
}

// ---------- Device notifications (web push, with an in-page fallback) ----------

type Device = {
  /** The browser can show notifications at all. */
  supported: boolean;
  permission: NotificationPermission;
  /** The server has push keys, so alerts arrive even with the dashboard closed. */
  pushReady: boolean;
  /** This device is registered for push. */
  subscribed: boolean;
  /** Staff turned notifications on for this device. */
  wanted: boolean;
  /** iPhone or iPad opened in Safari rather than the installed app: push needs the app. */
  needsInstall: boolean;
  busy: boolean;
};

let device: Device = {
  supported: false,
  permission: "default",
  pushReady: false,
  subscribed: false,
  wanted: false,
  needsInstall: false,
  busy: false,
};
const SERVER_DEVICE = device;
const setDevice = (patch: Partial<Device>) => {
  device = { ...device, ...patch };
  emit();
};

let registration: Promise<ServiceWorkerRegistration | null> | null = null;
let publicKey: string | null = null;

const isIos = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

function keyBytes(base64: string) {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

async function saveSubscription(sub: PushSubscription) {
  const json = sub.toJSON();
  await api("/admin/push/subscribe", { body: { endpoint: json.endpoint, keys: json.keys } });
}

/** Register the service worker and pick up this device's current state. Runs once per page load. */
function initDevice() {
  if (registration || typeof window === "undefined") return;
  const supported = "Notification" in window && "serviceWorker" in navigator;
  const wanted = store.get(NOTIFY_KEY) === "on";
  setDevice({
    supported,
    wanted,
    permission: supported ? Notification.permission : "denied",
    needsInstall: isIos() && !isStandalone(),
  });
  if (!supported) {
    registration = Promise.resolve(null);
    return;
  }
  registration = navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE, updateViaCache: "none" }).catch(() => null);
  void (async () => {
    const reg = await registration;
    publicKey = await api<{ publicKey: string | null }>("/admin/push/key")
      .then((r) => r.publicKey)
      .catch(() => null);
    const pushReady = !!publicKey && !!reg && "PushManager" in window;
    let sub = pushReady ? await reg!.pushManager.getSubscription() : null;
    if (sub && !wanted) {
      await sub.unsubscribe().catch(() => undefined);
      sub = null;
    }
    // Keys added after notifications were turned on: subscribe now, no prompt needed.
    if (!sub && pushReady && wanted && Notification.permission === "granted") {
      sub = await reg!.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey!) }).catch(() => null);
    }
    // Re-save on every load, so the device belongs to whoever is signed in now.
    if (sub) await saveSubscription(sub).catch(() => undefined);
    setDevice({ pushReady, subscribed: !!sub });
  })();
}

export function useDevice() {
  return useSyncExternalStore(subscribe, () => device, () => SERVER_DEVICE);
}

/** Turn notifications on for this device. Must run from a click (browsers ask permission only then). */
export async function enableNotifications() {
  if (!device.supported) return;
  setDevice({ busy: true });
  try {
    const permission = await Notification.requestPermission();
    setDevice({ permission });
    if (permission !== "granted") {
      toast.error("Notifications are blocked for this site. Allow them in your browser's site settings, then try again.");
      return;
    }
    store.set(NOTIFY_KEY, "on");
    setDevice({ wanted: true });
    const reg = await registration;
    if (publicKey && reg && "PushManager" in window) {
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) }));
      await saveSubscription(sub);
      setDevice({ subscribed: true });
    }
    toast.success("Notifications are on for this device.");
  } catch {
    toast.error("Couldn't turn on notifications on this device. Please try again.");
  } finally {
    setDevice({ busy: false });
  }
}

/** Turn notifications off for this device (also used when signing out). */
export async function disableNotifications() {
  store.set(NOTIFY_KEY, "off");
  setDevice({ wanted: false, busy: true });
  try {
    const reg = await registration;
    const sub = await reg?.pushManager?.getSubscription();
    if (sub) {
      await api("/admin/push/unsubscribe", { body: { endpoint: sub.endpoint } }).catch(() => undefined);
      await sub.unsubscribe().catch(() => undefined);
    }
  } finally {
    setDevice({ subscribed: false, busy: false });
  }
}

/** Stop this device getting alerts before signing out (a shared laptop shouldn't keep showing customer names). */
export async function forgetDevice() {
  if (!device.subscribed) return;
  await disableNotifications();
  store.set(NOTIFY_KEY, "on"); // the next person to sign in here gets it back without a prompt
}

/** Show a notification from the open dashboard (used when push isn't set up). */
async function showLocal(title: string, body: string, url: string, tag: string) {
  if (!device.wanted || device.permission !== "granted") return;
  const reg = await registration;
  const options: NotificationOptions = { body, tag, icon: "/icons/admin-192.png", badge: "/icons/admin-badge-96.png", data: { url }, requireInteraction: true };
  if (reg) await reg.showNotification(title, options).catch(() => undefined);
  else new Notification(title, options);
}

export async function sendTestNotification() {
  if (device.subscribed) {
    const { sent } = await api<{ sent: number }>("/admin/push/test", { method: "POST" });
    if (!sent) toast.error("The test didn't reach this device. Turn notifications off and on again.");
    else toast.success("Test sent. It should appear in a few seconds.");
  } else {
    await showLocal("Alerts are working", "This is how new orders, bookings and enquiries will appear.", "/admin", "test");
  }
}

// ---------- Watcher ----------

const KINDS = [
  { key: "order", label: "New order", href: "/admin" },
  { key: "booking", label: "New room booking request", href: "/admin/bookings" },
  { key: "enquiry", label: "New party enquiry", href: "/admin/inbox" },
  { key: "message", label: "New contact message", href: "/admin/inbox?tab=messages" },
] as const;

export function useInboxCounts() {
  return useQuery({
    queryKey: ["inbox-counts"],
    queryFn: () => api<InboxCounts>("/admin/inbox/counts"),
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: true,
  });
}

export function AlertWatcher() {
  const router = useRouter();
  const pathname = usePathname();
  const counts = useInboxCounts();
  const sound = useSoundEnabled();
  const seen = useRef<InboxCounts["latest"] | null>(null);
  // Latest values for the reminder timer, which outlives renders.
  const waitingBookings = useRef(0);
  const soundRef = useRef(sound);
  useEffect(() => {
    waitingBookings.current = counts.data?.bookings ?? 0;
    soundRef.current = sound;
  }, [counts.data, sound]);

  // Unlock audio on the first click or key press, and set up device notifications.
  useEffect(() => {
    context();
    emit();
    initDevice();
    const onInput = () => unlock();
    window.addEventListener("pointerdown", onInput);
    window.addEventListener("keydown", onInput);
    return () => {
      window.removeEventListener("pointerdown", onInput);
      window.removeEventListener("keydown", onInput);
    };
  }, []);

  // Something new arrived since the last check.
  useEffect(() => {
    const latest = counts.data?.latest;
    if (!latest) return;
    const before = seen.current;
    seen.current = latest;
    if (!before) return; // first load: only things that arrive from now on

    const fresh = KINDS.filter(({ key }) => latest[key] && (!before[key] || latest[key]! > before[key]!));
    if (!fresh.length) return;
    if (sound) chime();
    for (const kind of fresh) {
      toast.info(kind.label, {
        duration: 60_000,
        action: { label: "View", onClick: () => router.push(kind.href) },
      });
      // With push, the service worker already shows it; otherwise show it from here when the tab is hidden.
      if (!device.subscribed && document.hidden) void showLocal(kind.label, "Open the dashboard to see it.", kind.href, kind.key);
    }
  }, [counts.data, sound, router]);

  // Room requests nobody has answered yet: remind every few minutes until they are.
  useEffect(() => {
    const timer = setInterval(() => {
      const n = waitingBookings.current;
      if (!n) return;
      const label = `${n} room ${n === 1 ? "request is" : "requests are"} still waiting for an answer`;
      if (soundRef.current) chime();
      toast.warning(label, {
        id: "waiting-bookings",
        duration: REMIND_MS - 5_000,
        action: { label: "View", onClick: () => router.push("/admin/bookings") },
      });
      if (!device.subscribed && document.hidden) void showLocal("Room request waiting", label, "/admin/bookings", "waiting-bookings");
    }, REMIND_MS);
    return () => clearInterval(timer);
  }, [router]);

  // "(3) Orders | Legends Hut admin" in the browser tab while things are waiting.
  const waiting = counts.data
    ? counts.data.orders + counts.data.bookings + counts.data.Inquiries + counts.data.messages
    : 0;
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\) /, "");
    document.title = waiting ? `(${waiting}) ${base}` : base;
  }, [waiting, pathname]);

  return null;
}

// ---------- Controls ----------

export function SoundToggle() {
  const sound = useSoundEnabled();
  const locked = useSoundLocked();
  return (
    <div className="space-y-1">
      <Button
        variant="ghost"
        size="sm"
        className="w-full justify-start"
        onClick={() => setSoundEnabled(!sound)}
        aria-pressed={sound}
      >
        {sound ? <Bell aria-hidden="true" /> : <BellOff aria-hidden="true" />}
        {sound ? "Sound alerts on" : "Sound alerts off"}
      </Button>
      {sound && locked && (
        <button
          type="button"
          onClick={() => chime()}
          className="flex w-full items-center gap-2 rounded-md bg-gold/15 px-3 py-2 text-left text-xs font-medium text-gold"
        >
          <Volume2 className="size-4 shrink-0" aria-hidden="true" />
          Click here to allow sound in this browser
        </button>
      )}
    </div>
  );
}

/** Compact sidebar switch for notifications on this device. */
export function NotificationToggle() {
  const d = useDevice();
  if (!d.supported && !d.needsInstall) return null;
  const on = d.wanted && d.permission === "granted";
  if (d.needsInstall) {
    return (
      <a href="/admin/account#alerts" className="flex items-center gap-2 rounded-md px-3 py-2 text-xs text-muted-foreground hover:text-foreground">
        <Smartphone className="size-4 shrink-0" aria-hidden="true" /> Get alerts on this phone
      </a>
    );
  }
  return (
    <Button
      variant="ghost"
      size="sm"
      className="w-full justify-start"
      disabled={d.busy}
      aria-pressed={on}
      onClick={() => void (on ? disableNotifications() : enableNotifications())}
    >
      {on ? <BellRing aria-hidden="true" /> : <BellOff aria-hidden="true" />}
      {on ? "Notifications on" : "Turn on notifications"}
    </Button>
  );
}

/** Full explanation and controls, on the Account page. */
export function DeviceAlertsCard() {
  const d = useDevice();
  const on = d.wanted && d.permission === "granted";
  return (
    <section id="alerts" aria-labelledby="alerts-title" className="mt-6 space-y-4 rounded-lg border border-white/10 bg-card p-6">
      <h2 id="alerts-title" className="text-2xl font-bold">
        Alerts on this device
      </h2>
      <p className="text-sm text-muted-foreground">
        Get a notification on this phone or computer for every new order, room request, party enquiry and contact message,
        even when the dashboard is closed. Turn it on separately on each device you use.
      </p>

      {d.needsInstall ? (
        <div className="space-y-2 rounded-md bg-gold/10 p-4 text-sm">
          <p className="font-semibold text-gold">On iPhone or iPad, install the dashboard first</p>
          <ol className="list-decimal space-y-1 pl-5 text-foreground/90">
            <li>In Safari, tap the Share button.</li>
            <li>Tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</li>
            <li>Open <strong>Legends Admin</strong> from your home screen, sign in and come back to this page.</li>
          </ol>
        </div>
      ) : !d.supported ? (
        <p className="text-sm text-destructive">This browser can&apos;t show notifications. Try Chrome, Edge, Safari or Firefox.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={on ? "outline" : "default"}
              disabled={d.busy}
              onClick={() => void (on ? disableNotifications() : enableNotifications())}
            >
              {on ? <BellOff aria-hidden="true" /> : <BellRing aria-hidden="true" />}
              {on ? "Turn off notifications" : "Turn on notifications"}
            </Button>
            {on && (
              <Button variant="ghost" onClick={() => void sendTestNotification().catch(() => toast.error("Couldn't send the test."))}>
                Send a test
              </Button>
            )}
          </div>
          {d.permission === "denied" && (
            <p className="text-sm text-destructive">
              Notifications are blocked for this site. Open your browser&apos;s site settings (the icon next to the address),
              allow notifications, then reload this page.
            </p>
          )}
          {on && !d.pushReady && (
            <p className="text-sm text-muted-foreground">
              Notifications show while the dashboard is open in a tab. Alerts with the dashboard fully closed start once push
              keys are added to the server.
            </p>
          )}
          {on && d.pushReady && d.subscribed && (
            <p className="text-sm text-muted-foreground">This device gets alerts even when the dashboard is closed.</p>
          )}
        </>
      )}

      <details className="text-sm text-muted-foreground">
        <summary className="cursor-pointer font-medium text-foreground">Install the dashboard as an app</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><strong>Android (Chrome):</strong> menu ⋮ → <strong>Add to Home screen</strong> or <strong>Install app</strong>.</li>
          <li><strong>iPhone (Safari):</strong> Share → <strong>Add to Home Screen</strong>.</li>
          <li><strong>Computer (Chrome or Edge):</strong> the install icon at the right of the address bar.</li>
        </ul>
        <p className="mt-2">Keep the phone&apos;s notification sound on for this app so alerts are heard on a busy night.</p>
      </details>
    </section>
  );
}
