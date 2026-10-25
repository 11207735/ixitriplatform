import { expect, type APIRequestContext, type Page } from "@playwright/test";

const headers = { Origin: "http://127.0.0.1:3101" };
export const guideTestPassword = "guide-test-password-only";
export async function openGuide(
  page: Page,
  admin: APIRequestContext,
  id: string,
) {
  const access = await admin.post(`/api/admin/guides/${id}/access`, {
    headers,
  });
  expect(access.status()).toBe(200);
  await page.goto((await access.json()).path);
  const { setup } = await (await page.request.get("/api/guide/session")).json();
  const snapshot = await (await admin.get("/api/admin/platform")).json();
  const guide = snapshot.state.guides.find(
    (item: { id: string }) => item.id === id,
  );
  const signedIn = await page.request.fetch("/api/guide/session", {
    method: setup ? "PUT" : "POST",
    headers,
    data: { email: guide.email, password: guideTestPassword },
  });
  expect(signedIn.status(), await signedIn.text()).toBe(200);
  await page.goto("/guide");
}
