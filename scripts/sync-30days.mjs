import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const REPO_URL = "https://github.com/Asabeneh/30-Days-Of-Python.git";
const ROOT_DIR = process.cwd();
const CONTENT_DIR = path.join(ROOT_DIR, "content");
const TARGET_DIR = path.join(CONTENT_DIR, "30-days");
const INDEX_PATH = path.join(CONTENT_DIR, "30-days-index.json");

function extractExercises(markdown) {
  const levels = {
    level1: [],
    level2: [],
    level3: [],
  };

  const lines = markdown.split(/\r?\n/);
  let currentLevel = null;
  let inExercisesSection = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Detect top-level Exercises heading (e.g. "## 💻 Exercises - Day 1" or "### Exercise: Level 1")
    if (/^#{1,6}\s+.*exercises?/i.test(trimmed)) {
      inExercisesSection = true;
      if (/level\s*1/i.test(trimmed)) {
        currentLevel = "level1";
      } else if (/level\s*2/i.test(trimmed)) {
        currentLevel = "level2";
      } else if (/level\s*3/i.test(trimmed)) {
        currentLevel = "level3";
      } else {
        currentLevel = "level1";
      }
      continue;
    }

    // Also detect bold or plain "Exercises: Level 1" markers
    if (/^(?:\*\*)?exercises?\s*:?\s*level\s*([123])/i.test(trimmed)) {
      inExercisesSection = true;
      const match = trimmed.match(/level\s*([123])/i);
      currentLevel = match ? `level${match[1]}` : "level1";
      continue;
    }

    // Exit exercises section when encountering a new non-exercise major heading
    if (inExercisesSection && /^#{1,2}\s+/.test(trimmed) && !/exercises?/i.test(trimmed)) {
      inExercisesSection = false;
      currentLevel = null;
      continue;
    }

    if (!inExercisesSection || !currentLevel) continue;

    // Collect numbered or bulleted exercise items
    const itemMatch = trimmed.match(/^(?:\d+\.|[-*])\s+(.+)$/);
    if (itemMatch) {
      const text = itemMatch[1].trim();
      // Ignore celebration footer lines
      if (text && !/^congratulations/i.test(text)) {
        levels[currentLevel].push(text);
      }
    }
  }

  return levels;
}

function copyMarkdownFilesFromDir(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  const copied = [];

  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copied.push(...copyMarkdownFilesFromDir(srcPath, destPath));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) {
      fs.copyFileSync(srcPath, destPath);
      copied.push(destPath);
    }
  }
  return copied;
}

function main() {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "30days-python-"));
  const cloneDir = path.join(tempRoot, "repo");

  try {
    console.log(`[sync-30days] Shallow-cloning ${REPO_URL}...`);
    execFileSync("git", ["clone", "--depth", "1", REPO_URL, cloneDir], {
      stdio: "inherit",
    });

    fs.rmSync(TARGET_DIR, { recursive: true, force: true });
    fs.mkdirSync(TARGET_DIR, { recursive: true });

    const rootEntries = fs.readdirSync(cloneDir, { withFileTypes: true });
    const dayIndex = {};

    for (const entry of rootEntries) {
      if (!/_Day_/i.test(entry.name)) continue;

      const dayMatch = entry.name.match(/^(\d+)_Day_(.+?)(?:\.md)?$/i);
      if (!dayMatch) continue;

      const dayNum = Number.parseInt(dayMatch[1], 10);
      const rawTitle = dayMatch[2].replace(/_/g, " ").trim();
      const srcPath = path.join(cloneDir, entry.name);

      let primaryMdAbs = null;

      if (entry.isDirectory()) {
        const destFolder = path.join(TARGET_DIR, entry.name);
        const copiedFiles = copyMarkdownFilesFromDir(srcPath, destFolder);
        if (copiedFiles.length > 0) {
          primaryMdAbs =
            copiedFiles.find((f) => !path.basename(f).toLowerCase().includes("readme")) ||
            copiedFiles[0];
        } else if (dayNum === 1 && fs.existsSync(path.join(cloneDir, "readme.md"))) {
          // Day 1 lesson markdown lives in root readme.md in 30-Days-Of-Python
          const destMd = path.join(destFolder, "01_introduction.md");
          fs.copyFileSync(path.join(cloneDir, "readme.md"), destMd);
          primaryMdAbs = destMd;
        }
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) {
        const destFile = path.join(TARGET_DIR, entry.name);
        fs.copyFileSync(srcPath, destFile);
        primaryMdAbs = destFile;
      }

      if (primaryMdAbs && fs.existsSync(primaryMdAbs)) {
        const markdown = fs.readFileSync(primaryMdAbs, "utf8");
        const relPath = path.relative(ROOT_DIR, primaryMdAbs).replace(/\\/g, "/");
        const exercises = extractExercises(markdown);

        dayIndex[String(dayNum)] = {
          day: dayNum,
          title: rawTitle,
          markdownPath: relPath,
          exercises,
        };
      }
    }

    // Copy data/ folder if present
    const dataSrc = path.join(cloneDir, "data");
    if (fs.existsSync(dataSrc)) {
      const dataDest = path.join(TARGET_DIR, "data");
      fs.cpSync(dataSrc, dataDest, { recursive: true });
      console.log("[sync-30days] Copied data/ directory.");
    }

    const sortedKeys = Object.keys(dayIndex).sort((a, b) => Number(a) - Number(b));
    const orderedIndex = {};
    for (const key of sortedKeys) {
      orderedIndex[key] = dayIndex[key];
    }

    fs.mkdirSync(CONTENT_DIR, { recursive: true });
    fs.writeFileSync(INDEX_PATH, JSON.stringify(orderedIndex, null, 2), "utf8");
    console.log(
      `[sync-30days] Done! Indexed ${sortedKeys.length} days into ${path.relative(ROOT_DIR, INDEX_PATH)}`
    );
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}

main();
