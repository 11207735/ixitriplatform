export function isMessageLink(value: string) {
  if (/^\/(?!\/)/.test(value)) {
    return !/[\\\s\u0000-\u001f]/.test(value) && !/^\/%(?:2f|5c)/i.test(value);
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}
