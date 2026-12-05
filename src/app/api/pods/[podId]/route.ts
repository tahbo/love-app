import { NextRequest, NextResponse } from "next/server";
import {
  addPodMessage,
  advancePodPrompt,
  extendPodTimer,
  getPublicPodView,
  leavePod,
  submitPodDecision,
  submitRevealShare,
} from "@/lib/store";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ podId: string }> }
) {
  const { podId } = await context.params;
  const participantId = req.nextUrl.searchParams.get("participantId") ?? "";

  if (!participantId) {
    return NextResponse.json(
      { error: "Missing participantId." },
      { status: 400 }
    );
  }

  const view = await getPublicPodView(podId, participantId);
  if (!view) {
    return NextResponse.json(
      { error: "Pod session not found." },
      { status: 404 }
    );
  }

  return NextResponse.json(view);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ podId: string }> }
) {
  try {
    const { podId } = await context.params;
    const body = (await req.json()) as {
      participantId?: string;
      action?:
        | "message"
        | "next-prompt"
        | "extend"
        | "decide"
        | "reveal-share"
        | "leave";
      text?: string;
      decision?: "propose" | "pass";
      contact?: string;
      note?: string;
    };

    const participantId = body.participantId ?? "";
    if (!participantId) {
      return NextResponse.json(
        { error: "Missing participantId." },
        { status: 400 }
      );
    }

    switch (body.action) {
      case "message": {
        const view = await addPodMessage(podId, participantId, body.text ?? "");
        if (!view) {
          return NextResponse.json({ error: "Pod not found." }, { status: 404 });
        }
        return NextResponse.json(view);
      }
      case "next-prompt": {
        const view = await advancePodPrompt(podId, participantId);
        if (!view) {
          return NextResponse.json({ error: "Pod not found." }, { status: 404 });
        }
        return NextResponse.json(view);
      }
      case "extend": {
        const view = await extendPodTimer(podId, participantId);
        if (!view) {
          return NextResponse.json({ error: "Pod not found." }, { status: 404 });
        }
        return NextResponse.json(view);
      }
      case "decide": {
        if (body.decision !== "propose" && body.decision !== "pass") {
          return NextResponse.json(
            { error: "Invalid decision." },
            { status: 400 }
          );
        }
        const view = await submitPodDecision(
          podId,
          participantId,
          body.decision
        );
        if (!view) {
          return NextResponse.json({ error: "Pod not found." }, { status: 404 });
        }
        return NextResponse.json(view);
      }
      case "reveal-share": {
        const view = await submitRevealShare(podId, participantId, {
          contact: body.contact,
          note: body.note,
        });
        if (!view) {
          return NextResponse.json(
            { error: "Reveal is not unlocked for this pod." },
            { status: 400 }
          );
        }
        return NextResponse.json(view);
      }
      case "leave": {
        await leavePod(podId, participantId);
        return NextResponse.json({ ok: true });
      }
      default:
        return NextResponse.json({ error: "Unknown action." }, { status: 400 });
    }
  } catch {
    return NextResponse.json(
      { error: "Failed to update pod." },
      { status: 400 }
    );
  }
}
