/**
 * Password reset: the sign-in callback sets this cookie when someone arrives
 * from a reset email, and /reset-password only opens while it's there.
 * Anyone else who is signed in changes their password on their profile.
 */
export const RECOVERY_COOKIE = "sj24-recovery";

/** How long a reset link's session may choose a new password. */
export const RECOVERY_SECONDS = 15 * 60;
