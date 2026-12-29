import express from "express";
const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static("public"));

const KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-3.5-flash-lite";

async function callGemini(url, options) {
  let r;
  for (const model of new Set([MODEL, "gemini-3.5-flash-lite", "gemini-3.6-flash"])) {
    r = await fetch(url.replace(MODEL, model), options);
    if (![429, 500, 503].includes(r.status)) break;
    console.log(model + " unavailable (" + r.status + ")");
  }
  return r;
}

app.post("/api/generate", async (req, res) => {
  const prompt = String(req.body?.prompt ?? "").slice(0, 2000);
  if (!KEY || !prompt.trim()) return res.status(400).json({ error: "Missing key or request" });
  const type = /logo|poster|flyer/i.test(prompt) ? "design" : "website";
  const task = type === "design" ? "a poster or logo" : "a one-page website";
  try {
    const r = await callGemini(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST", signal: AbortSignal.timeout(90000),
      headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
      body: JSON.stringify({ generationConfig: { thinkingConfig: { thinkingLevel: "low" } }, contents: [{ parts: [{ text:
        `Create ${req.body.current ? "an updated version of the existing page" : task} as one self-contained HTML file with inline CSS. Return only the HTML.\nRequest: ${prompt}${req.body.current ? "\nEdit this HTML and keep everything else the same:\n" + req.body.current : ""}` }] }] })
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error?.message ?? r.status);
    const text = data.candidates?.[0]?.content?.parts?.map(p => p.text ?? "").join("") ?? "";
    const html = text.replace(/^\s*```(?:html)?\s*|\s*```\s*$/g, "");
    if (!html) throw new Error("Empty response");
    res.json({ type, html });
  } catch (e) {
    console.error("Gemini error:", e.message);
    res.status(502).json({ error: "Generation failed" });
  }
});

app.listen(3000, () => console.log("Running on port 3000"));
