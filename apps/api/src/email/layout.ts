/**
 * Shared email building blocks in The Legends Hut's black, white and gold.
 * Table-based with inline styles so they render in Gmail, Outlook and Apple Mail.
 * Every customer-supplied value must go through esc().
 */

export const BRAND = {
  bg: '#0b0b0b',
  card: '#161616',
  line: '#2a2a2a',
  ink: '#f5f3ee',
  muted: '#a8a29e',
  gold: '#d4a537',
  onGold: '#0b0b0b',
  danger: '#ef8a87',
  ok: '#6ee7b7',
  font: "'Barlow', 'Segoe UI', Helvetica, Arial, sans-serif",
  display: "'Barlow Condensed', 'Arial Narrow', 'Segoe UI', Helvetica, Arial, sans-serif",
} as const;

export const esc = (s: string | number | null | undefined) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const nl2br = (s: string) => esc(s).replace(/\r?\n/g, '<br>');

export type Footer = { address: string; phone: string; phoneTel: string; whatsapp: string; web: string; hours: string[] };

export const heading = (text: string, accent?: string) =>
  `<h1 style="margin:0 0 12px;font-family:${BRAND.display};font-size:34px;line-height:1.05;font-weight:800;text-transform:uppercase;color:${BRAND.ink};letter-spacing:0.5px">${esc(text)}${
    accent ? ` <span style="color:${BRAND.gold}">${esc(accent)}</span>` : ''
  }</h1>`;

export const p = (html: string, muted = false) =>
  `<p style="margin:0 0 14px;font-family:${BRAND.font};font-size:16px;line-height:1.6;color:${muted ? BRAND.muted : BRAND.ink}">${html}</p>`;

export const label = (text: string) =>
  `<p style="margin:24px 0 8px;font-family:${BRAND.display};font-size:15px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:${BRAND.gold}">${esc(text)}</p>`;

/** A status pill, e.g. CONFIRMED in green or NOT CONFIRMED YET in gold. */
export const badge = (text: string, tone: 'gold' | 'ok' | 'danger' = 'gold') => {
  const color = tone === 'ok' ? BRAND.ok : tone === 'danger' ? BRAND.danger : BRAND.gold;
  return `<p style="margin:0 0 18px"><span style="display:inline-block;padding:6px 12px;border:1px solid ${color};border-radius:4px;font-family:${BRAND.display};font-size:14px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:${color}">${esc(text)}</span></p>`;
};

/** Label/value rows. Values are escaped. */
export const details = (rows: [string, string | number | null | undefined][]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 8px">${rows
    .filter(([, v]) => v !== null && v !== undefined && v !== '')
    .map(
      ([k, v]) =>
        `<tr><td style="padding:9px 0;border-bottom:1px solid ${BRAND.line};font-family:${BRAND.font};font-size:15px;color:${BRAND.muted};width:42%;vertical-align:top">${esc(k)}</td><td style="padding:9px 0;border-bottom:1px solid ${BRAND.line};font-family:${BRAND.font};font-size:15px;color:${BRAND.ink};font-weight:600;vertical-align:top">${nl2br(String(v))}</td></tr>`,
    )
    .join('')}</table>`;

export type Line = { qty: number; name: string; variant?: string | null; amount: string };

export const itemsTable = (lines: Line[], totalLabel: string, total: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 8px">${lines
    .map(
      (l) =>
        `<tr><td style="padding:9px 0;border-bottom:1px solid ${BRAND.line};font-family:${BRAND.font};font-size:15px;color:${BRAND.ink}"><span style="color:${BRAND.gold};font-weight:700">${l.qty}&times;</span> ${esc(l.name)}${
          l.variant ? ` <span style="color:${BRAND.muted}">(${esc(l.variant)})</span>` : ''
        }</td><td align="right" style="padding:9px 0;border-bottom:1px solid ${BRAND.line};font-family:${BRAND.font};font-size:15px;color:${BRAND.ink};white-space:nowrap">${esc(l.amount)}</td></tr>`,
    )
    .join('')}<tr><td style="padding:14px 0 0;font-family:${BRAND.display};font-size:20px;font-weight:800;text-transform:uppercase;color:${BRAND.ink}">${esc(totalLabel)}</td><td align="right" style="padding:14px 0 0;font-family:${BRAND.display};font-size:26px;font-weight:800;color:${BRAND.gold};white-space:nowrap">${esc(total)}</td></tr></table>`;

