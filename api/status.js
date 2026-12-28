export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const configured = Boolean(process.env.GROQ_API_KEY);
  return res.status(200).json({
    aiConfigured: configured,
    model: configured ? (process.env.GROQ_MODEL || "openai/gpt-oss-120b") : null
  });
}
