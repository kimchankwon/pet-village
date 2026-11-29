/** Deep-link scheme of the Pet Village mobile app (mobile/app.json). */
export const APP_SCHEME = "petvillage://";

const EXPO_DEV = /^exp:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3})(:\d+)?([/?]|$)/;
const LOCALHOST = /^http:\/\/localhost(:\d+)?(\/|$|\?)/;

/**
 * Where Convex Auth may send a browser after OAuth. Relative paths resolve
 * against SITE_URL, as the default did; the mobile app's scheme and Expo dev
 * URLs are allowed so native Google sign-in can hand the code back.
 */
export function resolveAuthRedirect(redirectTo: string, siteUrl: string | undefined): string {
  if (redirectTo.startsWith("/") && !redirectTo.startsWith("//")) return `${siteUrl ?? ""}${redirectTo}`;
  const allowed =
    (siteUrl !== undefined && (redirectTo === siteUrl || redirectTo.startsWith(`${siteUrl}/`) || redirectTo.startsWith(`${siteUrl}?`))) ||
    redirectTo.startsWith(APP_SCHEME) ||
    LOCALHOST.test(redirectTo) ||
    EXPO_DEV.test(redirectTo);
  if (allowed) return redirectTo;
  throw new Error(`Invalid redirectTo: ${redirectTo}`);
}
