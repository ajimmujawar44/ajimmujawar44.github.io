import { renderWork, renderExperience } from "./render.js";
import { renderRepos } from "./github.js";
import "./drag-badge.js";

// Full-screen menu
const menu = document.querySelector("#menu");
const openBtn = document.querySelector("#menu-open");
const closeBtn = document.querySelector("#menu-close");
function setMenu(open) {
  menu.classList.toggle("open", open);
  openBtn.setAttribute("aria-expanded", open);
  document.body.style.overflow = open ? "hidden" : "";
  (open ? closeBtn : openBtn).focus();
}
openBtn.addEventListener("click", () => setMenu(true));
closeBtn.addEventListener("click", () => setMenu(false));
menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => menu.classList.remove("open") || (document.body.style.overflow = "")));
addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("open")) setMenu(false); });

// Back to top
const top = document.querySelector("#totop");
addEventListener("scroll", () => top.classList.toggle("show", scrollY > 700), { passive: true });
top.addEventListener("click", () => scrollTo({ top: 0 }));

document.querySelector("#year").textContent = new Date().getFullYear();
renderWork(); renderExperience(); renderRepos();
