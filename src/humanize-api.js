import { authenticatedFetch } from "./api-client";

// mode: "low" (1 humanize pass), "medium" (2) or "high" (3).
export async function submitHumanizeRequest(text, model = "Sentistra 1.0", mode = "low") {
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  // Per-model limits are checked in the dashboard and again by the server
  // (Sentistra 1.0 / 2.0: 200 words, Sentistra Academic 1.0 / Sentistra 3: 130-150). This is only an outer safety cap.
  if (wordCount > 200) {
    throw new Error("Text cannot exceed 200 words.");
  }

  const controller = new AbortController();
  // A queued request can wait behind other safe model jobs before generation begins.
  // Include a small buffer beyond the server's twenty-minute upstream timeout.
  const timeout = setTimeout(() => controller.abort(), 22 * 60 * 1000);

  try {
    const response = await authenticatedFetch("/humanize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, model, mode }),
      signal: controller.signal,
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(result.error || "Unable to humanize this text.");
    }
    return result;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("Humanization timed out. Please try again.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
