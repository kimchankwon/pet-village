export type MenuView = "root" | "colour" | "names" | "pet";

/**
 * What the menu shows. With no profile the game is loading or reloading, so
 * only the root view (whose game actions are disabled) may show; an open
 * colour, names or change-pet view closes so nothing in it can send.
 */
export function visibleMenuView(chosen: MenuView, gameReady: boolean): MenuView {
  return gameReady ? chosen : "root";
}
