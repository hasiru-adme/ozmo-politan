import { NextResponse } from "next/server";

// Public sign-up is closed: clients are invited from Admin → Clients.
export async function POST() {
  return NextResponse.json({ error: "Accounts are by invitation only." }, { status: 403 });
}
