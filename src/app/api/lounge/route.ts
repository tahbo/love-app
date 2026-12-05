import { NextRequest, NextResponse } from "next/server";
import {
  createPracticePod,
  findOrCreateMatch,
  getLoungeStatus,
} from "@/lib/store";

export async function GET(req: NextRequest) {
  const participantId = req.nextUrl.searchParams.get("participantId") ?? "";
  if (!participantId) {
    return NextResponse.json(
      { error: "Missing participantId." },
      { status: 400 }
    );
  }

  const status = await getLoungeStatus(participantId);
  if (!status.participant) {
    return NextResponse.json(
      { error: "Participant session not found." },
      { status: 404 }
    );
  }

  return NextResponse.json(status);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      participantId?: string;
      action?: "match" | "practice";
      cityMode?: "same-city" | "anywhere";
      personaIndex?: number;
    };

    const participantId = body.participantId ?? "";
    if (!participantId) {
      return NextResponse.json(
        { error: "Missing participantId." },
        { status: 400 }
      );
    }

    if (body.action === "practice") {
      const pod = await createPracticePod(participantId, body.personaIndex);
      if (!pod) {
        return NextResponse.json(
          { error: "Participant session expired. Please re-enter." },
          { status: 404 }
        );
      }
      return NextResponse.json({ matched: true, podId: pod.id });
    }

    const result = await findOrCreateMatch(
      participantId,
      body.cityMode === "same-city" ? "same-city" : "anywhere"
    );
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to process lounge action." },
      { status: 400 }
    );
  }
}
