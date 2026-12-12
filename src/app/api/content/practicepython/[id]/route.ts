import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

interface PracticePythonItem {
  id: number;
  title: string;
  difficulty: string;
  url: string;
  problemMarkdown: string;
  extrasMarkdown: string;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const exerciseId = Number.parseInt(id, 10);

  if (!Number.isFinite(exerciseId) || exerciseId < 1) {
    return NextResponse.json(
      { error: "Invalid PracticePython exercise ID." },
      { status: 400 }
    );
  }

  const filePath = path.join(process.cwd(), "content", "practice-python.json");

  if (!fs.existsSync(filePath)) {
    return NextResponse.json({
      synced: false,
      id: exerciseId,
      title: `Exercise #${exerciseId}`,
      difficulty: "Unknown",
      url: "https://www.practicepython.org/",
      problemMarkdown: "",
      extrasMarkdown: "",
      message:
        "PracticePython exercises have not been synced yet. Run `npm run sync:content` in your terminal to cache all 40 exercises locally.",
    });
  }

  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const items = JSON.parse(raw) as PracticePythonItem[];
    const found = items.find((item) => item.id === exerciseId);

    if (!found) {
      return NextResponse.json({
        synced: false,
        id: exerciseId,
        title: `Exercise #${exerciseId}`,
        difficulty: "Unknown",
        url: "https://www.practicepython.org/",
        problemMarkdown: "",
        extrasMarkdown: "",
        message: `Exercise #${exerciseId} was not found in content/practice-python.json.`,
      });
    }

    return NextResponse.json({
      synced: true,
      ...found,
    });
  } catch (error) {
    return NextResponse.json(
      {
        synced: false,
        id: exerciseId,
        title: `Exercise #${exerciseId}`,
        difficulty: "Unknown",
        url: "https://www.practicepython.org/",
        problemMarkdown: "",
        extrasMarkdown: "",
        message:
          error instanceof Error
            ? `Failed to read PracticePython cache: ${error.message}`
            : "Failed to read PracticePython cache.",
      },
      { status: 500 }
    );
  }
}
