// Builds the project cards, internship timeline and certificate list from /data/*.json
const esc = (s = "") => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const load = (p) => fetch(p).then((r) => r.json());

export async function renderWork() {
  const box = document.querySelector("#projects");
  if (!box) return;
  try {
    const list = await load("data/projects.json?v=20261226-1");
    box.innerHTML = list.map((p) => `
      <article class="project">
        <div class="project-media">
          <img src="${esc(p.thumb)}" alt="${esc(p.title)} thumbnail" loading="lazy" decoding="async" width="1672" height="941">
        </div>
        <div class="project-body">
          ${p.date ? `<span class="meta">${esc(p.date)}</span>` : ""}
          <h3>${esc(p.title)}</h3>
          <p>${esc(p.desc)}</p>
          ${p.highlights || p.modules || p.accuracyNote ? `
            <details class="project-details">
              <summary>Project highlights and dashboard</summary>
              ${p.highlights ? `<ul>${p.highlights.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>` : ""}
              ${p.modules ? `<h4>Dashboard modules</h4><ul>${p.modules.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>` : ""}
              ${p.accuracyNote ? `<p class="project-note">${esc(p.accuracyNote)}</p>` : ""}
            </details>` : ""}
          <div class="tags">${p.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
          <div class="links"><a href="${esc(p.repo)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>${p.live ? `<a href="${esc(p.live)}" target="_blank" rel="noopener noreferrer">Live demo ↗</a>` : ""}</div>
        </div>
      </article>`).join("");
  } catch (e) { box.innerHTML = '<p class="gh-note">Projects could not load. Serve the site over http (see README).</p>'; }
}

export async function renderExperience() {
  const tl = document.querySelector("#timeline"), cs = document.querySelector("#certs");
  if (!tl || !cs) return;
  try {
    const d = await load("data/experience.json?v=20261221-2");
    tl.innerHTML = d.timeline.map((j) => `
      <div class="job"><h3>${esc(j.role)}</h3><div class="meta">${esc(j.org)} · ${esc(j.period)}</div>
      <ul>${j.points.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("");
    cs.innerHTML = d.certificates.map((c, i) => `
      <a class="cert" href="${esc(c.file)}" target="_blank" rel="noopener" style="--cert-index:${i}" aria-label="Open ${esc(c.name)} from ${esc(c.issuer)}">
        <img src="${esc(c.file)}" alt="${esc(c.name)} certificate from ${esc(c.issuer)}" loading="lazy">
        <span class="cert-caption"><span><b>${esc(c.name)}</b><span>${esc(c.issuer)}${c.date ? " · " + esc(c.date) : ""}</span></span><span class="cert-open" aria-hidden="true">↗</span></span>
      </a>`).join("");
  } catch (e) { tl.innerHTML = '<p class="gh-note">Experience could not load.</p>'; }
}
