const fs = require("fs");
function patch(file, changes) {
  let text = fs.readFileSync(file, "utf8");
  for (const [from, to] of changes) {
    if (!text.includes(from)) throw new Error("Not found in " + file + ": " + from);
    text = text.replace(from, () => to);
  }
  fs.writeFileSync(file, text);
  console.log("Updated " + file);
}
patch("server.js", [
  ['"\\nReturn only the HTML."', '"\\nKeep any {{PHOTO}} placeholder unchanged. Return only the HTML."'],
  ['"Use the attached file as reference."', 'file.type.startsWith("image/") ? "If the request wants this picture shown in the design, use exactly {{PHOTO}} as the img src. Otherwise use it as reference." : "Use the attached file as reference."']
]);
patch("public/index.html", [
  ['async function send() {', `async function shrink(file) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.8);
}

async function send() {`],
  ['body: JSON.stringify({ prompt: text, current,', 'body: JSON.stringify({ prompt: text, current: chat?.photo ? current.replaceAll(chat.photo, "{{PHOTO}}") : current,'],
  ['if (!chat) {', 'const photo = f?.type.startsWith("image/") ? await shrink(f) : chat?.photo;\n    if (photo) d.html = d.html.replaceAll("{{PHOTO}}", photo);\n    if (!chat) {'],
  ['chat.messages.push(', 'chat.photo = photo;\n    chat.messages.push(']
]);
