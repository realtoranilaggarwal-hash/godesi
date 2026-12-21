import { NextResponse } from "next/server";
import { POST as chatPost } from "@/app/api/ai/chat/route";
import { POST as contactPost } from "@/app/api/contact/route";
import { siteUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

interface A2APart {
  kind?: string;
  type?: string;
  text?: string;
  data?: Record<string, unknown>;
}

interface A2ARequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: {
    message?: {
      messageId?: string;
      role?: string;
      parts?: A2APart[];
    };
  };
}

function rpcError(
  id: string | number | null,
  code: number,
  message: string,
  status = 200,
) {
  return NextResponse.json(
    { jsonrpc: "2.0", id, error: { code, message } },
    { status },
  );
}

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return rpcError(null, -32700, "Parse error", 400);
  }

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return rpcError(null, -32600, "Invalid JSON-RPC 2.0 request", 400);
  }
  const rpc = raw as A2ARequest;

  const id = rpc.id ?? null;
  if (rpc.jsonrpc !== "2.0" || typeof rpc.method !== "string") {
    return rpcError(id, -32600, "Invalid JSON-RPC 2.0 request", 400);
  }

  if (rpc.method !== "message/send") {
    return rpcError(id, -32601, `Method not found: ${rpc.method}`);
  }

  const rawParts = rpc.params?.message?.parts;
  if (!Array.isArray(rawParts)) {
    return rpcError(
      id,
      -32602,
      "params.message.parts must be an array with at least one text part",
      400,
    );
  }

  const isEnquiryPayload = (data: Record<string, unknown>) =>
    typeof data.email === "string" ||
    typeof data.name === "string" ||
    typeof data.message === "string";

  const hasTextPart = rawParts.some(
    (p) =>
      Boolean(p) &&
      typeof p === "object" &&
      (p.kind === "text" || p.type === "text" || (!p.kind && !p.type)) &&
      typeof p.text === "string" &&
      p.text.trim().length > 0,
  );

  const dataPart = rawParts.find(
    (p): p is A2APart & { data: Record<string, unknown> } =>
      Boolean(p) &&
      typeof p === "object" &&
      (p.kind === "data" || p.type === "data") &&
      Boolean(p.data) &&
      typeof p.data === "object" &&
      !Array.isArray(p.data) &&
      (isEnquiryPayload(p.data) || !hasTextPart),
  );

  const forwardHeaders = new Headers({ "Content-Type": "application/json" });
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) forwardHeaders.set("x-forwarded-for", forwardedFor);
  const realIp = request.headers.get("x-real-ip");
  if (realIp) forwardHeaders.set("x-real-ip", realIp);
  const origin = request.headers.get("origin");
  if (origin) forwardHeaders.set("origin", origin);
  const host = request.headers.get("host");
  if (host) forwardHeaders.set("host", host);
  const forwardedHost = request.headers.get("x-forwarded-host");
  if (forwardedHost) forwardHeaders.set("x-forwarded-host", forwardedHost);

  if (dataPart) {
    const contactRes = await contactPost(
      new Request(request.url, {
        method: "POST",
        headers: forwardHeaders,
        body: JSON.stringify(dataPart.data),
      }),
    );
    const contactData = (await contactRes.json().catch(() => null)) as {
      ok?: boolean;
      message?: string;
      error?: string;
    } | null;

    if (contactRes.status === 429) {
      return rpcError(id, -32029, contactData?.error || "Rate limit exceeded.", 429);
    }
    if (contactRes.status === 400) {
      return rpcError(id, -32602, contactData?.error || "Invalid buyer enquiry data.", 400);
    }
    if (contactRes.status === 403) {
      return rpcError(id, -32600, contactData?.error || "Origin not allowed.", 403);
    }
    if (!contactRes.ok || !contactData?.ok) {
      return rpcError(
        id,
        -32603,
        contactData?.error || "Unable to submit buyer enquiry right now.",
        contactRes.status >= 500 ? contactRes.status : 503,
      );
    }

    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      result: {
        kind: "message",
        messageId: crypto.randomUUID(),
        role: "agent",
        parts: [
          {
            kind: "text",
            text:
              contactData.message ||
              "Thanks — your buyer enquiry has been submitted to the GoDesi team.",
          },
        ],
      },
    });
  }

  const userText = rawParts
    .filter(
      (p): p is A2APart =>
        Boolean(p) &&
        typeof p === "object" &&
        (p.kind === "text" || p.type === "text" || (!p.kind && !p.type)) &&
        typeof p.text === "string",
    )
    .map((p) => p.text!.trim())
    .filter(Boolean)
    .join("\n")
    .slice(0, 1000);

  if (!userText) {
    return rpcError(
      id,
      -32602,
      "params.message.parts must include at least one text or data part",
      400,
    );
  }

  const chatRes = await chatPost(
    new Request(request.url, {
      method: "POST",
      headers: forwardHeaders,
      body: JSON.stringify({ messages: [{ role: "user", content: userText }] }),
    }),
  );

  if (chatRes.status === 429) {
    return rpcError(id, -32029, "Rate limit exceeded. Please try again later.", 429);
  }

  const data = (await chatRes.json().catch(() => null)) as {
    reply?: string;
    sources?: { name: string; url: string }[];
    error?: string;
  } | null;

  if (!chatRes.ok || !data?.reply) {
    return rpcError(
      id,
      -32603,
      data?.error || "Unable to generate a response right now.",
      500,
    );
  }

  const base = siteUrl();
  const sourceLines = (data.sources ?? []).map(
    (s) => `- ${s.name}: ${s.url.startsWith("http") ? s.url : `${base}${s.url}`}`,
  );
  const replyLines = [
    data.reply.trim(),
    ...(sourceLines.length > 0 ? ["", "Directory links:", ...sourceLines] : []),
    "",
    `Guest buyer request (no signup): ${base}/leads/new | Contact: ${base}/contact | Sweet shops: ${base}/categories/food-catering-sweet-shops`,
  ];

  return NextResponse.json({
    jsonrpc: "2.0",
    id,
    result: {
      kind: "message",
      messageId: crypto.randomUUID(),
      role: "agent",
      parts: [{ kind: "text", text: replyLines.join("\n") }],
    },
  });
}
