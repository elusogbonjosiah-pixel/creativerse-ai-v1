const fs = require("fs");
function patch(file, changes) {
  let text = fs.readFileSync(file, "utf8");
  for (const [from, to] of changes) {
    if (!text.includes(from)) throw new Error("Not found in " + file + ": " + from);
    text = text.replace(from, () => to);
  }
  return () => fs.writeFileSync(file, text);
}
if (fs.readFileSync("public/index.html", "utf8").includes("id=\"research\"")) {
  console.log("Already added"); process.exit(0);
}
const server = patch("server.js", [
  ['  let text = current', `  if (req.body.mode === "research") {
    const parts = [{ text: "Answer clearly in plain text. Say when you are unsure. Question: " + prompt }];
    if (file) parts.push({ inlineData: { mimeType: file.type, data: file.data } });
    try {
      const data = await callGemini(JSON.stringify({ contents: [{ parts }] }));
      const answer = data.candidates?.[0]?.content?.parts?.map(p => p.text ?? "").join("");
      if (!answer) throw new Error("Empty response");
      return res.json({ text: answer });
    } catch (e) {
      console.error("Gemini error:", e.message);
      return res.status(502).json({ error: "Gemini could not answer. Try again shortly." });
    }
  }

  let text = current`]
]);
const page = patch("public/index.html", [
  ['</style>', `  .loading::before{content:"";display:inline-block;width:14px;height:14px;margin-right:8px;vertical-align:-2px;border:2px solid var(--line);border-top-color:var(--gold);border-radius:50%;animation:spin .8s linear infinite}
  @keyframes spin{to{transform:rotate(360deg)}}
  #search{font:inherit;padding:8px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--text)}
  #research[aria-pressed="true"]{background:var(--gold);color:#000}
</style>
<script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script>`],
  ['<h1>Creativerse AI</h1>', '<h1><svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true" style="vertical-align:-6px"><path d="M16 1 31 16 16 31 1 16Z" fill="none" stroke="#D4AF37" stroke-width="2"/><circle cx="16" cy="16" r="5" fill="#D4AF37"/></svg> Creativerse AI</h1>'],
  ['<div id="history"></div>', '<input id="search" type="search" placeholder="Search chats" aria-label="Search chats">\n  <div id="history"></div>'],
  ['<button id="undo">Undo</button>', '<button id="research" aria-pressed="false">Research</button>\n        <button id="undo">Undo</button>'],
  ['if (m.role === "user") return el("p", "msg user", m.text);', 'if (m.role === "user") return el("p", "msg user", m.text);\n    if (m.text) return el("p", "msg", m.text);'],
  ['button("⬇ Download", () => download(m.html)), copy);', 'button("⬇ Download", () => download(m.html)), button("PNG", () => savePng(m.html)), copy);'],
  ['body: JSON.stringify({ prompt: text, current,', 'body: JSON.stringify({ prompt: text, mode: $("research").getAttribute("aria-pressed") === "true" ? "research" : "create", current,'],
  ['if (photo) d.html =', 'if (photo && d.html) d.html ='],
  ['{ role: "ai", html: d.html }', '{ role: "ai", html: d.html, text: d.text }'],
  ['busy = on;', 'busy = on;\n  $("status").classList.toggle("loading", on);'],
  ['function render() {', `async function savePng(html) {
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-same-origin");
  frame.style.cssText = "position:fixed;left:-9999px;width:1000px;height:1000px";
  try {
    await new Promise(done => { frame.onload = done; frame.srcdoc = html; document.body.append(frame); });
    const canvas = await html2canvas(frame.contentDocument.body, { windowWidth: 1000, windowHeight: 1000 });
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "creativerse.png";
    a.click();
  } catch (e) {
    console.error(e);
    $("status").textContent = "Could not make a PNG. Use Download instead.";
  } finally { frame.remove(); }
}
function render() {`],
  ['$("send").onclick = send;', `$("send").onclick = send;
$("research").onclick = () => $("research").setAttribute("aria-pressed", $("research").getAttribute("aria-pressed") !== "true");
function filterChats() {
  const q = $("search").value.toLowerCase();
  for (const row of $("history").children) row.hidden = !row.querySelector(".open").textContent.toLowerCase().includes(q);
}
$("search").oninput = filterChats;
new MutationObserver(filterChats).observe($("history"), { childList: true });`]
]);
server(); page();
console.log("Added 5 more features");
