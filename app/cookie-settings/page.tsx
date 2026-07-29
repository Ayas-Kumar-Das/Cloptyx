import { CookieSettings } from "@/components/privacy/CookieSettings";
import { CookieConsentProvider } from "@/components/privacy/CookieConsentProvider";

export default function CookieSettingsPage() {
  return <CookieConsentProvider><CookieSettings /></CookieConsentProvider>;
}