export const button = (text: string, href: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 8px"><tr><td style="border-radius:6px;background:${BRAND.gold}"><a href="${esc(href)}" style="display:inline-block;padding:14px 26px;font-family:${BRAND.font};font-size:16px;font-weight:700;color:${BRAND.onGold};text-decoration:none;border-radius:6px">${esc(text)}</a></td></tr></table>`;

/** Highlighted box for a reason or a note from staff. Text is escaped. */
export const note = (title: string, text: string, tone: 'gold' | 'danger' = 'gold') => {
  const color = tone === 'danger' ? BRAND.danger : BRAND.gold;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0"><tr><td style="padding:14px 16px;border-left:3px solid ${color};background:#1f1d18;border-radius:4px"><p style="margin:0 0 4px;font-family:${BRAND.display};font-size:14px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:${color}">${esc(title)}</p><p style="margin:0;font-family:${BRAND.font};font-size:15px;line-height:1.6;color:${BRAND.ink}">${nl2br(text)}</p></td></tr></table>`;
};

export function layout(opts: { preheader: string; body: string; footer: Footer; title: string }) {
  const f = opts.footer;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light">
<meta name="supported-color-schemes" content="dark light">
<title>${esc(opts.title)}</title>
<style>
  @media (max-width:600px){ .lh-card{padding:24px 20px !important} .lh-wrap{padding:16px 10px !important} }
  a{color:${BRAND.gold}}
</style>
</head>
<body style="margin:0;padding:0;background:${BRAND.bg}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(opts.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.bg}">
<tr><td class="lh-wrap" align="center" style="padding:32px 16px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
    <tr><td align="center" style="padding:0 0 20px">
      <a href="${esc(f.web)}" style="text-decoration:none">
        <img src="${esc(f.web)}/images/logo.jpg" width="72" height="72" alt="The Legends Hut" style="display:block;border-radius:50%;border:1px solid #333">
      </a>
      <p style="margin:12px 0 0;font-family:${BRAND.display};font-size:20px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:${BRAND.ink}">The Legends <span style="color:${BRAND.gold}">Hut</span></p>
      <p style="margin:2px 0 0;font-family:${BRAND.display};font-size:13px;letter-spacing:2px;text-transform:uppercase;color:${BRAND.muted}">Where champions dine</p>
    </td></tr>
    <tr><td class="lh-card" style="background:${BRAND.card};border:1px solid ${BRAND.line};border-top:3px solid ${BRAND.gold};border-radius:8px;padding:36px 36px 28px">
      ${opts.body}
    </td></tr>
    <tr><td align="center" style="padding:24px 12px 0">
      <p style="margin:0 0 6px;font-family:${BRAND.font};font-size:13px;line-height:1.6;color:${BRAND.muted}">${esc(f.address)}</p>
      <p style="margin:0 0 6px;font-family:${BRAND.font};font-size:13px;line-height:1.6;color:${BRAND.muted}">${f.hours.map(esc).join(' &middot; ')}</p>
      <p style="margin:0 0 6px;font-family:${BRAND.font};font-size:13px;line-height:1.6">
        <a href="tel:${esc(f.phoneTel)}" style="color:${BRAND.gold};text-decoration:none">${esc(f.phone)}</a>
        <span style="color:${BRAND.muted}"> &middot; </span>
        <a href="https://wa.me/${esc(f.whatsapp)}" style="color:${BRAND.gold};text-decoration:none">WhatsApp us</a>
        <span style="color:${BRAND.muted}"> &middot; </span>
        <a href="${esc(f.web)}" style="color:${BRAND.gold};text-decoration:none">Website</a>
      </p>
      <p style="margin:12px 0 0;font-family:${BRAND.font};font-size:12px;color:#77716b">You're receiving this because you used our website. Reply to this email to reach us.</p>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}
