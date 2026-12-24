// Scroll reveal: items fade in one by one as they enter the screen and fade out when they leave it.
const SELECTORS = [".sec-head", ".portrait", ".about p", ".about-fact", ".skill-card", ".toolkit div", ".project", ".job", ".cert", ".repo",
  ".gh-more", ".big-title", ".contact-grid .actions", ".contact-grid > div > p", ".msg"];
const seen = new WeakSet();

const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.intersectionRatio >= 0.1) e.target.classList.add("in");   // visible: appear
    else if (!e.isIntersecting) e.target.classList.remove("in");    // fully gone: disappear
  });
}, { threshold: [0, 0.1], rootMargin: "0px 0px -6% 0px" });

// Safe to call many times (also after JSON content is rendered)
export function initReveal() {
  document.querySelectorAll(SELECTORS.join(",")).forEach((el) => {
    if (seen.has(el)) return;
    seen.add(el);
    const i = [...el.parentElement.children].indexOf(el);
    el.style.setProperty("--d", Math.min(i, 6) * 90 + "ms"); // one-by-one stagger
    el.setAttribute("data-reveal", "");
    io.observe(el);
  });
}
