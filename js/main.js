import { renderWork, renderExperience } from "./render.js?v=20261226-1";
import { renderRepos } from "./github.js?v=20261221-2";
import { initReveal } from "./reveal.js?v=20261221-3";
import { renderToolkit } from "./toolkit.js?v=20261221-4";
import "./contact.js?v=20261221-2";

// Full-screen menu
const menu = document.querySelector("#menu");
const openBtn = document.querySelector("#menu-open");
const closeBtn = document.querySelector("#menu-close");
function setMenu(open) {
  menu.classList.toggle("open", open);
  openBtn.setAttribute("aria-expanded", String(open));
  document.body.style.overflow = open ? "hidden" : "";
  (open ? closeBtn : openBtn).focus({ preventScroll: true });
}
openBtn.addEventListener("click", () => setMenu(true));
closeBtn.addEventListener("click", () => setMenu(false));
menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("open")) setMenu(false); });

// Back to top
const top = document.querySelector("#totop");
addEventListener("scroll", () => top.classList.toggle("show", scrollY > 700), { passive: true });
top.addEventListener("click", () => scrollTo({ top: 0 }));

document.querySelector("#year").textContent = new Date().getFullYear();

// Reveal static content now, and the JSON/API content once it has been rendered
initReveal();
Promise.allSettled([renderWork(), renderExperience(), renderRepos(), renderToolkit()]).then(initReveal);
