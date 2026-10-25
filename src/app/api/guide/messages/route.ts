export async function DELETE() {
  return Response.json(
    { error: "Only Admin can delete messages." },
    { status: 403, headers: { "Cache-Control": "no-store" } },
  );
}
