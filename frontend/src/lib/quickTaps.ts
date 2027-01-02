// iOS sends the click of a quick second tap to the element tapped first.
export function sendQuickTapsToTheRightButton() {
  let tapped: HTMLElement | null = null;

  document.addEventListener(
    "pointerup",
    (e) => {
      tapped =
        e.pointerType !== "mouse" && e.target instanceof Element
          ? e.target.closest<HTMLElement>("button, a")
          : null;
    },
    true,
  );

  document.addEventListener(
    "click",
    (e) => {
      if (e.detail < 2 || !tapped) return;
      if (e.target instanceof Node && tapped.contains(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      tapped.click();
    },
    true,
  );
}
