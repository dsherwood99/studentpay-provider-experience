import { loadNzApiDemoAgreement } from "@/lib/nz-api-demo/agreement";
import {
  nzApiDemoApiBaseUrl,
  nzApiDemoProviderCode,
} from "@/lib/nz-api-demo/access";
import { readNzApiDemoSession } from "@/lib/nz-api-demo/session";

export const runtime = "nodejs";

function plain(status: number, message: string): Response {
  return new Response(message, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "private, no-store, max-age=0",
    },
  });
}

function html(status: number, body: string): Response {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(request: Request) {
  const kind = new URL(request.url).searchParams.get("kind");
  const apiBaseUrl = nzApiDemoApiBaseUrl();
  if (!apiBaseUrl) {
    return plain(503, "The New Zealand legal documents are not configured.");
  }

  if (kind === "student-agreement") {
    const agreement = await loadNzApiDemoAgreement();
    if (!agreement) {
      return plain(404, "The New Zealand student agreement is not available.");
    }
    const title = agreement.title
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
    const version = agreement.version
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
    return html(
      200,
      `<!doctype html><html lang="en-NZ"><head><meta charset="utf-8"><title>${title}</title></head><body><h1>${title}</h1><p>Version ${version}</p>${agreement.html}</body></html>`,
    );
  }

  if (kind === "direct-debit") {
    const upstream = await fetch(
      `${apiBaseUrl}/legal/direct-debit-terms?provider_code=${encodeURIComponent(nzApiDemoProviderCode())}`,
      { method: "GET", headers: { Accept: "text/html" }, cache: "no-store" },
    );
    return html(upstream.status, await upstream.text());
  }

  if (kind === "payment-plan") {
    const session = await readNzApiDemoSession();
    if (!session?.checkoutToken) {
      return plain(409, "The payment plan agreement is available after the plan is created.");
    }
    const upstream = await fetch(
      `${apiBaseUrl}/legal/payment-plan-terms?token=${encodeURIComponent(session.checkoutToken)}`,
      { method: "GET", headers: { Accept: "text/html" }, cache: "no-store" },
    );
    return html(upstream.status, await upstream.text());
  }

  return plain(404, "Unknown legal document.");
}
