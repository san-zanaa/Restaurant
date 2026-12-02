/**
 * Friendly copy for the `?error=` values Better Auth appends to the callback
 * URL when an OAuth round-trip fails. Kept free of server dependencies so every
 * sign-in surface (`/signin`, `/staff-onboard`) can show the same wording.
 */
const OAUTH_ERRORS: Record<string, string> = {
  access_denied: "You cancelled the sign-in before it finished.",
  provider_not_found: "That sign-in provider is not enabled for this app.",
  state_not_found: "That sign-in link expired. Please try again.",
  no_code: "The provider did not send a confirmation code. Please try again.",
  no_callback_url: "Sign-in could not finish. Please try again.",
  invalid_callback_request: "That sign-in response was not valid. Please try again.",
};

export function describeOAuthError(code?: string) {
  if (!code) return "";
  // Unknown codes get a generic line rather than echoing the provider's text.
  return OAUTH_ERRORS[code] ?? "Sign-in with that provider failed. Please try again.";
}
