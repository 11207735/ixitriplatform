import {
  isAdminAuthenticated,
  sameOrigin,
} from "@/features/platform/admin-auth";
import {
  readSharedPlatform,
  saveSharedPlatform,
  sharedStorageEnabled,
} from "@/features/platform/server-database";
import {
  createOrderReview,
  reviewOrder,
} from "@/features/platform/order-reviews";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };
export async function POST(request: Request) {
  return mutate(request, false);
}
export async function PATCH(request: Request) {
  return mutate(request, true);
}
async function mutate(request: Request, decision: boolean) {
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
  let input;
  try {
    const body = await request.text();
    if (body.length > 5000) throw new Error();
    input = JSON.parse(body);
  } catch {
    return Response.json(
      { error: "Invalid order review." },
      { status: 400, headers },
    );
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    const current = await readSharedPlatform();
    let next;
    try {
      next = decision
        ? reviewOrder(current.state, input)
        : createOrderReview(current.state, input);
    } catch (error) {
      return Response.json(
        {
          error:
            error instanceof Error ? error.message : "Invalid order review.",
        },
        { status: 400, headers },
      );
    }
    if (await saveSharedPlatform(next, current.revision))
      return Response.json({ saved: true }, { headers });
  }
  return Response.json(
    { error: "The workspace changed while saving. Reload and try again." },
    { status: 409, headers },
  );
}
