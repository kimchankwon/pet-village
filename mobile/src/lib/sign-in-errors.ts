export type SignInFlow = "signIn" | "signUp";

/**
 * What to tell someone whose sign-in failed, and what to do next. The server
 * hides why a password sign-in was refused (so nobody can probe for accounts),
 * so the fallback has to cover a wrong email or password too.
 */
export function signInErrorMessage(message: string | null, flow: SignInFlow): string {
  const text = message ?? "";
  if (/network|fetch|timed? ?out|offline/i.test(text)) return "Can't reach the village. Check your connection, then try again.";
  if (/already exists/i.test(text)) return "That email already has an account. Sign in instead.";
  if (flow === "signUp") return "Couldn't create that account. If you already have one, sign in instead.";
  if (/InvalidSecret|InvalidAccountId|Invalid password/i.test(text)) return "That email and password don't match. Check them, then try again.";
  return "That didn't work. Check your email and password, then try again.";
}

/** Google sign-in has no password to check: the only advice is to try again. */
export function googleErrorMessage(message: string | null): string {
  if (/network|fetch|timed? ?out|offline/i.test(message ?? "")) return "Can't reach the village. Check your connection, then try again.";
  return "Google sign-in didn't finish. Try again.";
}
