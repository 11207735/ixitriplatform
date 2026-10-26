import {
  isAdminAuthenticated,
  sameOrigin,
} from "@/features/platform/admin-auth";
import {
  readSharedPlatform,
  saveSharedPlatform,
  sharedStorageEnabled,
} from "@/features/platform/server-database";
import { saveBankTransfer } from "@/features/platform/transfers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  if (!sameOrigin(request))
    return Response.json(
      { error: "Invalid request origin." },
      { status: 403, headers },
    );
  if (!sharedStorageEnabled() || !(await isAdminAuthenticated()))
    return Response.json(
      { error: "Sign in to Admin." },
      { status: 401, headers },
    );
  let body;
  try {
    const raw = await request.text();
    if (raw.length > 5000) throw new Error();
    body = JSON.parse(raw);
    if (
      typeof body.id !== "string" ||
      !/^[a-zA-Z0-9-]{1,80}$/.test(body.id) ||
      !body.input
    )
      throw new Error();
  } catch {
    return Response.json(
      { error: "Invalid transfer record." },
      { status: 400, headers },
    );
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    const current = await readSharedPlatform();
    let next;
    try {
      next = saveBankTransfer(
        current.state,
        body.input,
        body.id,
        body.expectedUpdatedAt,
      );
    } catch (error) {
      return Response.json(
        {
          error:
            error instanceof Error ? error.message : "Invalid transfer record.",
        },
        { status: 400, headers },
      );
    }
    if (
      next === current.state ||
      (await saveSharedPlatform(next, current.revision))
    )
      return Response.json({ saved: true }, { headers });
  }
  return Response.json(
    { error: "The workspace changed while saving. Please try again." },
    { status: 409, headers },
  );
}
