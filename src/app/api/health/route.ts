import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "kampus-platform",
    },
    { status: 200 },
  );
}
