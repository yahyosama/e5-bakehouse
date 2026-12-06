const navigation = document.querySelector("#site-nav");
const menuToggle = document.querySelector(".menu-toggle");
const compactLayout = window.matchMedia("(max-width: 900px)");
const mobileDisclosureMotion = window.matchMedia("(max-width: 900px) and (prefers-reduced-motion: no-preference)");
const dropdowns = navigation.querySelectorAll("details");
const dropdownAnimations = new Map();
let requestedDropdown;

function cancelMobileTransition() {
  for (const [dropdown, animation] of dropdownAnimations) {
    animation.cancel();
    dropdown.removeAttribute("data-closing");
  }
  dropdownAnimations.clear();
  requestedDropdown = undefined;
}

async function animateMobileDropdown(dropdown, open) {
  const panel = dropdown.querySelector(".dropdown-panel");
  const startHeight = dropdown.open ? panel.getBoundingClientRect().height : 0;

  dropdownAnimations.get(dropdown)?.cancel();
  dropdown.open = true;
  dropdown.toggleAttribute("data-closing", !open);

  const fullHeight = panel.getBoundingClientRect().height;
  const endHeight = open ? fullHeight : 0;
  const distance = Math.abs(endHeight - startHeight);
  const duration = Math.max(100, 320 * distance / Math.max(fullHeight, 1));
  const animation = panel.animate(
    [{ height: `${startHeight}px` }, { height: `${endHeight}px` }],
    { duration, easing: "cubic-bezier(.35, 0, .35, 1)", fill: "both" },
  );
  dropdownAnimations.set(dropdown, animation);

  await animation.finished.catch(() => {});
  if (dropdownAnimations.get(dropdown) !== animation) return;

  dropdown.open = open;
  dropdown.removeAttribute("data-closing");
  animation.cancel();
  dropdownAnimations.delete(dropdown);
}

function revealMobileDropdown(next) {
  requestedDropdown = next;
  for (const dropdown of dropdowns) {
    if (dropdown === next || (dropdown.open && !dropdown.hasAttribute("data-closing"))) {
      animateMobileDropdown(dropdown, dropdown === next);
    }
  }
}

function syncDropdownGrouping() {
  closeNavigation();
  for (const dropdown of dropdowns) {
    if (mobileDisclosureMotion.matches) dropdown.removeAttribute("name");
    else dropdown.setAttribute("name", "navigation");
  }
}

function setMenuOpen(open) {
  navigation.classList.toggle("is-open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}

function closeNavigation() {
  cancelMobileTransition();
  for (const dropdown of dropdowns) dropdown.open = false;
  setMenuOpen(false);
}

menuToggle.addEventListener("click", () => {
  if (navigation.classList.contains("is-open")) {
    closeNavigation();
  } else {
    setMenuOpen(true);
  }
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".header")) closeNavigation();
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;

  const openDropdown = requestedDropdown || navigation.querySelector("details[open]:not([data-closing])");
  if (openDropdown) {
    if (mobileDisclosureMotion.matches) revealMobileDropdown(null);
    else openDropdown.open = false;
    openDropdown.querySelector("summary").focus();
  } else if (navigation.classList.contains("is-open")) {
    closeNavigation();
    menuToggle.focus();
  }
});

compactLayout.addEventListener("change", closeNavigation);

const allowsHover = window.matchMedia("(any-hover: hover)");
mobileDisclosureMotion.addEventListener("change", syncDropdownGrouping);
syncDropdownGrouping();

function isDesktopMouse(event) {
  return !compactLayout.matches && allowsHover.matches && event.pointerType === "mouse";
}

for (const dropdown of dropdowns) {
  let closeTimeout;
  dropdown.addEventListener("pointerenter", (event) => {
    if (!isDesktopMouse(event)) return;
    clearTimeout(closeTimeout);
    dropdown.open = true;
  });

  dropdown.addEventListener("pointerleave", (event) => {
    if (!isDesktopMouse(event)) return;
    closeTimeout = setTimeout(() => {
      dropdown.open = false;
    }, 110);
  });

  dropdown.querySelector("summary").addEventListener("click", (event) => {
    if (isDesktopMouse(event)) event.preventDefault();
    if (!mobileDisclosureMotion.matches) return;

    event.preventDefault();
    revealMobileDropdown(requestedDropdown === dropdown ? null : dropdown);
  });
}

