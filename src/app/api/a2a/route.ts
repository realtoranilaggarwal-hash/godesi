import { NextResponse } from "next/server";
import { POST as chatPost } from "@/app/api/ai/chat/route";
import { siteUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

interface A2APart {
  kind?: string;
  type?: string;
  text?: string;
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
      "params.message.parts must include at least one text part",
      400,
    );
  }

  const forwardHeaders = new Headers({ "Content-Type": "application/json" });
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) forwardHeaders.set("x-forwarded-for", forwardedFor);
  const realIp = request.headers.get("x-real-ip");
  if (realIp) forwardHeaders.set("x-real-ip", realIp);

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
