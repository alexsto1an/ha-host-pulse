// What both pages have: the top bar, and a button on each piece of code that copies it.

const bar = (): void => {
  document.documentElement.classList.toggle("scrolled", scrollY > 8);
};
addEventListener("scroll", bar, { passive: true });
bar();

// The part in view, marked in the top bar
const nav = document.querySelector<HTMLElement>(".topnav");
const links = [...document.querySelectorAll<HTMLAnchorElement>(".topnav a")];

function mark(id: string): void {
  const current = links.find((a) => a.hash === `#${id}`);
  for (const link of links) {
    if (link === current) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
  nav?.toggleAttribute("data-at", !!current);
  if (current) nav?.style.setProperty("--at", `${current.offsetLeft + current.offsetWidth / 2}px`);
}

const spy = new IntersectionObserver(
  (entries) => {
    for (const { isIntersecting, target } of entries)
      if (isIntersecting) mark((target as HTMLElement).dataset.under ?? target.id);
  },
  { rootMargin: "-45% 0px -54% 0px" },
);
for (const part of document.querySelectorAll("main > section, main > header")) spy.observe(part);

for (const pre of document.querySelectorAll("pre")) {
  const box = document.createElement("div");
  box.className = "code";
  pre.replaceWith(box);
  const copy = document.createElement("button");
  copy.type = "button";
  copy.className = "copy";
  copy.textContent = "Copy";
  let back: ReturnType<typeof setTimeout>;
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent ?? "");
      copy.textContent = "Copied";
      copy.dataset.done = "";
    } catch {
      copy.textContent = "Select it to copy";
    }
    clearTimeout(back);
    back = setTimeout(() => {
      copy.textContent = "Copy";
      delete copy.dataset.done;
    }, 1800);
  };
  // a longer block is scrolled sideways, also with the keyboard
  pre.tabIndex = 0;
  box.append(pre, copy);
}