async function playLogoIntro() {
  const intro = document.querySelector(".site-intro");
  const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
  if (!motion.matches || !intro.animate) return;

  const mark = intro.querySelector(".intro-mark");
  const curtain = intro.querySelector(".intro-curtain");
  const logo = intro.querySelector(".intro-logo");
  const letters = intro.querySelector(".intro-letters");
  const wordmark = document.querySelector(".wordmark");
  const easing = "cubic-bezier(.65, 0, .25, 1)";
  const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

  async function countThrough(selector, characters, interval) {
    const element = letters.querySelector(selector);
    element.classList.add("is-visible");
    for (const character of characters.slice(0, -1)) {
      const glyph = document.createElement("i");
      glyph.className = "intro-glyph";
      glyph.textContent = character;
      element.replaceChildren(glyph);
      await glyph.animate(
        [
          { transform: "scale(0)" },
          { transform: "scale(1)", offset: 0.72 },
          { transform: "scale(1)" },
        ],
        { duration: interval, easing: "ease-out" },
      ).finished;
    }

    element.textContent = characters.at(-1);
    element.classList.add("is-art");
    const transformOrigin = selector === ".intro-letter" ? "29% 50%" : "78% 50%";
    await element.animate(
      [{ transform: "scale(0)", transformOrigin }, { transform: "scale(1)", transformOrigin }],
      { duration: interval, easing: "ease-out" },
    ).finished;
  }

  async function revealWord(selector, offset) {
    const word = letters.querySelector(selector);
    word.classList.add("is-visible", "is-art");
    await word.animate(
      [{ opacity: 0, transform: `translateY(${offset}px)` }, { opacity: 1, transform: "none" }],
      { duration: 480, easing: "cubic-bezier(.22, 1, .36, 1)" },
    ).finished;
  }

  intro.hidden = false;
  try {
    await logo.decode().catch(() => {});
    await wait(100);
    await countThrough(".intro-letter", "abcde", 230);
    await countThrough(".intro-number", "12345", 230);
    await revealWord(".intro-bake", -14);
    await revealWord(".intro-house", 14);

    letters.hidden = true;
    logo.hidden = false;
    await wait(160);

    await curtain.animate(
      [{ transform: "none" }, { transform: "translateY(-100%)" }],
      { duration: 700, easing, fill: "forwards" },
    ).finished;

    const start = mark.getBoundingClientRect();
    const target = wordmark.getBoundingClientRect();
    const transform = `translate(${target.left - start.left}px, ${target.top - start.top}px)
      scale(${target.width / start.width}, ${target.height / start.height})`;
    await mark.animate(
      [{ transform: "none" }, { transform }],
      { duration: 950, easing, fill: "forwards" },
    ).finished;
  } finally {
    intro.hidden = true;
  }

  if (!motion.matches) return;

  const navbarItems = compactLayout.matches
    ? [menuToggle]
    : document.querySelectorAll(".navigation > *, .utilities > *");
  const heroItems = document.querySelectorAll(".hero-content h1, .hero-content .action-area");

  function revealInOrder(items, offset, startDelay, stagger) {
    Array.from(items).forEach((element, index) => {
      element.animate(
        [{ opacity: 0, translate: `0 ${offset}px` }, { opacity: 1, translate: "0 0" }],
        {
          duration: 620,
          delay: startDelay + index * stagger,
          easing: "cubic-bezier(.22, 1, .36, 1)",
          fill: "backwards",
        },
      );
    });
  }

  revealInOrder(navbarItems, -14, 0, 65);
  revealInOrder(heroItems, 20, 70, 105);
}

playLogoIntro();


const magneticHover = window.matchMedia(
  "(min-width: 901px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
);

for (const area of document.querySelectorAll(".action-area")) {
  function resetPosition() {
    area.classList.remove("is-tracking");
    area.style.removeProperty("--magnet-x");
    area.style.removeProperty("--magnet-y");
  }

  area.addEventListener("pointermove", (event) => {
    if (!magneticHover.matches || event.pointerType !== "mouse") return;

    const { left, right, top, bottom, width, height } = area.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
      resetPosition();
      return;
    }

    const x = ((event.clientX - left) / width - 0.5) * 16;
    const y = ((event.clientY - top) / height - 0.5) * 12;
    area.classList.add("is-tracking");
    area.style.setProperty("--magnet-x", `${x}px`);
    area.style.setProperty("--magnet-y", `${y}px`);
  });

  area.addEventListener("pointerleave", resetPosition);
  area.addEventListener("pointercancel", resetPosition);
  magneticHover.addEventListener("change", resetPosition);
}
