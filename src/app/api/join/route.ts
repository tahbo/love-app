import { NextRequest, NextResponse } from "next/server";
import { getStorageMode, registerParticipant } from "@/lib/store";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      firstName?: unknown;
      age?: unknown;
      city?: unknown;
    };

    const firstName =
      typeof body.firstName === "string" ? body.firstName.trim() : "";
    const city = typeof body.city === "string" ? body.city.trim() : "";
    const ageNum =
      typeof body.age === "number"
        ? body.age
        : typeof body.age === "string"
        ? Number.parseInt(body.age, 10)
        : NaN;

    if (!firstName || firstName.length > 40) {
      return NextResponse.json(
        { error: "Please enter your first name (up to 40 characters)." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(ageNum) || ageNum < 18 || ageNum > 99) {
      return NextResponse.json(
        { error: "Participants must be between 18 and 99 years old." },
        { status: 400 }
      );
    }

    if (city.length < 2 || city.length > 60) {
      return NextResponse.json(
        { error: "Please enter your city." },
        { status: 400 }
      );
    }

    const participant = await registerParticipant({
      firstName,
      age: ageNum,
      city,
    });

    return NextResponse.json(
      { participant, storageMode: getStorageMode() },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not enter the Pods. Please try again." },
      { status: 400 }
    );
  }
}
