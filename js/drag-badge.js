// Makes every .chip inside #chips draggable (mouse, touch and pen).
const layer = document.querySelector("#chips");
if (layer) {
  layer.querySelectorAll(".chip").forEach((chip) => {
    let offX = 0, offY = 0;
    chip.addEventListener("pointerdown", (e) => {
      const r = chip.getBoundingClientRect();
      offX = e.clientX - r.left; offY = e.clientY - r.top;
      chip.setPointerCapture(e.pointerId);
      chip.classList.add("drag");
    });
    chip.addEventListener("pointermove", (e) => {
      if (!chip.classList.contains("drag")) return;
      const box = layer.getBoundingClientRect();
      const x = Math.min(Math.max(e.clientX - box.left - offX, 0), box.width - chip.offsetWidth);
      const y = Math.min(Math.max(e.clientY - box.top - offY, 0), box.height - chip.offsetHeight);
      chip.style.left = x + "px"; chip.style.top = y + "px";
    });
    const stop = () => chip.classList.remove("drag");
    chip.addEventListener("pointerup", stop);
    chip.addEventListener("pointercancel", stop);
  });
}
