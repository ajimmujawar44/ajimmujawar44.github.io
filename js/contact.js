// Quick message form. With a Formspree URL in data-endpoint it sends in the background;
// without one it opens the visitor's email app with the message filled in.
const form = document.querySelector("#msg-form");
const status = document.querySelector("#msg-status");
const TO = "ajimmujawar44@gmail.com";

if (form) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    if (data.get("_gotcha")) return;                       // spam trap
    const name = (data.get("name") || "").trim(), email = (data.get("email") || "").trim(), message = (data.get("message") || "").trim();
    if (!name || !/^\S+@\S+\.\S+$/.test(email) || !message) {
      status.textContent = "Please enter your name, a valid email and a message."; return;
    }
    const endpoint = form.dataset.endpoint;
    if (!endpoint) {
      const body = `${message}\n\n— ${name} (${email})`;
      location.href = `mailto:${TO}?subject=${encodeURIComponent("Portfolio message from " + name)}&body=${encodeURIComponent(body)}`;
      status.textContent = "Your email app should open with the message ready to send.";
      return;
    }
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true; status.textContent = "Sending…";
    try {
      const res = await fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(res.status);
      form.reset(); status.textContent = "Message sent. Thank you, I'll reply soon.";
    } catch (err) {
      status.textContent = `Could not send. Please email ${TO} directly.`;
    } finally { btn.disabled = false; }
  });
}
