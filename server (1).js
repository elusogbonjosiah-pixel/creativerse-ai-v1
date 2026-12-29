import express from "express";
const app = express();
app.use(express.json({ limit: "8mb" }));
app.use(express.static("public"));

const KEY = process.env.GEMINI_API_KEY;
const MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-3.6-flash"];
const TYPES = ["image/png", "image/jpeg", "image/webp", "application/pdf", "text/plain"];

async function callGemini(body) {
  let lastError = "No response";
  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        signal: AbortSignal.timeout(60000),
        headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
        body
      });
      const data = await r.json();
      if (r.ok) return data;
      lastError = data.error?.message ?? String(r.status);
      if (![429, 500, 503].includes(r.status)) break;
    } catch (e) {
      lastError = e.message;
    }
    console.log(model + " failed: " + lastError);
  }
  throw new Error(lastError);
}

app.post("/api/generate", async (req, res) => {
  const prompt = String(req.body?.prompt ?? "").slice(0, 2000);
  const { current, file } = req.body ?? {};
  if (!KEY || !prompt.trim()) return res.status(400).json({ error: "Missing key or request" });
  if (file && !TYPES.includes(file.type)) return res.status(400).json({ error: "File type not supported" });

  let text = current
    ? `Edit this HTML page and keep everything else the same. Change: ${prompt}\n\n${current}`
    : `Create what is requested (website, poster or logo) as one self-contained HTML file with inline CSS. Request: ${prompt}`;
  text += "\nReturn only the HTML.";
  const parts = [{ text }];
  if (file) {
    parts.push({ text: "Use the attached file as reference." });
    parts.push({ inlineData: { mimeType: file.type, data: file.data } });
  }

  try {
    const data = await callGemini(JSON.stringify({ contents: [{ parts }] }));
    const out = data.candidates?.[0]?.content?.parts?.map(p => p.text ?? "").join("") ?? "";
    const html = out.replace(/^\s*```(?:html)?\s*|\s*```\s*$/g, "");
    if (!html) throw new Error("Empty response");
    res.json({ html });
  } catch (e) {
    console.error("Gemini error:", e.message);
    res.status(502).json({ error: "Gemini could not create it. Try again shortly." });
  }
});

app.listen(3000, () => console.log("Running on port 3000"));
