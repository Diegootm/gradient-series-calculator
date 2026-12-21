import {
  DEFAULT_GROQ_MODEL,
  GROQ_ENDPOINT,
  GROQ_SYSTEM_PROMPT,
  sanitizeGroqPayload,
} from "../../../lib/problem-parser/groq";

const MAX_TEXT_LENGTH = 8000;
const GROQ_TIMEOUT_MS = 8000;

interface GroqChatCompletion {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, reason: "invalid_request" }, { status: 400 });
  }

  const text =
    typeof body === "object" && body !== null && "text" in body && typeof (body as { text: unknown }).text === "string"
      ? (body as { text: string }).text.trim()
      : "";

  if (text === "") {
    return Response.json({ ok: false, reason: "empty_text" }, { status: 400 });
  }
  if (text.length > MAX_TEXT_LENGTH) {
    return Response.json({ ok: false, reason: "text_too_long" }, { status: 400 });
  }

  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    return Response.json({ ok: false, reason: "not_configured" }, { status: 200 });
  }

  const model = process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
  const started = Date.now();

  try {
    const response = await fetch(GROQ_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: GROQ_SYSTEM_PROMPT },
          { role: "user", content: text },
        ],
      }),
      signal: AbortSignal.timeout(GROQ_TIMEOUT_MS),
    });

    if (response.status === 429) {
      return Response.json({ ok: false, reason: "rate_limited" }, { status: 200 });
    }
    if (!response.ok) {
      return Response.json({ ok: false, reason: "upstream_error" }, { status: 200 });
    }

    const completion = (await response.json()) as GroqChatCompletion;
    const rawContent = completion.choices?.[0]?.message?.content;
    if (typeof rawContent !== "string" || rawContent.trim() === "") {
      return Response.json({ ok: false, reason: "invalid_response" }, { status: 200 });
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawContent);
    } catch {
      return Response.json({ ok: false, reason: "invalid_response" }, { status: 200 });
    }

    const sanitized = sanitizeGroqPayload(parsedJson);
    if (sanitized === null) {
      return Response.json({ ok: false, reason: "invalid_response" }, { status: 200 });
    }

    return Response.json(
      {
        ok: true,
        data: sanitized,
        model,
        ms: Date.now() - started,
      },
      { status: 200 },
    );
  } catch {
    return Response.json({ ok: false, reason: "upstream_error" }, { status: 200 });
  }
}
