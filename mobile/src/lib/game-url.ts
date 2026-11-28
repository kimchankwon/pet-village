const DEFAULT_GAME_URL = "https://kimchankwon.github.io/pet-village/";

export function gameUrl(base = process.env.EXPO_PUBLIC_GAME_URL ?? DEFAULT_GAME_URL): string {
  const url = new URL(base);
  url.searchParams.set("embed", "native");
  return url.toString();
}

export function gameOrigin(base = process.env.EXPO_PUBLIC_GAME_URL ?? DEFAULT_GAME_URL): string {
  return new URL(base).origin;
}
