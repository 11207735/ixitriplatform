/** Image references only; remote URLs bypass server optimization to avoid arbitrary server fetches. */
export function isCatalogImageSource(src: string) {
  if (/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src))
    return src.length < 3_000_000;
  if (/^\/[a-zA-Z0-9/_ .-]+\.(?:png|jpe?g|webp|avif|svg)$/i.test(src)) {
    return !src.startsWith("//") && !src.split("/").includes("..");
  }
  try {
    const url = new URL(src);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      ["i.etsystatic.com", "images.unsplash.com", "images.pexels.com"].includes(
        url.hostname,
      )
    );
  } catch {
    return false;
  }
}
