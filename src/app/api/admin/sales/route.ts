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
  confirmGuideSale,
  editGuideSale,
  deleteGuideSale,
  SaleConflictError,
} from "@/features/platform/sale-confirmations";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };
export async function POST(request: Request) {
  return mutate(request, "create");
}
export async function PATCH(request: Request) {
  return mutate(request, "edit");
}
export async function DELETE(request: Request) {
  return mutate(request, "delete");
}
async function mutate(
  request: Request,
  operation: "create" | "edit" | "delete",
) {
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
      { error: "Invalid sale confirmation." },
      { status: 400, headers },
    );
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    const current = await readSharedPlatform();
    let next;
    try {
      next =
        operation === "edit"
          ? editGuideSale(current.state, input)
          : operation === "delete"
            ? deleteGuideSale(current.state, input)
            : confirmGuideSale(current.state, input);
    } catch (error) {
      return Response.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "Invalid sale confirmation.",
        },
        { status: error instanceof SaleConflictError ? 409 : 400, headers },
      );
    }
    if (
      next === current.state ||
      (await saveSharedPlatform(next, current.revision))
    )
      return Response.json(
        {
          sale: next.saleConfirmations!.find((sale) => sale.id === input.id),
          deleted: operation === "delete",
        },
        { headers },
      );
  }
  return Response.json(
    { error: "The workspace changed while saving. Please try again." },
    { status: 409, headers },
  );
}
