// Adds `app-theme-switching` to <html> for a moment whenever Mantine flips
// the color scheme attribute, so styles/theme-transition.css cross-fades
// surfaces only during a light/dark switch (never on route changes).
const CLASS_NAME = "app-theme-switching";
const DURATION_MS = 250;

if (typeof window !== "undefined" && "MutationObserver" in window) {
  const root = document.documentElement;
  let timer: number | undefined;

  new MutationObserver(() => {
    root.classList.add(CLASS_NAME);
    window.clearTimeout(timer);
    timer = window.setTimeout(
      () => root.classList.remove(CLASS_NAME),
      DURATION_MS,
    );
  }).observe(root, {
    attributes: true,
    attributeFilter: ["data-mantine-color-scheme"],
  });
}

export {};
