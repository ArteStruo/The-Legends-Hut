const lkr = new Intl.NumberFormat("en-LK", {
  maximumFractionDigits: 0,
});

/** Formats a whole-rupee amount, e.g. 1450 -> "Rs. 1,450". */
export function formatLKR(amount: number) {
  return `Rs. ${lkr.format(amount)}`;
}

/** "10:00" -> "10 AM", "02:00" -> "2 AM", "13:30" -> "1:30 PM" */
export function formatTime(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return m ? `${hour}:${String(m).padStart(2, "0")} ${suffix}` : `${hour} ${suffix}`;
}
