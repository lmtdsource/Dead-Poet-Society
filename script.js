const today = document.getElementById("today");
const titleInput = document.getElementById("entry-title");
const bodyInput = document.getElementById("entry-body");
const saveButton = document.getElementById("save-entry");
const entriesEl = document.getElementById("entries");
const countEl = document.getElementById("entry-count");

today.textContent = new Intl.DateTimeFormat("en", {
  weekday: "short", month: "short", day: "numeric", year: "numeric"
}).format(new Date());

const STORAGE_KEY = "Dear-Diary-v1";
let entries = [];
try {
  entries = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  if (!Array.isArray(entries)) entries = [];
} catch {
  entries = [];
}

function saveToBrowser() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function renderEntries() {
  entriesEl.innerHTML = "";
  countEl.textContent = `${entries.length} ${entries.length === 1 ? "page" : "pages"}`;

  if (!entries.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "Your pages will find a home here.";
    entriesEl.appendChild(empty);
    return;
  }

  [...entries].reverse().forEach((entry) => {
    const card = document.createElement("article");
    card.className = "entry-card";

    const heading = document.createElement("h4");
    heading.textContent = entry.title || "Untitled";
    const time = document.createElement("time");
    time.textContent = entry.date;
    const paragraph = document.createElement("p");
    paragraph.textContent = entry.body;

    const remove = document.createElement("button");
    remove.className = "delete-entry";
    remove.type = "button";
    remove.textContent = "remove page";
    const download = document.createElement("button");
    download.className = "download-entry";
    download.type = "button";
    download.textContent = "download as image ↓";
    download.addEventListener("click", () => downloadEntryAsImage(entry));

    remove.addEventListener("click", () => {
      entries = entries.filter((item) => item.id !== entry.id);
      saveToBrowser();
      renderEntries();
    });

    card.append(heading, time, paragraph, download, remove);
    entriesEl.appendChild(card);
  });
}

saveButton.addEventListener("click", () => {
  const title = titleInput.value.trim();
  const body = bodyInput.value.trim();

  if (!title && !body) {
    document.getElementById("save-note").textContent = "Write a little something first.";
    return;
  }

  entries.push({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    title,
    body,
    date: new Intl.DateTimeFormat("en", {
      dateStyle: "medium", timeStyle: "short"
    }).format(new Date())
  });

  saveToBrowser();
  titleInput.value = "";
  bodyInput.value = "";
  document.getElementById("save-note").textContent = "Your page is saved in this browser.";
  renderEntries();
});

renderEntries();


function downloadEntryAsImage(entry) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const width = 1200;
  const padding = 100;
  const contentWidth = width - padding * 2;
  const title = entry.title || "Untitled";
  const body = entry.body || "A little moment, kept forever.";
  const titleFont = "58px Georgia";
  const bodyFont = "32px Georgia";
  const titleLineHeight = 72;
  const bodyLineHeight = 54;
  const paragraphGap = 28;

  ctx.font = titleFont;
  const titleLines = wrapCanvasText(ctx, title, contentWidth);
  ctx.font = bodyFont;
  // Split on real line breaks first, so each paragraph remains separate in the image.
  const paragraphs = String(body).replace(/\r\n?/g, "\n").split("\n");
  const paragraphLines = paragraphs.map(paragraph =>
    paragraph.length ? wrapCanvasText(ctx, paragraph, contentWidth) : [""]
  );
  const bodyHeight = paragraphLines.reduce((total, lines, index) =>
    total + lines.length * bodyLineHeight + (index < paragraphLines.length - 1 ? paragraphGap : 0), 0
  );
  const titleHeight = titleLines.length * titleLineHeight;
  const bodyStartY = 205 + titleHeight + 85 + 65;
  const footerSpace = 130;
  const height = Math.max(760, bodyStartY + bodyHeight + footerSpace);

  canvas.width = width;
  canvas.height = height;

  ctx.fillStyle = "#eee2d2";
  ctx.fillRect(0, 0, width, height);
  for (let y = 0; y < height; y += 7) {
    ctx.fillStyle = "rgba(76,58,57,.025)";
    ctx.fillRect(0, y, width, 1);
  }
  ctx.strokeStyle = "rgba(54,42,52,.18)";
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  ctx.fillStyle = "#997081";
  ctx.font = "20px monospace";
  ctx.fillText("A Place of My Own", padding, 112);

  ctx.fillStyle = "#292333";
  ctx.font = titleFont;
  let y = 205;
  titleLines.forEach(line => {
    ctx.fillText(line, padding, y);
    y += titleLineHeight;
  });

  ctx.fillStyle = "#997c84";
  ctx.font = "20px monospace";
  ctx.fillText(entry.date || "", padding, y + 8);
  y += 85;

  ctx.strokeStyle = "rgba(55,43,52,.22)";
  ctx.beginPath();
  ctx.moveTo(padding, y);
  ctx.lineTo(width - padding, y);
  ctx.stroke();
  y += 65;

  ctx.fillStyle = "#514653";
  ctx.font = bodyFont;
  paragraphLines.forEach((lines, paragraphIndex) => {
    lines.forEach(line => {
      if (line) ctx.fillText(line, padding, y);
      y += bodyLineHeight;
    });
    if (paragraphIndex < paragraphLines.length - 1) y += paragraphGap;
  });

  const footerY = height - 95;
  ctx.strokeStyle = "rgba(55,43,52,.18)";
  ctx.beginPath();
  ctx.moveTo(padding, footerY - 35);
  ctx.lineTo(width - padding, footerY - 35);
  ctx.stroke();
  ctx.fillStyle = "#997081";
  ctx.font = "18px monospace";
  ctx.fillText("LITTLE THINGS  *  A PAGE FROM MY DIARY", padding, footerY + 5);

  canvas.toBlob(blob => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeTitle = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "diary-page";
    link.href = url;
    link.download = `${safeTitle}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, "image/png");
}

function wrapCanvasText(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";

  words.forEach(word => {
    // Also wrap an unusually long word instead of letting it run off the page.
    if (ctx.measureText(word).width > maxWidth) {
      if (line) { lines.push(line); line = ""; }
      let part = "";
      for (const character of word) {
        if (part && ctx.measureText(part + character).width > maxWidth) {
          lines.push(part);
          part = character;
        } else {
          part += character;
        }
      }
      line = part;
      return;
    }
    const test = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(test).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  });

  if (line) lines.push(line);
  return lines.length ? lines : [""];
}
