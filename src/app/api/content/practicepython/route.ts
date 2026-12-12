import fs from "node:fs";
import path from "node:path";
import { NextResponse, connection } from "next/server";

interface PracticePythonItem {
  id: number;
  title: string;
  difficulty: string;
  url: string;
  problemMarkdown: string;
  extrasMarkdown: string;
}

export async function GET() {
  await connection();
  const filePath = path.join(/*turbopackIgnore: true*/ process.cwd(), "content", "practice-python.json");

  if (!fs.existsSync(filePath)) {
    return NextResponse.json({
      synced: false,
      exercises: [],
      message:
        "PracticePython exercises have not been synced yet. Run `npm run sync:content` to cache all 40 exercises locally.",
    });
  }

  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const exercises = JSON.parse(raw) as PracticePythonItem[];
    return NextResponse.json({
      synced: true,
      exercises: exercises.sort((a, b) => a.id - b.id),
    });
  } catch (error) {
    return NextResponse.json(
      {
        synced: false,
        exercises: [],
        message:
          error instanceof Error
            ? `Failed to read PracticePython cache: ${error.message}`
            : "Failed to read PracticePython cache.",
      },
      { status: 500 }
    );
  }
}
