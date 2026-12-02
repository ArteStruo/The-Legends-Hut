/**
 * Settings that admins will manage from the dashboard.
 * TODO(admin): load these from the settings API once the admin dashboard exists.
 */

export type HappyHours = {
  /** e.g. "Monday to Thursday" */
  days: string;
  /** 24h "HH:MM" */
  from: string;
  to: string;
};

/**
 * Happy hours for the private rooms, when the lower minimum bill applies.
 * null until an admin sets them; the site then asks guests to check with us.
 */
export const happyHours: HappyHours | null = null;
