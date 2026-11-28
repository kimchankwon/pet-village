import Google from "@auth/core/providers/google";
import { Password } from "@convex-dev/auth/providers/Password";
import { convexAuth } from "@convex-dev/auth/server";
import { resolveAuthRedirect } from "./lib/authRedirect";

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [Google, Password],
  callbacks: {
    async redirect({ redirectTo }) {
      return resolveAuthRedirect(redirectTo, process.env.SITE_URL);
    },
  },
});
