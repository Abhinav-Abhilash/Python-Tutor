import fs from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";

const BASE_URL = "https://www.practicepython.org";
const ROOT_DIR = process.cwd();
const CONTENT_DIR = path.join(ROOT_DIR, "content");
const OUTPUT_PATH = path.join(CONTENT_DIR, "practice-python.json");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function inlineToMarkdown($, el) {
  let out = "";
  $(el)
    .contents()
    .each((_, node) => {
      if (node.type === "text") {
        out += node.data;
        return;
      }
      if (node.type !== "tag") return;

      const tag = node.tagName.toLowerCase();
      const inner = inlineToMarkdown($, node);

      if (tag === "code") {
        out += `\`${$(node).text().trim()}\``;
      } else if (tag === "strong" || tag === "b") {
        out += `**${inner.trim()}**`;
      } else if (tag === "em" || tag === "i") {
        out += `*${inner.trim()}*`;
      } else if (tag === "a") {
        const href = $(node).attr("href") || "";
        const fullHref = href.startsWith("/") ? `${BASE_URL}${href}` : href;
        out += `[${inner.trim() || fullHref}](${fullHref})`;
      } else if (tag === "br") {
        out += "\n";
      } else {
        out += inner;
      }
    });
  return out;
}

function nodesToMarkdown($, elements) {
  const blocks = [];

  for (const el of elements) {
    const tag = el.tagName ? el.tagName.toLowerCase() : "";
    if (!tag) continue;

    if (/^h[1-6]$/.test(tag)) {
      const level = Number(tag[1]);
      const text = inlineToMarkdown($, el).trim();
      if (text) blocks.push(`${"#".repeat(level)} ${text}`);
    } else if (tag === "p") {
      const text = inlineToMarkdown($, el).trim();
      if (text) blocks.push(text);
    } else if (tag === "pre" || tag === "figure") {
      const code = $(el).text().replace(/^\n+|\n+$/g, "");
      if (code) blocks.push(`\`\`\`python\n${code}\n\`\`\``);
    } else if (tag === "ul" || tag === "ol") {
      const items = [];
      $(el)
        .children("li")
        .each((idx, li) => {
          const prefix = tag === "ol" ? `${idx + 1}. ` : "- ";
          items.push(`${prefix}${inlineToMarkdown($, li).trim()}`);
        });
      if (items.length > 0) blocks.push(items.join("\n"));
    } else if (tag === "blockquote") {
      const quote = $(el)
        .text()
        .trim()
        .split(/\r?\n/)
        .map((l) => `> ${l}`)
        .join("\n");
      if (quote) blocks.push(quote);
    } else if (tag === "div" || tag === "section") {
      const nested = nodesToMarkdown($, $(el).children().toArray());
      if (nested) blocks.push(nested);
    }
  }

  return blocks.join("\n\n").trim();
}

