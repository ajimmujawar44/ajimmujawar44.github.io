const categories = [
  ["all", "All"],
  ["languages", "Languages"],
  ["data", "Data"],
  ["ml", "ML"],
  ["genai", "GenAI"],
  ["vision", "Vision"],
  ["tools", "Tools"]
];
const categoryLabels = Object.fromEntries(categories.slice(1));
const categoryColors = {
  languages: "#78b8ff",
  data: "#50d6bc",
  ml: "#c5e85a",
  genai: "#c2a0ff",
  vision: "#ffad72",
  tools: "#a9b5c3"
};
const escapeHtml = (value) => String(value).replace(/[&<>"]/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"
}[char]));
const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export async function renderToolkit() {
  const stage = document.querySelector("#tool-orbit");
  const filters = document.querySelector("#tool-filters");
  const code = document.querySelector("#tool-code");
  const count = document.querySelector("#tool-count");
  const primaryMarquee = document.querySelector("#tool-marquee-primary");
  const secondaryMarquee = document.querySelector("#tool-marquee-secondary");
  const summary = document.querySelector("#toolkit-summary");
  if (!stage || !filters || !code || !count || !primaryMarquee || !secondaryMarquee || !summary) return;

  try {
    const response = await fetch("data/toolkit.json?v=20261221-3");
    if (!response.ok) throw new Error(`Toolkit data request failed: ${response.status}`);
    const tools = await response.json();
    if (!Array.isArray(tools) || tools.length !== 33 || tools.some((tool) => !tool.name || !categoryLabels[tool.category])) {
      throw new Error("Toolkit data must contain 33 categorized tools.");
    }

    count.textContent = `${tools.length} dependencies`;
    summary.textContent = `Toolkit: ${tools.map((tool) => tool.name).join(", ")}.`;
    filters.innerHTML = categories.map(([key, label]) => `
      <button class="dep-filter" type="button" data-category="${key}" aria-pressed="${key === "all"}">${label}</button>`).join("");

    const nodeTools = tools.map((tool, index) => {
      const id = slug(tool.name);
      const node = document.createElement("button");
      node.className = `orbit-node category-${tool.category}`;
      node.type = "button";
      node.dataset.toolId = id;
      node.dataset.category = tool.category;
      node.style.setProperty("--node-color", categoryColors[tool.category]);
      node.setAttribute("aria-label", `${tool.name}, ${categoryLabels[tool.category]}`);
      node.title = `${tool.name} · ${categoryLabels[tool.category]}`;
      node.textContent = tool.name;
      stage.append(node);
      return { ...tool, id, index, node };
    });

    let activeCategory = "all";
    let activeToolId = "";
    let paused = false;
    const angles = [0, Math.PI * 0.7, Math.PI * 1.35];
    const radii = [0.2, 0.32, 0.42];
    const ringCounts = [6, 11, 16];
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

    function positionNodes() {
      const radius = Math.min(stage.clientWidth, stage.clientHeight);
      nodeTools.forEach(({ index, node }) => {
        const ring = index < ringCounts[0] ? 0 : index < ringCounts[0] + ringCounts[1] ? 1 : 2;
        const position = ring === 0 ? index : ring === 1 ? index - ringCounts[0] : index - ringCounts[0] - ringCounts[1];
        const ringCount = ringCounts[ring];
        const angle = angles[ring] + position / ringCount * Math.PI * 2;
        const x = Math.cos(angle) * radius * radii[ring];
        const y = Math.sin(angle) * radius * radii[ring];
        node.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
      });
    }

    function renderCode() {
      const visibleTools = activeCategory === "all"
        ? nodeTools
        : nodeTools.filter((tool) => tool.category === activeCategory);
      code.innerHTML = `
        <div class="code-line"><span class="code-brace">{</span></div>
        <div class="code-line code-indent"><span class="code-key">"dependencies"</span>: <span class="code-brace">{</span></div>
        ${visibleTools.map((tool, index) => `
          <div class="code-line dep-row${tool.id === activeToolId ? " active" : ""}" data-tool-id="${tool.id}">
            <span class="code-indent"></span><span class="code-key">"${escapeHtml(tool.name)}"</span><span class="code-colon">:</span>
            <span class="code-value">"${categoryLabels[tool.category]}"</span>${index < visibleTools.length - 1 ? '<span class="code-comma">,</span>' : ""}
            <span class="dep-swatch" style="--node-color:${categoryColors[tool.category]}" aria-hidden="true"></span>
          </div>`).join("")}
        <div class="code-line code-indent"><span class="code-brace">}</span></div>
        <div class="code-line"><span class="code-brace">}</span></div>`;
      nodeTools.forEach(({ node, category }) => {
        node.hidden = activeCategory !== "all" && category !== activeCategory;
      });
    }

    function setActiveTool(toolId) {
      activeToolId = toolId;
      code.querySelectorAll(".dep-row.active").forEach((row) => row.classList.remove("active"));
      if (!toolId) return;
      const row = code.querySelector(`[data-tool-id="${toolId}"]`);
      if (row) {
        row.classList.add("active");
        row.scrollIntoView({ block: "nearest" });
      }
    }

    filters.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-category]");
      if (!button) return;
      activeCategory = button.dataset.category;
      filters.querySelectorAll(".dep-filter").forEach((filter) => {
        filter.setAttribute("aria-pressed", String(filter === button));
      });
      activeToolId = "";
      renderCode();
    });

    nodeTools.forEach(({ id, node }) => {
      node.addEventListener("pointerenter", () => {
        paused = true;
        setActiveTool(id);
      });
      node.addEventListener("pointerleave", () => {
        if (document.activeElement !== node) {
          paused = false;
          setActiveTool("");
        }
      });
      node.addEventListener("focus", () => {
        paused = true;
        setActiveTool(id);
      });
      node.addEventListener("blur", () => {
        paused = false;
        setActiveTool("");
      });
    });

    renderCode();
    positionNodes();
    addEventListener("resize", positionNodes, { passive: true });

    const firstMarquee = tools.map((tool, index) => `
      <span class="marquee-item${index % 2 ? " outlined" : ""}">${escapeHtml(tool.name)}</span>`).join("");
    const secondMarquee = tools.map((tool, index) => `
      <span class="marquee-item"><span>${escapeHtml(tool.name)}</span><small>/${String(index + 1).padStart(2, "0")}</small></span>`).join("");
    primaryMarquee.innerHTML = `<div class="marquee-track">${firstMarquee}${firstMarquee}</div>`;
    secondaryMarquee.innerHTML = `<div class="marquee-track">${secondMarquee}${secondMarquee}</div>`;

    if (!reducedMotion) {
      let previousTime = performance.now();
      function animate(now) {
        const delta = Math.min((now - previousTime) / 1000, 0.05);
        previousTime = now;
        if (!paused && !document.hidden) {
          angles[0] += delta * 0.18;
          angles[1] -= delta * 0.13;
          angles[2] += delta * 0.09;
          positionNodes();
        }
        requestAnimationFrame(animate);
      }
      requestAnimationFrame(animate);
    }
  } catch (error) {
    console.error("Toolkit section could not be rendered.", error);
    count.textContent = "Toolkit unavailable";
    code.textContent = "Could not load toolkit data.";
    stage.setAttribute("aria-label", "Toolkit data could not be loaded");
  }
}
