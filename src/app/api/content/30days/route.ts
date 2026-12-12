import fs from "node:fs";
import path from "node:path";
import { NextResponse, connection } from "next/server";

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

export async function GET() {
  await connection();
  const indexPath = path.join(/*turbopackIgnore: true*/ process.cwd(), "content", "30-days-index.json");

  if (!fs.existsSync(indexPath)) {
    return NextResponse.json({
      synced: false,
      days: [],
      message:
        "30-Days-Of-Python content has not been synced yet. Run `npm run sync:content` to pull the repository locally.",
    });
  }

  try {
    const raw = fs.readFileSync(indexPath, "utf8");
    const indexMap = JSON.parse(raw) as Record<string, DayIndexEntry>;
    const days = Object.values(indexMap)
      .sort((a, b) => a.day - b.day)
      .map((entry) => ({
        day: entry.day,
        title: entry.title,
        counts: {
          level1: entry.exercises.level1.length,
          level2: entry.exercises.level2.length,
          level3: entry.exercises.level3.length,
        },
      }));

    return NextResponse.json({
      synced: true,
      days,
    });
  } catch (error) {
    return NextResponse.json(
      {
        synced: false,
        days: [],
        message:
          error instanceof Error
            ? `Failed to read 30-days index: ${error.message}`
            : "Failed to read 30-days index.",
      },
      { status: 500 }
    );
  }
}
