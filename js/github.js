// Live repository cards from GitHub's free public API (no key needed).
const USER = "ajimmujawar44";
const box = document.querySelector("#repos");
export async function renderRepos() {
  if (!box) return;
  try {
    const res = await fetch(`https://api.github.com/users/${USER}/repos?sort=updated&per_page=30`);
    if (!res.ok) throw new Error(res.status);
    const repos = (await res.json()).filter((r) => !r.fork).slice(0, 6);
    if (!repos.length) throw new Error("empty");
    box.innerHTML = repos.map((r) => `
      <a class="repo" href="${r.html_url}" target="_blank" rel="noopener">
        <b>${r.name}</b><p>${r.description ? r.description.replace(/[<>]/g, "") : "No description yet."}</p>
        <span class="meta">${r.language || "Code"} · ★ ${r.stargazers_count} · Updated ${new Date(r.pushed_at).toLocaleDateString("en", { month: "short", year: "numeric" })}</span>
      </a>`).join("");
  } catch (e) {
    box.innerHTML = `<p class="gh-note">Repositories could not load right now. <a class="links" href="https://github.com/${USER}" target="_blank" rel="noopener">Open GitHub ↗</a></p>`;
  }
}
