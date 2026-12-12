import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

interface DayIndexEntry {
  day: number;
  title: string;
  markdownPath: string;
  exercises: {
    level1: string[];
    level2: string[];
    level3: string[];
  };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ day: string }> }
) {
  const { day } = await context.params;
  const dayNum = Number.parseInt(day, 10);

  if (!Number.isFinite(dayNum) || dayNum < 1 || dayNum > 30) {
    return NextResponse.json(
      { error: "Invalid day number (expected 1-30)." },
      { status: 400 }
    );
  }

  const rootDir = process.cwd();
  const indexPath = path.join(rootDir, "content", "30-days-index.json");

  if (!fs.existsSync(indexPath)) {
    return NextResponse.json({
      synced: false,
      day: dayNum,
      title: `Day ${dayNum}`,
      markdown: "",
      exercises: { level1: [], level2: [], level3: [] },
      message:
        "30-Days-Of-Python content has not been synced yet. Run `npm run sync:content` in your terminal to pull the local repository.",
    });
  }

  try {
    const rawIndex = fs.readFileSync(indexPath, "utf8");
    const indexMap = JSON.parse(rawIndex) as Record<string, DayIndexEntry>;
    const entry = indexMap[String(dayNum)];

    if (!entry) {
      return NextResponse.json({
        synced: false,
        day: dayNum,
        title: `Day ${dayNum}`,
        markdown: "",
        exercises: { level1: [], level2: [], level3: [] },
        message: `Day ${dayNum} was not found in content/30-days-index.json. Re-run \`npm run sync:content\`.`,
      });
    }

    const contentDir = path.resolve(rootDir, "content", "30-days");
    const relSubPath = entry.markdownPath.replace(/^content\/30-days\//, "");
    const absMdPath = path.resolve(/*turbopackIgnore: true*/ contentDir, relSubPath);
    if (!absMdPath.startsWith(contentDir + path.sep)) {
      return NextResponse.json({ error: "Invalid markdown path." }, { status: 400 });
    }

    const markdown = fs.existsSync(absMdPath)
      ? fs.readFileSync(absMdPath, "utf8")
      : "";

    return NextResponse.json({
      synced: true,
      day: entry.day,
      title: entry.title,
      markdownPath: entry.markdownPath,
      markdown,
      exercises: entry.exercises,
    });
  } catch (error) {
    return NextResponse.json(
      {
        synced: false,
        day: dayNum,
        title: `Day ${dayNum}`,
        markdown: "",
        exercises: { level1: [], level2: [], level3: [] },
        message:
          error instanceof Error
            ? `Failed to read synced day content: ${error.message}`
            : "Failed to read synced day content.",
      },
      { status: 500 }
    );
  }
}
