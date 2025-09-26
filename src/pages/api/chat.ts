import type { APIRoute } from "astro";

const LOCAL_MODEL_URL =
	process.env.LOCAL_MODEL_URL || "http://localhost:11434/v1/chat/completions";
const LOCAL_MODEL_API_KEY = process.env.LOCAL_MODEL_API_KEY || "";

export const POST: APIRoute = async ({ request }) => {
	const body = await request.json().catch(() => ({}));

	// Default behaviour: forward to LOCAL_MODEL_URL
	const forwardPayload = makeOpenAIPayload(body);

	const headers: Record<string, string> = {
		"Content-Type": "application/json",
	};
	if (LOCAL_MODEL_API_KEY)
		headers.Authorization = `Bearer ${LOCAL_MODEL_API_KEY}`;

	try {
		const r = await fetch(LOCAL_MODEL_URL, {
			method: "POST",
			headers,
			body: JSON.stringify(forwardPayload),
		});
		const text = await r.text();
		// Try parse
		try {
			const json = JSON.parse(text);
			return new Response(JSON.stringify({ ok: true, ...json }), {
				status: 200,
			});
		} catch {
			return new Response(JSON.stringify({ ok: true, text }), { status: 200 });
		}
	} catch (err: any) {
		return new Response(JSON.stringify({ ok: false, error: err.message }), {
			status: 500,
		});
	}
};

function makeOpenAIPayload(body: any) {
	// If the incoming body already looks like an OpenAI chat payload, forward it as-is.
	if (body?.model || body?.messages) return body;
	// otherwise convert `{ messages: [{role, content}, ...] }` into OpenAI style.
	if (body?.messages)
		return { model: body.model || "llama-3.2", messages: body.messages };
	return {
		model: "llama-3.2",
		messages: [{ role: "user", content: body.prompt ?? JSON.stringify(body) }],
	};
}
