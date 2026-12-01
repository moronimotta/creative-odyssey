// Login + signup forms.
document.addEventListener("app:ready", () => {
  const form = document.getElementById("auth-form");
  if (!form) return;
  const mode = document.body.dataset.page; // "login" | "signup"
  const next = Auth.safeNext(param("next"));
  const errorBox = form.querySelector(".form-error");

  if (param("next")) {
    document.querySelector("[data-gate-note]")?.removeAttribute("hidden");
    document.querySelectorAll("[data-keep-next]").forEach((a) => {
      a.href = `${a.getAttribute("href")}?next=${encodeURIComponent(next)}`;
    });
  }
  if (Auth.current()) {
    location.replace(next);
    return;
  }

  const showError = (msg) => {
    errorBox.textContent = msg;
    errorBox.hidden = false;
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorBox.hidden = true;
    const data = Object.fromEntries(new FormData(form));
    const button = form.querySelector("button[type=submit]");

    if (!data.email || !/^\S+@\S+\.\S+$/.test(data.email)) return showError("Please enter a valid email address.");
    if (mode === "signup") {
      if (!data.name?.trim()) return showError("Please tell us your name.");
      if ((data.password || "").length < 8) return showError("Your password needs at least 8 characters.");
      if (data.password !== data.confirm) return showError("The two passwords don't match.");
    } else if (!data.password) {
      return showError("Please enter your password.");
    }

    button.disabled = true;
    try {
      if (mode === "signup") await Auth.signup(data);
      else await Auth.login(data);
      location.href = next;
    } catch (err) {
      showError(err.message);
      button.disabled = false;
    }
  });
});
