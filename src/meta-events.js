import { Platform } from "react-native";
import { AppEventsLogger, Settings } from "react-native-fbsdk-next";
import { apiUrl } from "./api-client";

// Meta (Facebook) SDK for Meta Ads app-install tracking and app events.
// The App ID and client token come from the server (editable in the admin panel → Meta Ads).
// The values built into app.json are used when the server cannot be reached.
// App install and app open are logged automatically once the SDK starts (AutoLogAppEventsEnabled).
// Every call is wrapped so analytics can never break sign-up or checkout.

const CONFIG_TIMEOUT_MS = 4000;
let ready = null;

async function fetchMetaConfig() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONFIG_TIMEOUT_MS);
  try {
    const response = await fetch(apiUrl("/public/app-config"), { signal: controller.signal });
    if (!response.ok) return null;
    const result = await response.json();
    return result?.meta || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Resolves to true when the SDK is running and events can be sent.
export function startMetaSdk() {
  if (ready) return ready;
  if (Platform.OS !== "android") {
    ready = Promise.resolve(false);
    return ready;
  }
  ready = (async () => {
    const meta = await fetchMetaConfig();
    try {
      if (meta?.enabled === false) {
        Settings.setAutoLogAppEventsEnabled(false);
        return false;
      }
      if (meta?.appId) Settings.setAppID(String(meta.appId));
      if (meta?.clientToken) Settings.setClientToken(String(meta.clientToken));
      Settings.setAutoLogAppEventsEnabled(true);
      Settings.setAdvertiserIDCollectionEnabled(true);
      Settings.initializeSDK();
      return true;
    } catch {
      return false;
    }
  })();
  return ready;
}

export async function logMetaRegistration(method) {
  try {
    if (!(await startMetaSdk())) return;
    AppEventsLogger.logEvent(AppEventsLogger.AppEvents.CompletedRegistration, {
      [AppEventsLogger.AppEventParams.RegistrationMethod]: method,
    });
  } catch {}
}

export async function logMetaPurchase(amountInr, planKey) {
  const amount = Number(amountInr);
  if (!Number.isFinite(amount) || amount <= 0) return;
  try {
    if (!(await startMetaSdk())) return;
    AppEventsLogger.logPurchase(amount, "INR", {
      [AppEventsLogger.AppEventParams.ContentID]: String(planKey || ""),
      [AppEventsLogger.AppEventParams.ContentType]: "subscription",
    });
  } catch {}
}