function parseExerciseLinks(html) {
  const $ = cheerio.load(html);
  const linksMap = new Map();

  $("a[href]").each((_, a) => {
    const href = $(a).attr("href") || "";
    const match = href.match(/\/exercise\/\d{4}\/\d{2}\/\d{2}\/(\d+)-([^/?#]+)\.html/i);
    if (!match) return;

    const id = Number.parseInt(match[1], 10);
    if (!Number.isFinite(id) || linksMap.has(id)) return;

    const url = href.startsWith("http")
      ? href
      : `${BASE_URL}${href.startsWith("/") ? "" : "/"}${href}`;
    const rawText = $(a).text().replace(/\s+/g, " ").trim();
    const chiliCount = $(a).parent().find("img.chili, img[src*='chili']").length;
    const difficulty = chiliCount > 0 ? `${chiliCount}/4` : "1/4";

    linksMap.set(id, {
      id,
      rawTitle: rawText || `Exercise ${id}`,
      difficulty,
      url,
    });
  });

  return Array.from(linksMap.values()).sort((a, b) => a.id - b.id);
}

async function fetchExerciseDetail(item) {
  const res = await fetch(item.url, {
    headers: { "User-Agent": "PyForge-Studio-Sync/1.0" },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${item.url}`);
  }
  const html = await res.text();
  const $ = cheerio.load(html);

  const box = $(".boxframe.center").first();
  const root = box.length ? box : $("body");

  const pageTitle = root.find("h1.pagetitle").first().text().replace(/\s+/g, " ").trim();
  const cleanTitle = (pageTitle || item.rawTitle)
    .replace(/^\d+\s*[-:–]?\s*/, "")
    .trim();

  const pageChilis = root.find("h1.pagetitle img.chili").length;
  const difficulty =
    pageChilis > 0 ? `${Math.min(4, pageChilis)}/4` : item.difficulty;

  // Walk direct elements inside boxframe (note: in practicepython HTML, <span> wraps h1.pagetitle and the exercise body!)
  const spanWrap = root.children("span").first();
  const bodyContainer = spanWrap.length ? spanWrap : root;
  const children = bodyContainer.children().toArray();

  const problemNodes = [];
  const extrasNodes = [];
  const conceptsNodes = [];
  let state = "before_exercise";

  for (const node of children) {
    const tag = node.tagName ? node.tagName.toLowerCase() : "";
    const text = $(node).text().replace(/\s+/g, " ").trim();
    const cls = $(node).attr("class") || "";

    if (cls.includes("share") || cls.includes("next-page-links") || tag === "script") {
      break;
    }

    if (state === "before_exercise") {
      if (tag === "h2" && /^exercise(\s+\d+)?\b/i.test(text)) {
        state = "problem";
      }
      continue;
    }

    if (/^h[2-4]$/.test(tag)) {
      if (/^(sample solution|solutions|happy coding)/i.test(text)) {
        break;
      }
      if (/^(discussion|concepts)\b/i.test(text)) {
        state = "concepts";
        continue;
      }
      if (/^extras?\b/i.test(text)) {
        state = "extras";
        continue;
      }
    }

    if (state === "problem" && /^extras?\s*:?$/i.test(text)) {
      state = "extras";
      continue;
    }

    if (state === "problem") {
      problemNodes.push(node);
    } else if (state === "extras") {
      extrasNodes.push(node);
    } else if (state === "concepts") {
      conceptsNodes.push(node);
    }
  }

  const problemMarkdown = nodesToMarkdown($, problemNodes) || cleanTitle;
  const extrasMarkdown = nodesToMarkdown($, extrasNodes);
  const conceptsMarkdown = nodesToMarkdown($, conceptsNodes);

  return {
    id: item.id,
    title: cleanTitle,
    difficulty,
    url: item.url,
    problemMarkdown,
    extrasMarkdown,
    conceptsMarkdown,
  };
}

async function main() {
  console.log(`[sync-practicepython] Fetching index from ${BASE_URL}...`);
  const indexRes = await fetch(BASE_URL, {
    headers: { "User-Agent": "PyForge-Studio-Sync/1.0" },
  });
  if (!indexRes.ok) {
    throw new Error(`Failed to fetch ${BASE_URL}: HTTP ${indexRes.status}`);
  }
  const indexHtml = await indexRes.text();
  const links = parseExerciseLinks(indexHtml);
  console.log(`[sync-practicepython] Found ${links.length} exercises.`);

  const exercises = [];
  for (const item of links) {
    try {
      const detail = await fetchExerciseDetail(item);
      exercises.push(detail);
      console.log(`  [${detail.id}] ${detail.title} (${detail.difficulty})`);
    } catch (err) {
      console.warn(`  [warn] Failed exercise ${item.id}: ${err.message}`);
    }
    await sleep(150);
  }

  fs.mkdirSync(CONTENT_DIR, { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(exercises, null, 2), "utf8");
  console.log(
    `[sync-practicepython] Saved ${exercises.length} exercises to ${path.relative(ROOT_DIR, OUTPUT_PATH)}`
  );
}

main().catch((err) => {
  console.error("[sync-practicepython] Fatal error:", err);
  process.exit(1);
});
