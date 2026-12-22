(() => {
  const $ = (id) => document.getElementById(id);
  const PAGES = ["done", "pay", "autopay", "services", "plan-change", "addons", "usage", "billing", "profile", "features", "sim", "inbox", "messages", "account", "notif", "notif-email", "notif-push"];
  const ORDER = ["lock", "home", "welcome", "drawer", "again", "signin", "verify", "code", "enroll", ...PAGES, "settings", "learn", "os"];
  const TABS = { home: "done", services: "services", usage: "usage", billing: "billing" };
  const TAB_ROUTES = Object.values(TABS);
  const UP = { pay: "done", autopay: "billing", "plan-change": "services", addons: "done", profile: "done", features: "account", sim: "account", inbox: "done", messages: "profile", account: "done", notif: "account", "notif-email": "notif", "notif-push": "notif" };
  const LIGHT = ["lock", "home", "welcome", "drawer"];
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const MAX_ATTEMPTS = 3;

  const state = {
    route: null, back: {}, goingBack: false, msgSub: null,
    platform: new URLSearchParams(location.search).get("platform") || localStorage.getItem("fm-bio-platform") || "ios",
    email: "",
    channel: "sms",
    code: "",
    delivered: false,
    attempts: 0,
    source: "manual",
    bio: false, remembered: null, device: "ok", offer: false, fails: 0, promptFails: 0, locked: false,
    autoPrompt: false, iosAsked: false, offlineOnce: true,
  };
  let timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

  /* ---------- Messages ---------- */
  const smsText = (code) =>
    `Your Freedom Mobile verification code is ${code}. Freedom will NEVER ask for this code. Do not share it with anyone.\n\n@myaccount.freedommobile.ca #${code}`;
  const emailText = (code) => `Your verification code is ${code}. Use it to sign in to My Account. It expires in 10 minutes.`;
  

  /* ---------- Clock ---------- */
  const tick = () => {
    const d = new Date();
    const t = `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`;
    const day = d.toLocaleDateString("en-CA", { weekday: "long", month: "long", day: "numeric" });
    ["sb-time", "lock-time", "os-clock"].forEach((id) => ($(id).textContent = t));
    ["lock-date", "os-date"].forEach((id) => ($(id).textContent = day));
    $("cal-day").textContent = d.getDate();
  };
  tick();
  setInterval(tick, 15000);

  /* ---------- Platform ---------- */
  function setPlatform(p) {
    state.platform = p === "android" ? "android" : "ios";
    localStorage.setItem("fm-bio-platform", state.platform);
    $("device").classList.toggle("android", state.platform === "android");
    document.querySelectorAll("[data-platform]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.platform === state.platform)));
    if (state.ready) { renderScenario(); applyCopy(); }
    setCodeStep();
    if (state.route === "code") startCode();
  }
  document.querySelectorAll("[data-platform]").forEach((b) => b.addEventListener("click", () => setPlatform(b.dataset.platform)));

  function setCodeStep() {
    const email = state.channel === "email";
    const step = document.querySelector('[data-step="code"]');
    if (!step) return;
    step.innerHTML = state.platform === "ios"
      ? `Tap <b>From ${email ? "Mail" : "Messages"}</b> above the keypad`
      : `Tap <b>From ${email ? "email" : "Messages"}</b> above the keypad`;
  }

  /* ---------- Routing ---------- */
  function parse() {
    const parts = location.hash.replace(/^#\/?/, "").split("/");
    const route = ORDER.includes(parts[0]) ? parts[0] : "lock";
    return { route, via: parts[1] === "email" ? "email" : "sms", sub: parts.slice(1).join("/") };
  }
  const SIGNED = new Set([...PAGES, "settings", "learn", "os"]);

  function render() {
    const { route, via, sub } = parse();
    const prev = state.route;
    if (prev === route && !(route === "code" && via !== state.channel) && !(route === "messages" && sub !== state.msgSub)) return;
    clearTimers();
    hideBanner(true);
    closeKeypad(true);
    if (SIGNED.has(route)) state.session = true;
    if (PAGES.includes(route) && prev && prev !== route && UP[route]) {
      if (state.goingBack) { /* keep the saved parent */ }
      else if (state.back[prev] !== route) state.back[route] = SIGNED.has(prev) ? prev : UP[route];
    }
    state.goingBack = false;

    const screen = route === "drawer" ? "welcome" : route;
    const back = prev && ORDER.indexOf(route) < ORDER.indexOf(prev);
    const tabSwitch = TAB_ROUTES.includes(route) && TAB_ROUTES.includes(prev);
    document.querySelectorAll(".screen").forEach((s) => {
      const show = s.id === `scr-${screen}`;
      if (show && s.hidden && prev) {
        s.classList.remove("slide", "slide-back", "fade-in-tab");
        void s.offsetWidth;
        s.classList.add(tabSwitch ? "fade-in-tab" : back ? "slide-back" : "slide");
      }
      s.hidden = !show;
    });
    state.route = route;

    $("status-bar").classList.toggle("light", LIGHT.includes(route));
    $("home-indicator").classList.toggle("light", ["lock", "home", "welcome"].includes(route));
    if (route === "drawer") openDrawer(); else if (!$("drawer").hidden) closeDrawer();

    if (!["fid", "bp", "ios-alert"].every((id) => $(id).hidden)) closeAllPrompts();
    emit(route);
    if (route === "settings") prepSettings();
    if (route === "enroll") { $("enroll-on").focus({ preventScroll: true }); }

    if (route === "again") prepAgain();
    if (route === "signin") prepSignin();
    if (route === "verify") prepVerify();
    if (route === "code") { state.channel = via; startCode(); }
    closeShop(true);
    const page = $(`scr-${screen}`);
    if (page && page.classList.contains("app-page")) { page.scrollTop = 0; paintTabs(page.dataset.tab); }
    if (route === "inbox") openInbox();
    if (route === "messages") openMessages(sub);
    if (route === "sim" || route === "pay") document.querySelectorAll(`#scr-${route} .field-error`).forEach((n) => (n.hidden = true));
    if (route === "learn") $("scr-learn").scrollTop = 0;
    if (route === "os") { if (!state.osMode) state.osMode = state.device; renderOS(); }
    if (route === "settings" || route === "notif-push") state.osMode = null;
    if (route === "notif-push") prepPush();
  }
  const go = (hash) => { location.hash = `#/${hash}`; };
  const goUp = () => { state.goingBack = true; go(state.back[state.route] || UP[state.route] || "done"); };
  window.addEventListener("hashchange", render);
  document.querySelectorAll("[data-back]").forEach((b) => b.addEventListener("click", () => { state.goingBack = true; go(b.dataset.back); }));
  document.addEventListener("click", (e) => {
    const nip = e.target.closest("[data-not-in-prototype]");
    if (nip) { e.preventDefault(); return toast("Not part of this prototype"); }
    const up = e.target.closest("[data-up]");
    if (up) { e.preventDefault(); return goUp(); }
    const to = e.target.closest("[data-go]");
    if (to) { e.preventDefault(); go(to.dataset.go); }
  });

  /* ---------- Toast ---------- */
  function toast(text) {
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = text;
    $("device").appendChild(el);
    setTimeout(() => el.remove(), 1800);
  }

  /* ---------- Lock + home screens ---------- */
  $("scr-lock").addEventListener("click", () => go("home"));
  $("open-freedom").addEventListener("click", () => {
    const n = $("signin-notice");
    n.hidden = true;
    void n.offsetWidth;
    n.hidden = false;
    splash();
    go(state.session ? "done" : "welcome");
  });
  $("signin-notice-close").addEventListener("click", () => { $("signin-notice").hidden = true; });

  /* ---------- 2. Drawer ---------- */
  function openDrawer() {
    $("drawer").classList.remove("leaving");
    $("drawer").hidden = false;
    $("drawer-error").hidden = true;
    $("drawer-email").value = state.email;
    setTimeout(() => $("drawer-email").focus(), 350);
  }
  function closeDrawer() {
    const d = $("drawer");
    if (d.hidden) return;
    d.classList.add("leaving");
    setTimeout(() => { d.hidden = true; d.classList.remove("leaving"); }, 240);
  }
  $("open-drawer").addEventListener("click", () => {
    if (!state.remembered) return go("drawer");
    if (state.bio && state.device === "changed") return bioChanged();
    if (state.bio && state.device !== "none" && !state.locked) return startBio("login");
    if (state.locked) return showLocked();
    if (state.bio) return showNotSet();
    state.email = state.remembered;
    go("drawer");
  });
  $("close-drawer").addEventListener("click", () => go("welcome"));
  $("drawer").addEventListener("click", (e) => { if (e.target === $("drawer")) go("welcome"); });
  $("drawer-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const email = $("drawer-email").value.trim();
    if (!EMAIL_RE.test(email)) { $("drawer-error").hidden = false; return; }
    state.email = email;
    go("signin");
  });

  /* ---------- 3. Sign in ---------- */
  const syncFilled = (input, field) => field.classList.toggle("filled", input.value.length > 0);
  function prepSignin() {
    $("email").value = state.email;
    $("password").value = "";
    $("password").type = "password";
    $("signin-error").hidden = true;
    ["email-field", "password-field"].forEach((f) => $(f).classList.remove("invalid"));
    syncFilled($("email"), $("email-field"));
    syncFilled($("password"), $("password-field"));
    $("toggle-password").hidden = true;
    $("clear-email").hidden = !$("email").value;
    setTimeout(() => $(state.email ? "password" : "email").focus(), 260);
  }
  $("email").addEventListener("input", () => { syncFilled($("email"), $("email-field")); $("clear-email").hidden = !$("email").value; });
  $("password").addEventListener("input", () => { syncFilled($("password"), $("password-field")); $("toggle-password").hidden = !$("password").value; });
  $("clear-email").addEventListener("click", () => { $("email").value = ""; syncFilled($("email"), $("email-field")); $("email").focus(); });
  $("toggle-password").addEventListener("click", () => {
    const show = $("password").type === "password";
    $("password").type = show ? "text" : "password";
    $("toggle-password").setAttribute("aria-label", show ? "Hide password" : "Show password");
  });
  $("signin-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const email = $("email").value.trim();
    const pw = $("password").value;
    $("email-field").classList.toggle("invalid", !EMAIL_RE.test(email));
    $("password-field").classList.toggle("invalid", !pw);
    if (!EMAIL_RE.test(email) || !pw) {
      $("signin-error").textContent = !EMAIL_RE.test(email) ? "Enter a valid email address." : "Enter your password.";
      $("signin-error").hidden = false;
      return;
    }
    state.email = email;
    const btn = e.submitter || $("signin-form").querySelector("[type=submit]");
    btn.classList.add("loading");
    setTimeout(() => { btn.classList.remove("loading"); go("verify"); }, 700);
  });

  /* ---------- 4. Verification channel ---------- */
  const maskEmail = (email) => {
    const [user, domain] = (email || "cyucezeytinci@freedommobile.ca").split("@");
    return `${user[0]}***${user.length > 1 ? user[user.length - 1] : ""}@${domain}`;
  };
  function prepVerify() {
    $("masked-email").textContent = maskEmail(state.email);
    $("verify-error").hidden = true;
    document.querySelectorAll('input[name="channel"]').forEach((r) => (r.checked = false));
  }
  $("verify-form").addEventListener("change", () => ($("verify-error").hidden = true));
  $("verify-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const picked = document.querySelector('input[name="channel"]:checked');
    if (!picked) { $("verify-error").hidden = false; return; }
    const btn = e.submitter || $("verify-form").querySelector("[type=submit]");
    btn.classList.add("loading");
    setTimeout(() => { btn.classList.remove("loading"); go(picked.value === "email" ? "code/email" : "code"); }, 600);
  });

  /* ---------- 5. Code entry + autofill ---------- */
  const codeInput = $("code");
  const newCode = () => String(Math.floor(100000 + Math.random() * 900000));
  const sourceLabel = () => (state.channel !== "email" ? "Messages" : state.platform === "android" ? "email" : "Mail");

  function setCodeValue(v) {
    codeInput.value = v;
    syncFilled(codeInput, $("code-field"));
    placeCaret();
  }
  function placeCaret() {
    const cs = getComputedStyle(codeInput);
    const ctx = (placeCaret.c ||= document.createElement("canvas").getContext("2d"));
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const ls = parseFloat(cs.letterSpacing) || 0;
    const w = codeInput.value ? ctx.measureText(codeInput.value).width + ls * codeInput.value.length : 0;
    $("code-field").style.setProperty("--caret", `${w}px`);
  }

  function startCode() {
    clearTimers();
    hideBanner(true);
    state.code = newCode();
    state.delivered = false;
    state.attempts = 0;
    state.source = "manual";
    setCodeValue("");
    $("code-field").classList.remove("autofilled", "invalid");
    $("code-ok").hidden = true;
    $("code-error").hidden = true;
    $("code-submit").disabled = false;
    $("code-dest").textContent = state.channel === "email" ? maskEmail(state.email) : "********94";
    setCodeStep();
    resetSuggestion();
    later(openKeypad, 350);
    later(deliver, 1900);
  }

  function deliver() {
    state.delivered = true;
    const isEmail = state.channel === "email";
    showBanner({
      icon: isEmail ? "mail" : "sms",
      title: "Freedom Mobile",
      text: isEmail ? `Mail · ${emailText(state.code)}` : smsText(state.code),
    });
    $("qt-from").textContent = `From ${sourceLabel()}`;
    $("qt-code").textContent = state.code;
    $("qt-suggest").disabled = false;
    $("qt-suggest").classList.remove("new");
    void $("qt-suggest").offsetWidth;
    $("qt-suggest").classList.add("new");
  }

  function resetSuggestion() {
    $("qt-from").textContent = "";
    $("qt-code").textContent = "";
    $("qt-suggest").disabled = true;
  }

  function autofill(source) {
    state.source = source;
    closeKeypad();
    hideBanner();
    setCodeValue(state.code);
    $("code-field").classList.add("autofilled");
    $("code-ok-text").textContent = `Code filled from ${sourceLabel()}`;
    $("code-ok").hidden = false;
    $("code-error").hidden = true;
    later(() => submitCode(), 650);
  }

  function submitCode() {
    const v = codeInput.value;
    $("code-field").classList.remove("invalid");
    if (state.attempts >= MAX_ATTEMPTS) return;
    if (v && v.length !== 6) return showCodeError("Enter the 6-digit code.");
    if (v && v !== state.code) {
      state.attempts++;
      const left = MAX_ATTEMPTS - state.attempts;
      $("code-field").classList.add("invalid");
      if (!left) {
        $("code-submit").disabled = true;
        closeKeypad();
        resetSuggestion();
        return showCodeError("Too many attempts. This code no longer works. Tap Resend to get a new one.");
      }
      return showCodeError(`That code doesn't match. ${left} attempt${left > 1 ? "s" : ""} left.`);
    }
    closeKeypad();
    const btn = $("code-submit");
    btn.classList.add("loading");
    later(() => {
      btn.classList.remove("loading"); go(afterCode());
      if (state.notice) { const t = state.notice; state.notice = null; setTimeout(() => toast(t), 500); }
    }, 900);
  }
  function showCodeError(text) {
    $("code-ok").hidden = true;
    $("code-error").textContent = text;
    $("code-error").hidden = false;
  }

  function typeKey(k) {
    if (state.route !== "code" || state.attempts >= MAX_ATTEMPTS) return;
    $("code-field").classList.remove("autofilled", "invalid");
    $("code-ok").hidden = true;
    $("code-error").hidden = true;
    state.source = "manual";
    let v = codeInput.value;
    v = k === "del" ? v.slice(0, -1) : (v + k).slice(0, 6);
    setCodeValue(v);
    if (v.length === 6) later(submitCode, 250);
  }

  $("code-form").addEventListener("submit", (e) => { e.preventDefault(); submitCode(); });
  $("code-field").addEventListener("click", openKeypad);
  $("scr-code").addEventListener("click", (e) => {
    if (!e.target.closest("#code-field, button, a")) closeKeypad();
  });
  $("resend").addEventListener("click", () => {
    toast(state.channel === "email" ? "New code sent by email" : "New code sent by text");
    startCode();
  });
  $("qt-suggest").addEventListener("click", () => { if (!$("qt-suggest").disabled) autofill("quicktype"); });

  document.addEventListener("keydown", (e) => {
    if (state.route !== "code" || $("keypad").hidden) return;
    if (/^\d$/.test(e.key)) { e.preventDefault(); typeKey(e.key); }
    else if (e.key === "Backspace") { e.preventDefault(); typeKey("del"); }
    else if (e.key === "Enter") { e.preventDefault(); submitCode(); }
  });
  document.querySelectorAll("#keypad [data-key]").forEach((b) => b.addEventListener("click", () => typeKey(b.dataset.key)));

  function openKeypad() {
    if (state.route !== "code" || state.attempts >= MAX_ATTEMPTS) return;
    $("code-field").classList.add("focus");
    placeCaret();
    const k = $("keypad");
    k.classList.remove("leaving");
    k.hidden = false;
  }
  function closeKeypad(instant) {
    $("code-field").classList.remove("focus");
    const k = $("keypad");
    if (k.hidden) return;
    if (instant) { k.hidden = true; return; }
    k.classList.add("leaving");
    setTimeout(() => { k.hidden = true; k.classList.remove("leaving"); }, 210);
  }

  /* ---------- Banner ---------- */
  let bannerTimer;
  function showBanner({ icon, title, text }) {
    const b = $("banner");
    clearTimeout(bannerTimer);
    $("pb-icon").className = `pb-icon ${icon}`;
    $("pb-title").textContent = title;
    $("pb-text").textContent = text.replace(/\n+/g, " ");
    b.classList.remove("leaving");
    b.hidden = true;
    void b.offsetWidth;
    b.hidden = false;
    bannerTimer = setTimeout(hideBanner, 6000);
  }
  function hideBanner(instant) {
    const b = $("banner");
    clearTimeout(bannerTimer);
    if (b.hidden) return;
    if (instant === true) { b.hidden = true; return; }
    b.classList.add("leaving");
    setTimeout(() => { b.hidden = true; b.classList.remove("leaving"); }, 300);
  }
  $("banner").addEventListener("click", () => hideBanner());

  /* ---------- 6. Done ---------- */

  /* ---------- Restart / notes ---------- */
  function restart() { applyScenario(); }
  $("reset-demo").addEventListener("click", restart);
  $("toggle-notes").addEventListener("click", () => {
    const n = $("notes");
    n.classList.toggle("open");
    if (getComputedStyle(n).display !== "none") n.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  function splash() {
    const s = $("splash");
    s.classList.remove("leaving");
    s.hidden = false;
    setTimeout(() => s.classList.add("leaving"), 1300);
    setTimeout(() => { s.hidden = true; s.classList.remove("leaving"); }, 1560);
  }

  /* ---------- Scenarios ---------- */
  const CICEK = "cyucezeytinci@freedommobile.ca";
  const MAX_TRIES = 3;
  const RET = { route: "lock", bio: true, remembered: CICEK };
  const SIGNED_IN = { route: "lock", bio: true, remembered: CICEK, session: true };
  const FIRST = { route: "lock", bio: false, remembered: null };
  const SCENARIOS = [
    { id: "success", group: "Sign in", title: "Biometric sign-in works", start: RET,
      steps: [["Unlock the phone and open Freedom", ["lock", "home"]], ["Pre-login screen: tap <b>Sign in to My Account</b>", ["welcome"]], ["@Prompt opens: it recognizes you after 2 seconds (or tap <b>Recognized</b>)", ["prompt"]], ["Signing in…", ["match"]], ["Overview opens. Explore the tabs, the bell and the profile icon", ["done"]], ["Profile icon › <b>Logout</b> returns to the pre-login screen", ["account"]]],
      expect: "" },
  ];
  let scn = SCENARIOS[0];

  const bioName = () => (state.platform === "ios" ? "Face ID" : "fingerprint");
  const BioName = () => (state.platform === "ios" ? "Face ID" : "Fingerprint");
  const steps = () => scn.steps.filter((x) => !x[2] || x[2] === state.platform);
  const fill = (t) => t
    .replace("@Prompt", state.platform === "ios" ? "Face ID" : "The fingerprint prompt")
    .replace(/@Bio/g, bioName());

  function renderScenario() {
    $("side-steps").innerHTML = steps().map(([t]) => `<li>${fill(t)}</li>`).join("");
    paintSteps();
  }

  const ROUTES = new Set(ORDER);
  function paintSteps() {
    document.querySelectorAll("#side-steps li").forEach((li, i) => {
      li.classList.toggle("active", i === state.step);
      li.classList.toggle("past", i < state.step);
    });
  }
  function emit(key) {
    const list = steps();
    let i = list.findIndex(([, k], j) => j >= Math.max(state.step, 0) && k.includes(key));
    if (i < 0 && ROUTES.has(key)) {
      for (let j = state.step - 1; j >= 0; j--) if (list[j][1].includes(key)) { i = j; break; }
    }
    if (i < 0 || i === state.step) return;
    state.step = i;
    paintSteps();
  }

  function applyScenario(keepHash) {
    clearTimers();
    closeAllPrompts();
    state.ready = true;
    state.back = {};
    if (keepHash === true && SIGNED.has(parse().route)) {
      Object.assign(state, { session: true, bio: true, remembered: CICEK, email: CICEK, device: "ok", iosAsked: true, step: 4 });
      renderScenario(); applyCopy(); state.route = null; return render();
    }
    Object.assign(state, { session: !!scn.start.session, bio: scn.start.bio, remembered: scn.start.remembered, email: scn.start.remembered || "",
      device: scn.device || "ok", offer: !!scn.offer, fails: 0, promptFails: 0, locked: false, autoPrompt: false,
      iosAsked: !!scn.start.bio, offlineOnce: true, setupOffer: false, osFrom: null, step: -1 });
    renderScenario();
    applyCopy();
    state.route = null;
    if (parse().route === scn.start.route) render(); else go(scn.start.route === "lock" ? "" : scn.start.route);
  }

  function applyCopy() {
    const ios = state.platform === "ios";
    $("enroll-title").textContent = ios ? "Sign in faster with Face ID" : "Sign in faster with your fingerprint";
    $("enroll-on").textContent = `Turn on ${bioName()}`;
    $("set-h").textContent = ios ? "Sign in faster with Face ID or Touch ID." : "Sign in faster with biometric ID.";
    $("set-lede").textContent = ios ? "Use your Face ID or Touch ID to log in faster." : "Use face or fingerprint recognition to log in faster.";
    $("learn-how").textContent = ios ? "Face ID or Touch ID" : "Face or Fingerprint";
  }

  /* ---------- Biometrics can't be used: message over the pre-login screen ---------- */
  function showLocked() {
    dialog({ title: "Too many tries", msg: `${BioName()} is paused after too many tries. Sign in with your password to use ${bioName()} again.`,
      ok: "Sign in with password", cancel: "Close", onOk: toPassword });
  }
  function showNotSet() {
    dialog({ title: `${BioName()} isn't set up`, msg: `${BioName()} isn't set up on this phone anymore. Sign in with your password. You can turn it back on in Manage biometric login.`,
      ok: "Sign in with password", cancel: "Close", onOk: () => { state.bio = false; state.offer = true; state.setupOffer = true; toPassword(); } });
  }
  function bioChanged() {
    dialog({ title: `${BioName()} changed on this phone`, msg: `A ${state.platform === "ios" ? "face" : "fingerprint"} was added or changed on this phone. For your security, sign in with your password. Then tap Turn on ${bioName()} when asked, or go to Profile settings › Manage biometric login.`,
      ok: "Sign in with password", cancel: false, onOk: () => { state.bio = false; state.device = "ok"; toPassword(); } });
  }
  function toPassword() { state.email = state.remembered || CICEK; go("signin"); }
  $("signin-back").addEventListener("click", () => go("welcome"));
  function prepAgain() {
    $("again-email").textContent = state.remembered || CICEK;
    $("again-bio-label").textContent = `Continue with ${bioName()}`;
  }
  $("again-bio").addEventListener("click", () => (state.locked ? showLocked() : startBio("login", true)));
  $("again-password").addEventListener("click", toPassword);
  $("again-other").addEventListener("click", () => { state.email = ""; go("signin"); });
  $("again-cancel").addEventListener("click", () => go("welcome"));
  $("again-back").addEventListener("click", () => $("again-cancel").click());

  /* ---------- Biometric prompt (simulated) ---------- */
  let purpose = null;
  function setSim(on, hint) {
    clearTimeout(state.autoT);
    $("sim-match").disabled = $("sim-nomatch").disabled = !on;
    $("sim").classList.toggle("live", on);
    $("sim-hint").textContent = hint || `Waiting for a ${state.platform === "ios" ? "Face ID" : "fingerprint"} prompt.`;
  }
  function startBio(p, retry) {
    purpose = p;
    closeKeypad(true);
    if (!retry) { state.promptFails = 0; if (p !== "login") { state.fails = 0; state.locked = false; } }
    if (state.platform === "ios") {
      $("fid-hud").className = "fid-hud";
      $("fid").hidden = false;
      void $("fid-hud").offsetWidth;
      $("fid-hud").classList.add("scanning");
    } else {
      $("bp-title").textContent = p === "login" ? "Sign in to Freedom" : "Turn on fingerprint sign-in";
      $("bp-sub").textContent = p === "login" ? state.remembered : "Confirm it's you";
      $("bp-status").textContent = "Touch the fingerprint sensor";
      $("bp-neg").textContent = p === "login" ? "Cancel" : "Not now";
      $("bp").className = "bp-layer";
      $("bp").hidden = false;
    }
    setSim(true, "The phone is asking for a scan. It recognizes you in 2 seconds, or pick a result:");
    state.autoT = setTimeout(bioMatch, 2000);
    emit("prompt");
  }
  function closeAllPrompts() {
    ["fid", "bp", "ios-alert", "fm", "busy", "shop"].forEach((id) => ($(id).hidden = true));
    setSim(false);
  }
  function bioMatch() {
    if ($("sim-match").disabled) return;
    setSim(false, "Recognized.");
    emit("match");
    if (state.platform === "ios") {
      $("fid-hud").classList.add("ok");
      later(() => { $("fid").hidden = true; bioOk(); }, 700);
    } else {
      $("bp").classList.add("ok");
      $("bp-status").textContent = "Fingerprint recognized";
      later(() => { $("bp").hidden = true; bioOk(); }, 600);
    }
  }
  function bioNoMatch() {
    if ($("sim-match").disabled) return;
    state.fails++;
    state.promptFails++;
    if (state.fails >= MAX_TRIES) return lockout();
    emit("nomatch");
    if (state.platform === "ios") {
      setSim(false, "Not recognized.");
      $("fid-hud").classList.add("shake");
      later(() => {
        $("fid").hidden = true;
        alertIOS({ face: true, title: "Face Not Recognized", msg: "Try Again",
          btns: [["Try Face ID Again", () => startBio(purpose, true), "bold"], ["Cancel", cancelBio]] });
      }, 650);
    } else {
      $("bp").classList.remove("shake"); void $("bp").offsetWidth; $("bp").classList.add("shake", "err");
      $("bp-status").textContent = "Not recognized. Try again.";
    }
  }
  function lockout() {
    state.locked = true;
    emit("locked");
    setSim(false, `${BioName()} is paused in Freedom.`);
    if (state.platform === "ios") {
      $("fid-hud").classList.add("shake");
      later(() => { $("fid").hidden = true; afterLock(); }, 650);
    } else {
      $("bp").classList.add("err");
      $("bp-status").textContent = "Too many attempts. Try again later.";
      later(() => { $("bp").hidden = true; afterLock(); }, 1400);
    }
  }
  function afterLock() {
    if (purpose !== "login") {
      state.fails = 0; state.locked = false;
      if (state.route === "settings") prepSettings();
      return dialog({ title: "Too many tries", msg: `${BioName()} didn’t recognize you so it wasn’t turned on. You can try again later in My Account under Manage biometric login.`, ok: "OK", cancel: false });
    }
    if (state.route !== "welcome") go("welcome");
    later(showLocked, 250);
  }
  function usePassword() { closeAllPrompts(); if (purpose === "login") toPassword(); else enrollStopped(); }
  function cancelBio() { closeAllPrompts(); if (purpose === "login") { emit("cancel"); go("again"); } else enrollStopped(); }
  function enrollStopped() {
    if (!state.promptFails) return bioCancelled();
    if (state.route === "settings") prepSettings();
    const ios = state.platform === "ios";
    dialog({ title: ios ? "Face ID didn't recognize you" : "Fingerprint not recognized",
      msg: `Make sure your ${ios ? "face is in view" : "finger covers the sensor"} and try again. You can also turn it on later in Manage biometric login.`,
      ok: "Try again", cancel: "Not now", onOk: () => startBio(purpose, true) });
  }
  function bioCancelled() { toast(`${BioName()} not turned on`); if (state.route === "settings") prepSettings(); }

  function bioOnMsg() {
    const ios = state.platform === "ios";
    dialog({ icon: "ok", title: `${BioName()} login is enabled.`,
      msg: `Next time, sign in to the Freedom Mobile app with just ${ios ? "a look" : "a touch"}. No password or security code needed. You can disable ${bioName()} anytime in your Profile settings.`,
      ok: "Got it", cancel: false });
    emit("bio-on");
  }
  function bioOk() {
    if (purpose !== "login") {
      state.bio = true; state.remembered = state.email; state.fails = 0; state.locked = false; state.device = "ok";
      if (state.route === "settings") { prepSettings(); later(bioOnMsg, 300); }
      else { go("done"); setTimeout(() => { if (state.route === "done") bioOnMsg(); }, 600); }
      return;
    }
    busy("Signing in…");
    later(() => {
      $("busy").hidden = true;
      if (state.device === "expired") {
        return dialog({ title: "Please sign in again", msg: `For your security, your biometric login has expired. Sign in with your password and a security code to verify your identity. You can then turn ${bioName()} back on.`,
          ok: "Sign in with password", cancel: false, onOk: () => { state.bio = false; state.device = "ok"; toPassword(); } });
      }
      if (state.device === "server" && state.offlineOnce) {
        return dialog({ title: "Something went wrong", msg: "We couldn't sign you in right now. Please try again in a few minutes.", ok: "Try again", cancel: false, dismissible: true,
          onOk: () => { state.offlineOnce = false; purpose = "login"; bioOk(); } });
      }
      if (state.device === "offline" && state.offlineOnce) {
        return dialog({ title: "No internet connection", msg: "Check your Wi-Fi or mobile data and try again.", ok: "Try again", cancel: false, dismissible: true,
          onOk: () => { state.offlineOnce = false; purpose = "login"; bioOk(); } });
      }
      state.fails = 0;
      state.email = state.remembered;
      go("done");
    }, 900);
  }
  $("sim-match").addEventListener("click", bioMatch);
  $("sim-nomatch").addEventListener("click", bioNoMatch);
  $("fid-hud").addEventListener("click", bioMatch);
  $("bp-fp").addEventListener("click", bioMatch);
  $("bp-neg").addEventListener("click", () => (purpose === "login" ? cancelBio() : usePassword()));
  $("bp").addEventListener("click", (e) => { if (e.target === $("bp")) cancelBio(); });
  $("fid").addEventListener("click", (e) => { if (e.target === $("fid")) cancelBio(); });
  document.addEventListener("keydown", (e) => {
    if ($("sim-match").disabled || e.target.matches("input")) return;
    if (e.key === "y") bioMatch();
    if (e.key === "n") bioNoMatch();
  });

  /* ---------- Dialogs ---------- */
  function alertIOS({ face, title, msg, btns }) {
    $("ia-face").hidden = !face;
    $("ia-title").textContent = title;
    $("ia-msg").textContent = msg;
    $("ia-msg").hidden = !msg;
    $("ia-btns").innerHTML = "";
    btns.forEach(([label, fn, cls]) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = label; if (cls) b.className = cls;
      b.addEventListener("click", () => { $("ios-alert").hidden = true; fn(); });
      $("ia-btns").appendChild(b);
    });
    $("ios-alert").hidden = false;
  }
  let fmOk = null;
  let fmDismissible = false;
  function dialog({ title, msg, ok, cancel = true, onOk, icon = "warn", dismissible = false }) {
    $("fm-ico").hidden = icon !== "ok";
    $("fm-warn").hidden = icon !== "warn";
    document.querySelector(".fm-dialog").classList.toggle("plain", !icon);
    $("fm-title").textContent = title;
    $("fm-msg").textContent = msg;
    $("fm-ok").textContent = ok;
    $("fm-cancel").hidden = !cancel;
    $("fm-cancel").textContent = typeof cancel === "string" ? cancel : "Cancel";
    fmOk = onOk;
    fmDismissible = dismissible;
    $("fm").hidden = false;
    emit("dialog");
  }
  $("fm-ok").addEventListener("click", () => { $("fm").hidden = true; fmOk && fmOk(); });
  $("fm-cancel").addEventListener("click", () => { $("fm").hidden = true; });
  $("fm").addEventListener("click", (e) => { if (e.target === $("fm") && fmDismissible) $("fm").hidden = true; });
  function busy(t) { $("busy-text").textContent = t; $("busy").hidden = false; }

  /* ---------- After code / enrollment offer ---------- */
  function afterCode() {
    const prev = state.remembered;
    if (prev && state.email.toLowerCase() !== prev.toLowerCase()) {
      state.bio = false; state.offer = true;
      emit("switched");
      state.notice = `${BioName()} sign-in was turned off for ${prev}`;
    }
    state.remembered = state.email;
    state.locked = false;
    state.fails = 0;
    return state.offer && !state.bio && (state.device !== "none" || state.setupOffer) ? "enroll" : "done";
  }
  $("enroll-on").addEventListener("click", () => {
    state.offer = false;
    if (state.device === "none" || state.device === "denied") return askPhoneSetup();
    enrollBio();
  });
  function enrollBio() {
    if (state.platform === "ios" && !state.iosAsked) {
      state.iosAsked = true;
      emit("permission");
      return alertIOS({ face: true, title: "Do you want to allow “Freedom” to use Face ID?", msg: "Use Face ID to sign in to your Freedom account quickly and securely.",
        btns: [["Don't Allow", denied], ["OK", () => startBio("enroll"), "bold"]] });
    }
    startBio("enroll");
  }
  function denied() {
    state.device = "denied";
    emit("denied");
    dialog({ title: "Face ID is off for Freedom", msg: "To use it, go to your iPhone Settings › Freedom and turn on Face ID. You can then turn it on in Manage biometric login.",
      ok: "Continue", cancel: false, onOk: () => (state.route === "settings" ? prepSettings() : go("done")) });
  }
  $("enroll-back").addEventListener("click", () => $("enroll-skip").click());
  $("enroll-skip").addEventListener("click", () => {
    state.offer = false;
    emit("skipped");
    dialog({ title: `${BioName()} is off for Freedom`, msg: "You can turn it on anytime in Profile settings › Manage biometric login.",
      ok: "Continue", cancel: false, onOk: () => go("done") });
  });

  /* ---------- App shell: top menu, greeting, tab bar, Shop drawer, My Account ---------- */
  const ICO = {
    home: '<path d="M4 10.2 12 4l8 6.2V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M9 16h6"/>',
    services: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11.5 17.5h1"/>',
    usage: '<path d="M11 4.1A8 8 0 1 0 19.9 13H11z"/><path d="M14 2.6a8 8 0 0 1 7.4 7.4H14z"/>',
    billing: '<path d="M4 8V6.5A2.5 2.5 0 0 1 6.5 4H17v4"/><rect x="4" y="8" width="16" height="12" rx="2"/><path d="M16 14h1.5"/>'
  };
  const tabIco = (k) => `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICO[k]}</svg>`;
  const SHOP_BAG = '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><path d="M11 11V9a5 5 0 0 1 10 0v2" fill="none" stroke="#f26f21" stroke-width="2.2" stroke-linecap="round"/><path d="M6.5 11h19l-1.3 14.2a2 2 0 0 1-2 1.8H9.8a2 2 0 0 1-2-1.8z" fill="#f26f21"/><path d="M12 15.5a4 4 0 0 0 8 0" fill="none" stroke="#06223f" stroke-width="2" stroke-linecap="round"/></svg>';
  const SHOP_X = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="#f26f21" stroke-width="2.2" stroke-linecap="round"/></svg>';
  function tabbar(active, open) {
    const tab = (k, label) => `<button type="button" class="tb-tab${k === active ? " on" : ""}" data-tab="${k}"${k === active ? ' aria-current="page"' : ""}>${tabIco(k)}<span>${label}</span></button>`;
    return tab("home", "Home") + tab("services", "Services")
      + `<span class="tb-mid"><button type="button" class="tb-shop" data-tab="shop" aria-label="${open ? "Close shop" : "Shop"}" aria-expanded="${open}">${open ? SHOP_X : SHOP_BAG}</button></span>`
      + tab("usage", "Usage") + tab("billing", "Billing");
  }
  function paintTabs(active) {
    document.querySelectorAll(".app-page [data-tabbar]").forEach((n) => (n.innerHTML = tabbar(active, false)));
    $("shop-tabs").innerHTML = tabbar(active, true);
  }
  paintTabs("home");
  function openShop() { $("shop").hidden = false; $("shop").classList.remove("leaving"); emit("shop"); }
  function closeShop(now) {
    const el = $("shop");
    if (el.hidden) return;
    if (now) { el.hidden = true; return; }
    el.classList.add("leaving");
    later(() => { el.hidden = true; el.classList.remove("leaving"); }, 220);
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".tabbar [data-tab]");
    if (!b) return;
    const k = b.dataset.tab;
    if (k === "shop") return $("shop").hidden ? openShop() : closeShop();
    const r = TABS[k];
    if (state.route === r) { closeShop(); $(`scr-${r}`).scrollTo({ top: 0, behavior: "smooth" }); } else go(r);
  });
  $("shop").addEventListener("click", (e) => { if (e.target === $("shop") || e.target.classList.contains("shop-scrim")) closeShop(); });

  const BELL = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>';
  const USER = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="7" r="3.6"/><path d="M3.5 20.5c0-4 2.9-7 6.5-7 1 0 1.9.2 2.7.6"/><circle cx="17.5" cy="17.5" r="1.6"/><path d="M17.5 13.6v1.2M17.5 20.2v1.2M13.6 17.5h1.2M20.2 17.5h1.2M14.7 14.7l.9.9M19.4 19.4l.9.9M14.7 20.3l.9-.9M19.4 15.6l.9-.9"/></svg>';
  document.querySelectorAll("[data-head]").forEach((n) => {
    n.className = "ov-sticky";
    n.innerHTML = `<header class="ov-top"><img src="assets/freedom-logo.svg" alt="Freedom" /><div class="ov-icons">
      <button type="button" class="ov-ico" data-go="inbox" aria-label="Notifications">${BELL}<span class="ov-badge" data-badge></span></button>
      <button type="button" class="ov-ico" data-go="account" aria-label="Profile settings">${USER}</button></div></header>`;
  });
  function setBadge(count) {
    document.querySelectorAll("[data-badge]").forEach((b) => { b.textContent = count > 9 ? "9+" : count; b.hidden = !count; });
    document.querySelectorAll('[aria-label^="Notifications"]').forEach((b) => b.setAttribute("aria-label", count ? `Notifications, ${count} unread` : "Notifications"));
  }
  setBadge(4);

  const LINES = ["(604) 210-1365", "(604) 210-1633"];
  state.line = 1;
  function paintGreeting() {
    document.querySelectorAll("[data-hi]").forEach((n) => {
      n.className = "ap-global";
      n.innerHTML = `<h1 class="ap-hi">Hi, Cicek.</h1><div class="ap-line">
        <button type="button" class="ap-line-btn" aria-haspopup="listbox" aria-expanded="false">${LINES[state.line]}<i class="i i-down"></i></button>
        <ul class="ap-line-menu" role="listbox" hidden>${LINES.map((l, i) => `<li><button type="button" role="option" data-line="${i}" aria-selected="${i === state.line}">${i === state.line ? '<i class="i i-check"></i>' : ""}${l}</button></li>`).join("")}</ul></div>`;
    });
  }
  paintGreeting();
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".ap-line-btn");
    const opt = e.target.closest("[data-line]");
    document.querySelectorAll(".ap-line-menu").forEach((m) => { if (!btn || !m.parentNode.contains(btn)) { m.hidden = true; m.previousElementSibling.setAttribute("aria-expanded", "false"); } });
    if (btn) { const m = btn.nextElementSibling; m.hidden = !m.hidden; btn.setAttribute("aria-expanded", String(!m.hidden)); }
    if (opt) { const i = Number(opt.dataset.line); if (i !== state.line) { state.line = i; paintGreeting(); toast(`Showing line ${LINES[i]}`); } }
  });

  /* ---------- Shared blocks: Terms and Conditions, My Device, current add-on ---------- */
  const TNC = `<p>All Freedom Mobile services are subject to our <a href="#" data-not-in-prototype>Terms of Service</a>, <a href="#" data-not-in-prototype>MyTab Additional Terms of Service</a>, <a href="#" data-not-in-prototype>TradeUp Additional Terms of Service</a>, <a href="#" data-not-in-prototype>Fair Usage Policy</a> and <a href="#" data-not-in-prototype>Privacy Policy</a>.</p>
    <p>*Starting July 24 2023, all Freedom Mobile subscribers (excluding prepaid and select applicable plans) that have recurring Freedom Network and/or Nationwide data allotments will have their Freedom Network and/or Nationwide data converted into Freedom Nationwide data. Freedom Nationwide data is defined as data that can be used on both Freedom and Canadian partner networks. Only recurring Freedom data and/or Nationwide data will be converted to Freedom Nationwide data. This excludes Data Passes, Big Binge Bonus Data and Pay Per Use data amounts.</p>
    <p>**Starting Jul 24, 2023, subscribers who are on a $39 per month and above rate plan (after Digital Discount where applicable) will have 5G speeds available to them. To access 5G speeds, the subscriber needs to be on a 5G eligible rate plan, needs to have a 5G enabled device with a 5G enabled SIM card and needs to be in a 5G coverage area.</p>
    <h4>1. MyTab monthly payment required.</h4>
    <p>Savings based on Regular Selling Price. MyTab monthly payment required for 24 months. Conditions apply. Offer subject to change or cancellation without notice. Taxes, government fees and pay-per-use charges are extra. Early cancellation fees apply. For TradeUp, additional savings are contingent on return of device in eligible condition within month 24.</p>
    <h4>2. Applicable taxes extra.</h4>
    <h4>3. Digital Discount</h4>
    <p>Digital Discount promotion is subject to change or cancellation without notice. To be eligible to receive the $5/month Digital Discount, you must (i) be subscribed to a Prepaid or Postpaid line on an eligible plan (in-market plans, except for Prepaid By The Year, Tablet and Watch plans), (ii) sign up for Auto Pay (pre-authorized payments), (iii) have an active and valid Auto Pay method on file, and (iv) redeem the “Digital Discount” promo code at a Freedom Mobile retail location or through your My Account. The promo code can only be applied once to each eligible line. A $5 monthly discount will start to be applied on your next top-up date following promo code redemption (for Prepaid customers), or on your next bill following promo code redemption (for Postpaid customers). Postpaid customers: you must complete the above eligibility requirements on the same day you activate your eligible plan to ensure the discount is received on your first/next bill. If you are not eligible for the promotion during any month, that monthly discount will be entirely forfeited and cannot be made up. If you qualify for the discount in the months following the ineligible month, you will receive the discount in those subsequent months. Movement between eligible plans will not result in the loss of the monthly discount. Your service will no longer be eligible for the discount if you: (a) Change your rate plan to a non-eligible plan, or (b) Port your number away from Freedom Mobile. Applicable taxes extra.</p>
    <h4>4. Unlimited Plans Data Policy</h4>
    <p>Freedom Mobile’s unlimited data plans include (depending on your selected plan) from 3GB to 100GB of full-speed data that can be used at 5G speeds on the Freedom network (where available) and at 4G speeds (up to 100 Mbps) on partner networks in Nationwide, the U.S., and Mexico (as applicable, see freedommobile.ca/plans for plan details). See freedommobile.ca/coverage for more information on Freedom’s coverage area. Once your full-speed allotment is depleted, you will continue to have access to data services, with no data overage fees, but at a slower speed – of up to 256 kilobits per second (for downloads) and 128 kilobits per second (for uploads) on the Freedom Network, and up to 128 kilobits per second (for downloads) and 64 kilobits per second (for uploads) on partner networks.</p>`;
  document.querySelectorAll("[data-tnc]").forEach((n) => {
    n.className = "ap-tnc";
    n.innerHTML = `<button type="button" class="ap-tnc-btn" aria-expanded="false">Terms and Conditions<i class="i i-down"></i></button><div class="ap-tnc-body" hidden>${TNC}</div>`;
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".ap-tnc-btn");
    if (!b) return;
    const body = b.nextElementSibling;
    body.hidden = !body.hidden;
    b.setAttribute("aria-expanded", String(!body.hidden));
    if (!body.hidden) later(() => b.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  });

  const DEVICE = `<div class="ap-card">
      <p class="ap-eyebrow">MyTab + TradeUp</p>
      <p class="ap-title">iPhone 15 128GB Black</p>
      <p class="ap-fine">You pay</p>
      <p class="ap-price ap-big">$0<span>/mo.</span></p>
      <p class="ap-fine">MyTab+TradeUp End Date: Sep. 28, 2028</p>
      <hr />
      <p class="ap-caps ap-q-help">Freedom pays <i class="i i-help"></i></p><p class="ap-chk"><i class="i i-check"></i>$8.21/mo.</p>
      <p class="ap-caps ap-q-help">Remaining MyTab balance <i class="i i-help"></i></p><p class="ap-chk"><i class="i i-check"></i>$197.00</p>
      <p class="ap-caps">TradeUp amount (that you saved upfront)</p><p class="ap-chk"><i class="i i-check"></i>$303.00</p>
      <button class="ap-bluelink" type="button" data-not-in-prototype>Learn about TradeUp<i class="i i-chev"></i></button>
      <p class="ap-strong">You may be eligible to upgrade to a new phone or keep your device with MyTab+.</p>
      <button class="btn btn-primary" type="button" data-not-in-prototype>Upgrade my device</button>
    </div>`;
  const ADDON = `<div class="ap-card">
      <p class="ap-addon"><i class="i i-check"></i><b>Phone Protection Plan featuring AppleCare Services</b></p>
      <p class="ap-p ap-indent">Protect yourself against accidental damage and warranty malfunctions, including screen breaks and liquid damage, with fast and convenient repair options (affordable processing fees apply) supported by AppleCare Services (excludes iPhone Duo).</p>
      <p class="ap-center ap-m0"><b>$14.00</b>/mo</p>
    </div>`;
  document.querySelectorAll("[data-device]").forEach((n) => (n.outerHTML = DEVICE));
  document.querySelectorAll("[data-addon]").forEach((n) => (n.outerHTML = ADDON));
  $("ov-banner-close").addEventListener("click", () => { $("ov-banner").hidden = true; });

  /* ---------- Change my plan ---------- */
  const COMMON = ["Unlimited calls to Canada, the U.S. and Mexico", "Unlimited global text, picture, and video messaging", "Voicemail+ and Call Control"];
  const PLANS = [
    { tag: "Your current plan", cls: "cur", price: 75, name: "Total Freedom 250GB + Roam Beyond 20GB", current: true, data: ["250GB Canada + U.S. + Mexico data", "20GB Roam Beyond data"] },
    { tag: "Limited Time Offer", promo: "$55/mo. with Digital Discount<sup>2 3</sup> &amp; $5/mo. ongoing credit.<sup>21</sup>", price: 65, name: "Total Freedom 250GB + Roam Beyond 10GB Select", data: ["250GB Canada + U.S. + Mexico data", "10GB Roam Beyond data (select destinations)"] },
    { tag: "250GB Can-U.S-Mex Data (Inc. 150GB of Bonus Data)", promo: "$50/mo. with Digital Discount<sup>2 3</sup> &amp; $5/mo. BYOP credit.<sup>21</sup>", price: 60, name: "Total Freedom Value Plan", data: ["250GB Canada + U.S. + Mexico data, including 150GB of bonus data"] },
    { tag: "200GB Can-U.S-Mex Data (Inc. 25GB Bonus)", promo: "$45/mo. with Digital Discount<sup>2 3</sup>", price: 50, name: "Total Freedom 175GB + Roam Beyond 5GB", data: ["200GB Canada + U.S. + Mexico data, including 25GB of bonus data", "5GB Roam Beyond data"] },
  ];
  $("plan-list").innerHTML = PLANS.map((p, i) => `<div class="ap-plan">
      <span class="ap-tag${p.cls ? " " + p.cls : ""}">${p.tag}</span>
      <div class="ap-plan-card">
        ${p.promo ? `<p class="ap-promo-line">${p.promo}</p>` : ""}
        <button type="button" class="ap-plan-head" aria-expanded="false" data-plan="${i}"><span class="ap-plan-price">$${p.price} <small>/MO.</small></span><span class="ap-plan-name">${p.name}</span><i class="i i-down"></i></button>
        <div class="ap-plan-body" hidden>
          <ul class="ap-checks">${[...p.data, ...COMMON].map((d) => `<li>${d}</li>`).join("")}</ul>
          ${p.current ? '<p class="ap-small ap-m0">This is your current plan.</p>' : `<button class="btn btn-primary btn-block" type="button" data-select-plan="${i}">Select this plan</button>`}
        </div>
      </div>
    </div>`).join("");
  $("plan-list").addEventListener("click", (e) => {
    const h = e.target.closest("[data-plan]");
    if (h) { const b = h.nextElementSibling; b.hidden = !b.hidden; h.setAttribute("aria-expanded", String(!b.hidden)); return; }
    const s = e.target.closest("[data-select-plan]");
    if (!s) return;
    const p = PLANS[Number(s.dataset.selectPlan)];
    dialog({ icon: false, title: "Change your plan?", msg: `Your plan changes to ${p.name} at $${p.price}/mo. starting on your next billing cycle, Jan. 10, 2027.`, ok: "Confirm plan change",
      onOk: () => { busy("Updating your plan…"); later(() => { $("busy").hidden = true; dialog({ icon: "ok", title: "Your plan change is scheduled", msg: `${p.name} starts on Jan. 10, 2027. We'll send you a confirmation by email.`, ok: "Back to Plan & Device", cancel: false, onOk: () => go("services") }); }, 900); } });
  });

  /* ---------- Manage network features ---------- */
  const FEATURES = [
    { name: "Nationwide Network", on: true, desc: "By enabling <b>Freedom Nationwide</b> your services will be available while you travel outside the Freedom Mobile network in Canada. Depending on your plan and add-ons, you may be charged pay-per-use while on our Partner Networks in Nationwide. If you choose to deactivate Freedom Nationwide, don't worry, your service will always work while you're on the Freedom Mobile network." },
    { name: "US Roaming", on: true, desc: "By enabling US Roaming your services will be available while you travel to the US. Depending on your rate plan and add-ons, you may be charged pay-per-use rates while roaming in the US. The US Roaming feature must be enabled for add-ons like Unlimited US Roaming to work." },
    { name: "International Roaming", on: true, desc: "By enabling international roaming your services will be active while you travel abroad. In order for this feature to work, you must also have a Freedom Mobile roaming SIM card. You will be charged pay-per-use while roaming internationally, and this feature must be enabled in order for add-ons like World Traveller to work.", extra: '<a href="#" class="ap-ulink" data-not-in-prototype>Manage your data roaming cap</a>' },
    { name: "International Calling", on: true, desc: "International calling lets you make international calls directly from your Freedom Mobile phone. You will be charged our standard international calling rates, unless you have the World Saver Talk and Text add-on." },
  ];
  const openFeatures = new Set();
  function paintFeatures() {
    $("feature-list").innerHTML = FEATURES.map((f, i) => {
      const open = openFeatures.has(i);
      return `<div class="ap-feat">
        <button type="button" class="ap-feat-head" data-feat="${i}" aria-expanded="${open}"><span><b>${f.name}</b><span class="ap-status${f.on ? "" : " off"}"><i class="i ${f.on ? "i-check" : "i-x"}"></i>${f.on ? "Enabled" : "Disabled"}</span></span><i class="i i-down"></i></button>
        <div class="ap-feat-body"${open ? "" : " hidden"}><p>${f.desc}</p>${f.extra || ""}<button class="btn btn-primary" type="button" data-feat-toggle="${i}">${f.on ? "Disable" : "Enable"} ${f.name}</button></div>
      </div>`;
    }).join("");
  }
  paintFeatures();
  $("feature-list").addEventListener("click", (e) => {
    const h = e.target.closest("[data-feat]");
    if (h) { const i = Number(h.dataset.feat); openFeatures.has(i) ? openFeatures.delete(i) : openFeatures.add(i); return paintFeatures(); }
    const t = e.target.closest("[data-feat-toggle]");
    if (!t) return;
    const f = FEATURES[Number(t.dataset.featToggle)];
    const apply = () => { busy(f.on ? "Disabling…" : "Enabling…"); later(() => { $("busy").hidden = true; f.on = !f.on; paintFeatures(); toast(`${f.name} ${f.on ? "enabled" : "disabled"}`); }, 700); };
    if (!f.on) return apply();
    dialog({ icon: false, title: `Disable ${f.name}?`, msg: `You won't be able to use your services where ${f.name} is needed until you enable it again.`, ok: "Disable", onOk: apply });
  });

  /* ---------- Pay my bill ---------- */
  const payForm = $("pay-form");
  payForm.addEventListener("change", () => {
    $("pay-partial").hidden = payForm.elements["pay-amt"].value !== "partial";
    $("pay-error").hidden = true;
  });
  payForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const partial = payForm.elements["pay-amt"].value === "partial";
    const amt = Number($("pay-amount").value.replace(/[$,\s]/g, ""));
    if (partial && !(amt >= 5 && amt <= 2500)) { $("pay-error").hidden = false; $("pay-amount").focus(); return; }
    if (!partial) return dialog({ icon: false, title: "Nothing to pay", msg: "Your balance is $0.00, so there's nothing to pay right now.", ok: "OK", cancel: false });
    busy("Processing your payment…");
    later(() => {
      $("busy").hidden = true;
      const card = payForm.elements["pay-card"].value === "visa" ? "Visa - xxxx 1000" : "your other credit card";
      dialog({ icon: "ok", title: "Payment received", msg: `Your payment of $${amt.toFixed(2)} with ${card} was received. Confirmation number: FM-482913.`, ok: "Back to overview", cancel: false,
        onOk: () => { $("pay-amount").value = ""; go("done"); } });
    }, 1100);
  });

  /* ---------- Manage SIM/eSIM ---------- */
  const simForm = $("sim-form");
  const simErr = (id, on) => ($(id).hidden = !on);
  simForm.addEventListener("change", () => {
    $("sim-physical").hidden = simForm.elements["sim-type"].value !== "physical";
    if ($("sim-delivery").value) simErr("sim-delivery-error", false);
    if ($("sim-accept").checked) simErr("sim-accept-error", false);
  });
  $("sim-send").addEventListener("click", () => {
    if (!$("sim-delivery").value) return simErr("sim-delivery-error", true);
    simErr("sim-delivery-error", false);
    $("sim-code-field").hidden = false;
    $("sim-send").textContent = "Resend Code";
    toast($("sim-delivery").value === "sms" ? "Code sent by text message" : "Code sent by email");
    $("sim-code").focus();
  });
  simForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const physical = simForm.elements["sim-type"].value === "physical";
    const badNum = physical && !/^\d{19,20}$/.test($("sim-number").value.replace(/\s/g, ""));
    const noCode = !$("sim-delivery").value;
    const badCode = !noCode && !/^\d{6}$/.test($("sim-code").value);
    const noAccept = !$("sim-accept").checked;
    simErr("sim-number-error", badNum);
    simErr("sim-delivery-error", noCode);
    simErr("sim-code-error", badCode || (!noCode && $("sim-code-field").hidden));
    simErr("sim-accept-error", noAccept);
    if (badNum || noCode || badCode || noAccept || $("sim-code-field").hidden) return;
    busy("Changing your SIM…");
    later(() => {
      $("busy").hidden = true;
      dialog({ icon: "ok", title: physical ? "Your SIM is being changed" : "Your eSIM is on its way",
        msg: physical ? "Insert your new SIM card and restart your phone. Your service moves to the new SIM in a few minutes." : "We sent the eSIM QR code to your email. Scan it with this phone to finish the set-up.",
        ok: "Done", cancel: false, onOk: () => { simForm.reset(); $("sim-code-field").hidden = true; $("sim-send").textContent = "Send Code"; $("sim-physical").hidden = false; goUp(); } });
    }, 1100);
  });


  /* ---------- Manage notification settings ---------- */
  state.pushAllowed = false;
  state.pushMkt = false;
  function prepPush() {
    $("push-setup").hidden = state.pushAllowed;
    $("push-on").hidden = !state.pushAllowed;
    const sw = $("push-mkt");
    sw.setAttribute("aria-checked", String(state.pushMkt));
    sw.querySelector(".tog-txt").textContent = state.pushMkt ? "ON" : "OFF";
  }
  $("push-device").addEventListener("click", () => { state.osFrom = "notif-push"; state.osMode = "push"; go("os"); });
  $("push-mkt").addEventListener("click", () => {
    state.pushMkt = !state.pushMkt;
    prepPush();
    toast(`Marketing messages ${state.pushMkt ? "on" : "off"}`);
  });
  $("notif-email-list").addEventListener("change", (e) => {
    toast(`${e.target.dataset.pref} ${e.target.checked ? "on" : "off"}`);
  });
  /* ---------- My profile ---------- */
  $("acct-show").addEventListener("click", () => {
    const n = $("acct-num");
    n.hidden = !n.hidden;
    $("acct-show").firstChild.textContent = n.hidden ? "Show" : "Hide";
  });

  /* ---------- Notifications inbox + Message Centre (embedded pages) ---------- */
  function openInbox() {
    const f = $("inbox-frame");
    if (!f.getAttribute("src")) f.src = "inbox/?v=20261222d#/inbox";
    else f.contentWindow.postMessage({ type: "fm-open" }, "*");
  }
  const MC_URL = "../../my-account-web/crtc-message-centre/";
  const HIDE_WEB = ".site-header,.account-strip,.account-tabs,.site-footer{display:none!important}body{background:#f4f4f4}html{scrollbar-width:none}::-webkit-scrollbar{display:none}";
  $("messages-frame").addEventListener("load", () => {
    try {
      const d = $("messages-frame").contentDocument;
      const st = d.createElement("style");
      st.textContent = HIDE_WEB;
      d.head.appendChild(st);
    } catch (err) { /* cross-origin preview: show the page as is */ }
  });
  function openMessages(sub) {
    state.msgSub = sub;
    $("messages-title").textContent = sub === "preferences" ? "Notification Preferences" : "Message Centre";
    const f = $("messages-frame");
    const url = `${MC_URL}#/${sub || ""}`;
    if (!f.getAttribute("src")) f.src = url;
    else f.contentWindow.location.hash = `#/${sub || ""}`;
  }
  window.addEventListener("message", (e) => {
    if (e.origin !== location.origin || !e.data || typeof e.data !== "object") return;
    const { type, route, text, count } = e.data;
    if (type === "fm-back") goUp();
    if (type === "fm-go" && ORDER.includes(String(route).split("/")[0])) go(route);
    if (type === "fm-toast") toast(String(text));
    if (type === "fm-unread") setBadge(Number(count) || 0);
  });

  $("acc-bio").addEventListener("click", () => go("settings"));
  $("set-learn").addEventListener("click", () => go("learn"));
  $("acc-logout").addEventListener("click", () => {
    busy("Signing out…");
    later(() => { $("busy").hidden = true; state.autoPrompt = false; state.session = false; state.back = {}; go("welcome"); }, 700);
  });
  function prepSettings() {
    const sw = $("set-bio");
    const blocked = state.device === "none" || state.device === "denied";
    const on = state.bio && !blocked;
    sw.setAttribute("aria-checked", String(on));
    sw.querySelector(".tog-txt").textContent = on ? "ON" : "OFF";
    const sub = $("set-bio-sub");
    sub.textContent = state.device === "none" ? `Set up ${bioName()} in your phone settings first.`
      : state.device === "denied" ? "Allow Face ID for Freedom in your iPhone Settings." : "";
    sub.hidden = !blocked;
  }
  $("set-bio").addEventListener("click", () => {
    if (state.device === "none" || state.device === "denied") return askPhoneSetup();
    if (state.bio) {
      dialog({ icon: false, title: `Turn off ${bioName()}?`, msg: "You’ll sign in with your password and a security code on this phone.", ok: "Turn off",
        onOk: () => { state.bio = false; state.offer = true; prepSettings(); toast(`${BioName()} sign-in is off`); emit("bio-off"); } });
    } else enrollBio();
  });
  function askPhoneSetup() {
    state.osFrom = state.route;
    const ios = state.platform === "ios";
    dialog(state.device === "denied"
      ? { title: "Allow Face ID for Freedom", msg: "Face ID is turned off for the Freedom app. Go to your iPhone Settings › Freedom and turn on Face ID. Then come back to turn on biometric login.", ok: "Go to Settings", onOk: () => go("os") }
      : { title: ios ? "Set up Face ID on your iPhone" : "Set up your fingerprint", msg: ios
          ? "To use biometric login, first set up Face ID in your iPhone Settings › Face ID & Passcode. Then come back to turn on biometric login."
          : "To use biometric login, first add a fingerprint in your phone Settings › Security › Fingerprint Unlock. Then come back to turn on biometric login.", ok: "Go to Settings", onOk: () => go("os") });
    emit("os-modal");
  }

  /* ---------- Simulated phone Settings ---------- */
  const IOS_SW = (on) => `<span class="ios-sw${on ? " on" : ""}"><span></span></span>`;
  function renderOS() {
    const ios = state.platform === "ios";
    const ok = state.device === "ok";
    const el = $("scr-os");
    el.className = `screen os-set ${ios ? "ios" : "and"}`;
    if (state.osMode === "push") {
      el.innerHTML = ios
        ? `<div class="os-nav"><button type="button" class="os-ret" data-os="back">◀ Freedom</button><h1>Notifications</h1></div>
        <div class="os-group"><button type="button" class="os-row" data-os="push"><span>Allow Notifications</span>${IOS_SW(state.pushAllowed)}</button></div>
        <p class="os-foot">Notifications may include alerts, sounds and icon badges. These can be configured in Settings.</p>`
        : `<div class="os-nav"><button type="button" class="os-arrow" data-os="back" aria-label="Back to Freedom">←</button><h1>Notifications</h1></div>
        <div class="os-group"><button type="button" class="os-row" data-os="push"><span>All Freedom notifications</span>${IOS_SW(state.pushAllowed)}</button></div>
        <p class="os-foot">Allow Freedom to send you notifications on this phone.</p>`;
      return;
    }
    if (ios && state.osMode === "denied") {
      el.innerHTML = `<div class="os-nav"><button type="button" class="os-ret" data-os="back">◀ Freedom</button><h1>Freedom</h1></div>
        <p class="os-cap">ALLOW FREEDOM TO ACCESS</p>
        <div class="os-group"><button type="button" class="os-row" data-os="toggle"><span>Face ID</span>${IOS_SW(ok)}</button>
          <div class="os-row"><span>Notifications</span><span class="os-val">Banners ›</span></div>
          <div class="os-row"><span>Cellular Data</span>${IOS_SW(true)}</div></div>`;
    } else if (ios) {
      el.innerHTML = `<div class="os-nav"><button type="button" class="os-ret" data-os="back">◀ Freedom</button><h1>Face ID &amp; Passcode</h1></div>
        <p class="os-cap">USE FACE ID FOR:</p>
        <div class="os-group${ok ? "" : " dim"}"><div class="os-row"><span>iPhone Unlock</span>${IOS_SW(ok)}</div><div class="os-row"><span>Other Apps</span><span class="os-val">${ok ? "1 App " : ""}›</span></div></div>
        <div class="os-group">${ok ? '<div class="os-row"><span>Face ID is set up</span><span class="os-check">✓</span></div>' : '<button type="button" class="os-row blue" data-os="setup">Set Up Face ID</button>'}</div>
        <p class="os-foot">Face ID lets you securely unlock iPhone, authorize purchases and sign in to apps.</p>`;
    } else {
      el.innerHTML = `<div class="os-nav"><button type="button" class="os-arrow" data-os="back" aria-label="Back to Freedom">←</button><h1>Fingerprint Unlock</h1></div>
        <div class="os-group">${ok ? '<div class="os-row"><span class="os-fp">◉</span><span>Fingerprint 1</span></div>' : ""}
          <button type="button" class="os-row" data-os="setup"><span class="os-plus">+</span><span>Add fingerprint</span></button></div>
        <p class="os-foot">Use your fingerprint to unlock your phone and verify it's you, like when you sign in to apps.</p>`;
    }
  }
  $("scr-os").addEventListener("click", (e) => {
    const b = e.target.closest("[data-os]");
    if (!b) return;
    if (b.dataset.os === "push") { state.pushAllowed = !state.pushAllowed; return renderOS(); }
    if (b.dataset.os === "back" && state.osMode === "push") {
      if (state.pushAllowed) setTimeout(() => toast("Notifications are on for Freedom"), 400);
      state.goingBack = true;
      return go(state.osFrom || "notif-push");
    }
    const ios = state.platform === "ios";
    if (b.dataset.os === "back") {
      const to = state.osFrom || "settings";
      if (state.device === "ok") later(() => toast(to === "enroll" ? `You can now turn on ${bioName()}` : "You can now turn on biometric login"), 400);
      return go(to);
    }
    if (b.dataset.os === "toggle") { state.device = state.device === "ok" ? "denied" : "ok"; state.iosAsked = true; return renderOS(); }
    busy(ios ? "Setting up Face ID…" : "Adding fingerprint…");
    later(() => { $("busy").hidden = true; state.device = "ok"; renderOS(); toast(ios ? "Face ID is set up" : "Fingerprint added"); }, 1200);
  });

  setPlatform(state.platform);
  applyScenario(true);
})();
