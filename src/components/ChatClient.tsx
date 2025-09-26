import React, { useState, useRef } from "react";

type Message = {
	id: string;
	role: "user" | "assistant" | "system";
	text: string;
};

export default function ChatClient() {
	const [messages, setMessages] = useState<Message[]>([]);
	const [input, setInput] = useState("");
	const [loading, setLoading] = useState(false);
	const ref = useRef<HTMLDivElement | null>(null);

	function appendMessage(msg: Message) {
		setMessages((m) => [...m, msg]);
		setTimeout(
			() =>
				ref.current?.scrollTo({
					top: ref.current.scrollHeight,
					behavior: "smooth",
				}),
			50,
		);
	}

	async function send() {
		if (!input.trim()) return;
		const userMsg: Message = {
			id: String(Date.now()),
			role: "user",
			text: input,
		};
		appendMessage(userMsg);
		setInput("");
		setLoading(true);

		try {
			const res = await fetch("/api/chat", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					model: "llama3.2",
					messages: [...messages, userMsg].map((m) => ({
						role: m.role,
						content: m.text,
					})),
				}),
			});

			if (!res.ok) throw new Error(`Server returned ${res.status}`);
			// assume streaming or full JSON
			const data = await res.json();
			const assistantText =
				data?.text ?? data?.response ?? JSON.stringify(data);
			appendMessage({
				id: String(Date.now() + 1),
				role: "assistant",
				text: assistantText,
			});
		} catch (e: any) {
			appendMessage({
				id: String(Date.now() + 2),
				role: "assistant",
				text: `Error: ${e.message}`,
			});
		} finally {
			setLoading(false);
		}
	}

	return (
		<div>
			<div
				ref={ref}
				style={{
					height: "60vh",
					overflow: "auto",
					border: "1px solid #ddd",
					padding: "1rem",
					borderRadius: 8,
				}}
			>
				{messages.map((m) => (
					<div key={m.id} style={{ marginBottom: 12 }}>
						<div style={{ fontSize: 12, color: "#666" }}>{m.role}</div>
						<div
							style={{
								background: m.role === "user" ? "#e6f7ff" : "#f5f5f5",
								padding: 8,
								borderRadius: 6,
							}}
						>
							{m.text}
						</div>
					</div>
				))}
			</div>

			<div style={{ display: "flex", gap: 8, marginTop: 12 }}>
				<input
					value={input}
					onChange={(e) => setInput(e.target.value)}
					style={{ flex: 1, padding: 8 }}
					onKeyDown={(e) => {
						if (e.key === "Enter") send();
					}}
				/>
				<button
					onClick={send}
					disabled={loading}
					style={{ padding: "0.5rem 1rem" }}
				>
					{loading ? "..." : "Send"}
				</button>
			</div>
		</div>
	);
}
