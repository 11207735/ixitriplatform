/** Presentation only. Never import these offsets into storage or private reports. */
export const PUBLIC_LIKES_OFFSET = 844;
export const PUBLIC_VIEWS_OFFSET = 1200;
export function publicCounts(likes = 0, visits = 0) {
  return {
    likes: PUBLIC_LIKES_OFFSET + Math.max(0, likes),
    views: PUBLIC_VIEWS_OFFSET + Math.max(0, visits),
  };
}
