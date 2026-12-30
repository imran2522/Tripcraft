const FALLBACK_REDIRECT = "/trips";
const REDIRECT_ORIGIN = "https://tripcraft.invalid";

export function safeRedirect(callbackUrl: string | undefined): string {
  if (
    !callbackUrl?.startsWith("/") ||
    callbackUrl.startsWith("//") ||
    callbackUrl.startsWith("/\\")
  ) {
    return FALLBACK_REDIRECT;
  }

  return new URL(callbackUrl, REDIRECT_ORIGIN).origin === REDIRECT_ORIGIN
    ? callbackUrl
    : FALLBACK_REDIRECT;
}
