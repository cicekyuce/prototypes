// Notifications inbox for the Freedom Mobile App prototype. Based on the
// notifications-inbox prototype (search and swipe-to-delete), embedded in the
// app as an iframe. State is in memory only, so a page refresh restores every
// notification.

// Icons keep their intrinsic SVG dimensions as exported from Figma.
const CATEGORIES = {
  offer: { label: "Offer", icon: "assets/tag-offer.svg" },
  usage: { label: "Usage", icon: "assets/tag-usage.svg" },
  billing: { label: "Billing", icon: "assets/tag-billing.svg" },
  // No sticker variant exists in Figma for regulatory notices yet; the lock
  // glyph below is a placeholder.
  regulatory: { label: "Service notice", icon: null },
};

const FILTERS = [
  { id: "all", label: "View all" },
  { id: "offer", label: "Offers" },
  { id: "billing", label: "Billing" },
  { id: "usage", label: "Usage" },
];

const GROUPS = [
  { id: "this-week", label: "THIS WEEK" },
  { id: "last-30-days", label: "LAST 30 DAYS" },
];

// Offer heroes are drawn in code; no campaign images were supplied.
const HEROES = {
  iphone: `<div class="hero hero-iphone"><p class="hero-text"><b>iPhone 18<br />Pro Max</b><span>The ultimate Pro iPhone.</span></p>
    <svg class="hero-art" viewBox="0 0 160 150" aria-hidden="true"><rect x="40" y="6" width="84" height="160" rx="16" fill="#5a1f2b" stroke="#9b4a56" stroke-width="2"/><rect x="92" y="14" width="80" height="160" rx="16" fill="#2b0f16" stroke="#7a3540" stroke-width="2"/><rect x="48" y="14" width="46" height="50" rx="12" fill="#6e2a36" stroke="#a65a66"/><circle cx="62" cy="28" r="9" fill="#1a0a0e" stroke="#b97a83" stroke-width="2"/><circle cx="62" cy="52" r="9" fill="#1a0a0e" stroke="#b97a83" stroke-width="2"/><circle cx="82" cy="40" r="9" fill="#1a0a0e" stroke="#b97a83" stroke-width="2"/><path d="M104 60c20 10 30 30 34 70M112 40c26 16 40 46 44 96" fill="none" stroke="#c3646f" stroke-width="3" opacity=".6"/></svg></div>`,
  lines: `<div class="hero hero-lines"><p class="hero-text"><b>Add a line</b><span>Save $10/mo. on every new line.</span></p>
    <svg class="hero-art" viewBox="0 0 160 150" aria-hidden="true"><rect x="22" y="30" width="58" height="110" rx="12" fill="#0d3b63" stroke="#7fb6e6" stroke-width="2"/><rect x="62" y="18" width="58" height="120" rx="12" fill="#124c7d" stroke="#a9d0f2" stroke-width="2"/><rect x="102" y="40" width="50" height="100" rx="11" fill="#0d3b63" stroke="#7fb6e6" stroke-width="2"/><circle cx="91" cy="68" r="14" fill="#f26f21"/><path d="M91 61v14M84 68h14" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg></div>`,
  plan: `<div class="hero hero-plan"><p class="hero-text"><b>Roam Beyond<br />40GB</b><span>For $5/mo. more.</span></p>
    <svg class="hero-art" viewBox="0 0 160 150" aria-hidden="true"><circle cx="96" cy="76" r="54" fill="none" stroke="#ffd3b8" stroke-width="2.5"/><ellipse cx="96" cy="76" rx="22" ry="54" fill="none" stroke="#ffd3b8" stroke-width="2"/><path d="M42 76h108M50 50h92M50 102h92" stroke="#ffd3b8" stroke-width="2"/><circle cx="132" cy="36" r="16" fill="#fff"/><path d="M125 36h14M132 29v14" stroke="#db5c05" stroke-width="3" stroke-linecap="round"/></svg></div>`,
};

const SEED_NOTIFICATIONS = [
  {
    id: "n1",
    group: "this-week",
    title: "iPhone 18 Pro Max is here. Upgrade your device and save with MyTab.",
    category: "offer",
    timestamp: "2 hours ago",
    unread: true,
    preview: {
      hero: "iphone",
      eyebrow: "Upgrade offer",
      title: "iPhone 18 Pro Max. The ultimate Pro iPhone.",
      lede: "It's time to upgrade.",
      copy: "Upgrade your device to iPhone 18 Pro Max and save up to $X* with MyTab.",
      fine: "*MyTab monthly payment required for 24 months. Savings based on Regular Selling Price. Taxes extra. Offer subject to change without notice.",
      cta: "Upgrade now",
      route: "services",
    },
  },
  {
    id: "n2",
    group: "this-week",
    title: "Line (604) 210-1365 has used 70% of its Roam Beyond data. Add a One-Time Pass to stay connected.",
    category: "usage",
    timestamp: "5 hours ago",
    unread: true,
    route: "usage",
  },
  {
    id: "n3",
    group: "this-week",
    title: "Your new bill is ready. Total due: $75.00, paid by Auto Pay on Jan. 23, 2027.",
    category: "billing",
    timestamp: "Yesterday",
    unread: true,
    route: "billing",
  },
  {
    // Regulatory notices must stay in the inbox, so this one cannot be deleted.
    id: "n0",
    group: "this-week",
    title:
      "Changes to your plan terms take effect on Jan. 15, 2027. Review what is changing and what it means for your monthly bill.",
    category: "regulatory",
    timestamp: "2 days ago",
    unread: false,
    locked: true,
  },
  {
    id: "n4",
    group: "this-week",
    title: "Bring the family to Freedom. Add a line and save $10/mo. on each new line.",
    category: "offer",
    timestamp: "3 days ago",
    unread: true,
    preview: {
      hero: "lines",
      eyebrow: "Add a line offer",
      title: "More lines. More savings.",
      lede: "Bring the whole family to Freedom.",
      copy: "Add a line to your account and save $10/mo.* on each new line for 24 months.",
      fine: "*Savings apply to new lines added to an existing account on an eligible plan. Taxes extra. Offer subject to change without notice.",
      cta: "Add a line",
    },
  },
  {
    id: "n5",
    group: "last-30-days",
    title: "Double your Roam Beyond data. Get 40GB for only $5/mo. more.",
    category: "offer",
    timestamp: "2026-12-14",
    unread: false,
    preview: {
      hero: "plan",
      eyebrow: "Plan offer",
      title: "Roam further with 40GB.",
      lede: "More data in 90+ destinations.",
      copy: "Switch to Total Freedom 250GB + Roam Beyond 40GB for just $5/mo.* more and keep your Digital Discount.",
      fine: "*Compared with your current plan. Plan changes take effect on your next billing cycle. Taxes extra. Offer subject to change without notice.",
      cta: "Change my plan",
      route: "plan-change",
    },
  },
  {
    id: "n6",
    group: "last-30-days",
    title: "Thank you! Your payment of $75.00 was received.",
    category: "billing",
    timestamp: "2026-12-01",
    unread: false,
    route: "billing",
  },
];

// Length of the undo window after a deletion. Duration to be confirmed.
const UNDO_WINDOW_MS = 5000;

// Swipe geometry — keep in sync with --swipe-action-width in styles.css.
const ACTION_WIDTH = 88;
const OPEN_THRESHOLD = 40;
// Locked rows give way, then bounce back; they never travel far enough to
// suggest an action is waiting behind them.
const LOCKED_MAX_OFFSET = 60;
const LOCKED_HINT_THRESHOLD = 28;
const LOCKED_MESSAGE_MS = 5000;
const DRAG_TOLERANCE = 6;

let notifications = SEED_NOTIFICATIONS.map((notification) => ({ ...notification }));
let activeFilter = "all";
let searchTerm = "";
let openRow = null;
let pendingUndo = null;
let failedDeleteId = null;
let lockedMessageTimer = null;

const inboxScreen = document.getElementById("screen-inbox");
const filtersEl = document.getElementById("filters");
const listEl = document.getElementById("notification-list");
const searchInput = document.getElementById("search-input");
const searchClear = document.getElementById("search-clear");
const undoBar = document.getElementById("undo-bar");
const undoButton = document.getElementById("undo-button");
const errorBar = document.getElementById("error-bar");
const retryButton = document.getElementById("retry-button");
const infoBar = document.getElementById("info-bar");
const previewEl = document.getElementById("preview");

// Talks to the Freedom app that embeds this page (same origin).
function tellApp(message) {
  if (window.parent !== window) window.parent.postMessage(message, window.location.origin === "null" ? "*" : window.location.origin);
}
function reportUnread() {
  tellApp({ type: "fm-unread", count: notifications.filter((notification) => notification.unread).length });
}

// Hash routing: #/inbox = inbox, #/inbox/<category> = inbox with a filter.
function applyRoute() {
  const parts = window.location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  const category = parts[1];

  activeFilter = FILTERS.some((filter) => filter.id === category) ? category : "all";
  dismissDeleteError();
  dismissLockedMessage();
  renderFilters();
  renderList();
  reportUnread();
}

function navigate(hash) {
  if (window.location.hash === hash) {
    applyRoute();
    return;
  }
  window.location.hash = hash;
}

/* ---------- Message preview drawer (marketing offers), opens from the bottom ---------- */
let previewItem = null;
function openPreview(notification) {
  const p = notification.preview;
  previewItem = notification;
  document.getElementById("preview-hero").innerHTML = HEROES[p.hero] || "";
  document.getElementById("preview-eyebrow").textContent = p.eyebrow;
  document.getElementById("preview-title").textContent = p.title;
  document.getElementById("preview-lede").textContent = p.lede;
  document.getElementById("preview-copy").textContent = p.copy;
  document.getElementById("preview-fine").textContent = p.fine;
  document.getElementById("preview-fine").hidden = true;
  document.getElementById("preview-cta").textContent = p.cta;
  previewEl.classList.remove("leaving");
  previewEl.hidden = false;
  document.getElementById("preview-close").focus({ preventScroll: true });
}
function closePreview(now) {
  if (previewEl.hidden) return;
  previewItem = null;
  if (now === true) {
    previewEl.hidden = true;
    return;
  }
  previewEl.classList.add("leaving");
  window.setTimeout(() => {
    previewEl.hidden = true;
    previewEl.classList.remove("leaving");
  }, 240);
}
document.getElementById("preview-close").addEventListener("click", closePreview);
document.getElementById("preview-scrim").addEventListener("click", closePreview);
document.getElementById("preview-terms").addEventListener("click", () => {
  const fine = document.getElementById("preview-fine");
  fine.hidden = !fine.hidden;
});
document.getElementById("preview-cta").addEventListener("click", () => {
  const route = previewItem && previewItem.preview.route;
  closePreview(true);
  if (route) tellApp({ type: "fm-go", route });
  else tellApp({ type: "fm-toast", text: "Not part of this prototype" });
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closePreview();
});

// Tapping a notification marks it read, then opens the offer preview or the
// related page of the app.
function openNotification(notification) {
  if (notification.preview) openPreview(notification);
  else if (notification.route) tellApp({ type: "fm-go", route: notification.route });
  reportUnread();
}

window.addEventListener("message", (event) => {
  if (event.origin !== window.location.origin || !event.data) return;
  if (event.data.type === "fm-open") {
    closePreview(true);
    closeOpenRow();
    inboxScreen.scrollTop = 0;
  }
});

function closeOpenRow() {
  if (!openRow) return;
  setRowOffset(openRow, 0, true);
  openRow = null;
}

function setRowOffset(row, offset, animate) {
  // A leftover bounce transition would make the next drag lag behind the finger.
  if (!animate) row.classList.remove("bouncing");
  row.classList.toggle("settling", Boolean(animate));
  row.style.transform = `translateX(${offset}px)`;
}

// Spring-style return used by rows that cannot be swiped open.
function bounceRowBack(row) {
  row.classList.remove("settling");
  row.classList.add("bouncing");
  row.style.transform = "translateX(0px)";
  const clear = () => row.classList.remove("bouncing");
  row.addEventListener("transitionend", clear, { once: true });
  // Fallback in case the transition is interrupted and never reports its end.
  window.setTimeout(clear, 500);
}

function matchesSearch(notification) {
  if (!searchTerm) return true;
  const haystack = `${notification.title} ${CATEGORIES[notification.category].label}`.toLowerCase();
  return haystack.includes(searchTerm);
}

function visibleNotifications() {
  return notifications.filter(
    (notification) =>
      (activeFilter === "all" || notification.category === activeFilter) && matchesSearch(notification)
  );
}

function renderFilters() {
  filtersEl.replaceChildren(
    ...FILTERS.map((filter) => {
      const chip = document.createElement("button");
      chip.className = "chip";
      chip.type = "button";
      chip.textContent = filter.label;
      chip.setAttribute("role", "tab");
      chip.setAttribute("aria-selected", String(filter.id === activeFilter));
      chip.addEventListener("click", () => {
        navigate(filter.id === "all" ? "#/inbox" : `#/inbox/${filter.id}`);
      });
      return chip;
    })
  );
}

// Placeholder lock glyph, in the same stroke style as the Figma icons.
function lockIcon() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "10");
  svg.setAttribute("height", "11");
  svg.setAttribute("viewBox", "0 0 10 11");
  svg.setAttribute("fill", "none");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML =
    '<rect x="1.4" y="4.6" width="7.2" height="5.6" rx="1.2" stroke="currentColor" stroke-width="1.2"/>' +
    '<path d="M3.2 4.6V3.2a1.8 1.8 0 0 1 3.6 0v1.4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>';
  return svg;
}

function createSticker(categoryId) {
  const category = CATEGORIES[categoryId];
  const sticker = document.createElement("span");
  sticker.className = "sticker";
  sticker.dataset.category = categoryId;

  const label = document.createElement("span");
  label.textContent = category.label;

  if (category.icon) {
    const icon = document.createElement("img");
    icon.src = category.icon;
    icon.alt = "";
    sticker.append(icon, label);
  } else {
    sticker.append(lockIcon(), label);
  }
  return sticker;
}

// Bin glyph extracted from the supplied Delete CTA mockup.
function trashIcon() {
  const icon = document.createElement("img");
  icon.src = "assets/icon-delete.png";
  icon.width = 22;
  icon.height = 25;
  icon.alt = "";
  return icon;
}

// Dismissing the bar makes the previous deletion final; the notification is
// only restored while its undo window is still open.
function dismissUndo() {
  if (!pendingUndo) return;
  window.clearTimeout(pendingUndo.timer);
  pendingUndo = null;
  undoBar.hidden = true;
}

function undoDelete() {
  if (!pendingUndo) return;
  const { notification, index } = pendingUndo;
  window.clearTimeout(pendingUndo.timer);
  pendingUndo = null;
  undoBar.hidden = true;
  notifications.splice(index, 0, notification);
  renderList();
}

function dismissLockedMessage() {
  window.clearTimeout(lockedMessageTimer);
  lockedMessageTimer = null;
  infoBar.hidden = true;
}

// Only one bottom bar is ever on screen; they share the same position.
function showLockedMessage(wrapper) {
  dismissUndo();
  dismissDeleteError();
  window.clearTimeout(lockedMessageTimer);
  infoBar.hidden = false;
  lockedMessageTimer = window.setTimeout(dismissLockedMessage, LOCKED_MESSAGE_MS);

  if (wrapper) {
    const lock = wrapper.querySelector(".sticker");
    if (lock) {
      lock.classList.remove("pulse");
      // Restart the animation on repeated attempts.
      void lock.offsetWidth;
      lock.classList.add("pulse");
    }
  }
}

function dismissDeleteError() {
  failedDeleteId = null;
  errorBar.hidden = true;
}

// The notification is left in the list and the customer can try again.
function showDeleteError(id) {
  dismissUndo();
  dismissLockedMessage();
  failedDeleteId = id;
  errorBar.hidden = false;
  renderList();
}

function retryDelete() {
  if (!failedDeleteId) return;
  const id = failedDeleteId;
  const wrapper = listEl.querySelector(`.swipe[data-id="${id}"]`);
  dismissDeleteError();
  if (wrapper) deleteNotification(id, wrapper);
}

function deleteNotification(id, wrapper) {
  if (openRow) openRow = null;
  const index = notifications.findIndex((notification) => notification.id === id);
  if (index === -1) return;
  if (notifications[index].locked) {
    showLockedMessage();
    return;
  }
  // Deleting the last deletable notification fails, so the error state can be
  // seen in the prototype; a real client fails when the backend call fails.
  if (notifications.filter((notification) => !notification.locked).length === 1) {
    showDeleteError(id);
    return;
  }
  dismissDeleteError();
  dismissLockedMessage();
  dismissUndo();
  const [removed] = notifications.splice(index, 1);
  pendingUndo = {
    notification: removed,
    index,
    timer: window.setTimeout(dismissUndo, UNDO_WINDOW_MS),
  };
  undoBar.hidden = false;

  wrapper.style.height = `${wrapper.offsetHeight}px`;
  wrapper.classList.add("removing");
  requestAnimationFrame(() => {
    wrapper.style.height = "0px";
  });
  window.setTimeout(renderList, 180);
}

// Regulatory notices have no Delete action. The row gives way slightly, snaps
// back and explains why, instead of offering an action that would be refused.
function attachLockedSwipe(row, wrapper) {
  let startX = 0;
  let dragging = false;
  let moved = false;
  let resisted = false;

  row.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    if (openRow) closeOpenRow();
    dragging = true;
    moved = false;
    resisted = false;
    startX = event.clientX;
    // Capture the pointer so the row still snaps back when the finger is
    // lifted outside it.
    row.setPointerCapture(event.pointerId);
    row.classList.remove("settling", "bouncing");
  });

  row.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const delta = event.clientX - startX;
    if (Math.abs(delta) > DRAG_TOLERANCE) moved = true;
    if (delta >= 0) return;
    // Rubber band: the row follows the finger, easing off as it approaches the
    // limit so the resistance is felt rather than hit as a hard stop.
    const travel = -delta;
    const resistedOffset = -LOCKED_MAX_OFFSET * (1 - Math.exp(-travel / 110));
    if (travel >= LOCKED_HINT_THRESHOLD) resisted = true;
    setRowOffset(row, resistedOffset, false);
  });

  const finish = (event) => {
    if (!dragging) return;
    dragging = false;
    if (row.hasPointerCapture(event.pointerId)) row.releasePointerCapture(event.pointerId);
    bounceRowBack(row);
    if (resisted) showLockedMessage(wrapper);
  };

  row.addEventListener("pointerup", finish);
  row.addEventListener("pointercancel", finish);
  // Safety net: if the capture is lost mid-drag the row must not stay offset.
  row.addEventListener("lostpointercapture", () => {
    if (!dragging) return;
    dragging = false;
    bounceRowBack(row);
    if (resisted) showLockedMessage(wrapper);
  });

  row.addEventListener("click", (event) => {
    if (moved) {
      event.preventDefault();
      return;
    }
    row.dataset.unread = "false";
    reportUnread();
  });

  row.addEventListener("keydown", (event) => {
    if (event.key === "Delete") {
      event.preventDefault();
      showLockedMessage(wrapper);
    }
  });
}

function attachSwipe(row, notification, wrapper) {
  let startX = 0;
  let startOffset = 0;
  let offset = 0;
  let dragging = false;
  let moved = false;

  row.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    if (openRow && openRow !== row) closeOpenRow();
    dragging = true;
    moved = false;
    startX = event.clientX;
    startOffset = openRow === row ? -ACTION_WIDTH : 0;
    offset = startOffset;
    row.setPointerCapture(event.pointerId);
    row.classList.remove("settling");
  });

  row.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const delta = event.clientX - startX;
    if (Math.abs(delta) > DRAG_TOLERANCE) moved = true;
    offset = Math.min(0, startOffset + delta);
    setRowOffset(row, offset, false);
  });

  const finish = (event) => {
    if (!dragging) return;
    dragging = false;
    if (row.hasPointerCapture(event.pointerId)) row.releasePointerCapture(event.pointerId);

    // Swiping only reveals the Delete action; deleting always requires a tap
    // on the Delete CTA.
    if (-offset >= OPEN_THRESHOLD) {
      setRowOffset(row, -ACTION_WIDTH, true);
      openRow = row;
      return;
    }
    setRowOffset(row, 0, true);
    if (openRow === row) openRow = null;
  };

  row.addEventListener("pointerup", finish);
  row.addEventListener("pointercancel", finish);
  // Safety net: if the capture is lost mid-drag, settle the row either way.
  row.addEventListener("lostpointercapture", () => {
    if (!dragging) return;
    dragging = false;
    if (-offset >= OPEN_THRESHOLD) {
      setRowOffset(row, -ACTION_WIDTH, true);
      openRow = row;
      return;
    }
    setRowOffset(row, 0, true);
    if (openRow === row) openRow = null;
  });

  row.addEventListener("click", (event) => {
    if (moved) {
      event.preventDefault();
      return;
    }
    if (openRow === row) {
      closeOpenRow();
      return;
    }
    notification.unread = false;
    row.dataset.unread = "false";
    openNotification(notification);
  });

  // Keyboard equivalent of the swipe: reveal the Delete CTA, which must still
  // be activated to delete.
  row.addEventListener("keydown", (event) => {
    if (event.key === "Delete") {
      event.preventDefault();
      if (openRow && openRow !== row) closeOpenRow();
      setRowOffset(row, -ACTION_WIDTH, true);
      openRow = row;
      wrapper.querySelector(".delete-button").focus();
    }
  });
}

function createRow(notification) {
  const wrapper = document.createElement("div");
  wrapper.className = "swipe";
  wrapper.dataset.id = notification.id;

  let action = null;
  if (!notification.locked) {
    action = document.createElement("div");
    action.className = "swipe-action";
    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.setAttribute("aria-label", `Delete notification: ${notification.title}`);
    const deleteLabel = document.createElement("span");
    deleteLabel.textContent = "Delete";
    deleteButton.append(trashIcon(), deleteLabel);
    deleteButton.addEventListener("click", () => deleteNotification(notification.id, wrapper));
    action.append(deleteButton);
  }

  const row = document.createElement("button");
  row.className = "row";
  row.type = "button";
  row.dataset.unread = String(notification.unread);

  const message = document.createElement("div");
  message.className = "row-message";

  const status = document.createElement("div");
  status.className = "row-status";
  const dot = document.createElement("span");
  dot.className = "row-dot";
  status.append(dot);

  const body = document.createElement("div");
  body.className = "row-body";

  const title = document.createElement("p");
  title.className = "row-title";
  title.textContent = notification.title;

  const meta = document.createElement("div");
  meta.className = "row-meta";
  const timestamp = document.createElement("span");
  timestamp.className = "timestamp";
  timestamp.textContent = notification.timestamp;
  meta.append(createSticker(notification.category), timestamp);

  body.append(title, meta);
  message.append(status, body);
  row.append(message);

  if (notification.locked) {
    wrapper.classList.add("swipe-locked");
    attachLockedSwipe(row, wrapper);
    wrapper.append(row);
  } else {
    attachSwipe(row, notification, wrapper);
    wrapper.append(action, row);
  }
  return wrapper;
}

function createEmptyState() {
  const wrapper = document.createElement("div");
  wrapper.className = "empty-state";

  const title = document.createElement("p");
  title.className = "empty-title";
  title.textContent = "No notifications available";

  const copy = document.createElement("p");
  copy.className = "empty-copy";
  copy.textContent =
    "Here is where you will find notifications about special offers, rewards, and information about your services.";

  const link = document.createElement("button");
  link.className = "text-link";
  link.type = "button";
  link.append(document.createTextNode("Turn on push notifications"));
  const chevron = document.createElement("img");
  chevron.src = "assets/icon-chevron-right.svg";
  chevron.alt = "";
  link.append(chevron);

  wrapper.append(title, copy, link);
  return wrapper;
}

function createNoResultsState() {
  const wrapper = document.createElement("div");
  wrapper.className = "empty-state";

  const title = document.createElement("p");
  title.className = "empty-title";
  title.textContent = "No matching notifications";

  const copy = document.createElement("p");
  copy.className = "empty-copy";
  copy.textContent =
    "Sorry, we couldn\u2019t find this notification. It may have expired or is no longer available.";

  const hint = document.createElement("p");
  hint.className = "empty-copy";
  hint.textContent = "Try a different search term or category.";

  const reset = document.createElement("button");
  reset.className = "text-link";
  reset.type = "button";
  reset.append(document.createTextNode("Clear search and filters"));
  const resetChevron = document.createElement("img");
  resetChevron.src = "assets/icon-chevron-right.svg";
  resetChevron.alt = "";
  reset.append(resetChevron);
  reset.addEventListener("click", () => {
    searchTerm = "";
    searchInput.value = "";
    searchClear.hidden = true;
    navigate("#/inbox");
  });

  wrapper.append(title, copy, hint, reset);
  return wrapper;
}

function renderList() {
  reportUnread();
  openRow = null;
  const visible = visibleNotifications();

  if (visible.length === 0) {
    const isFiltered = Boolean(searchTerm) || activeFilter !== "all";
    listEl.replaceChildren(isFiltered ? createNoResultsState() : createEmptyState());
    return;
  }

  const children = [];
  GROUPS.forEach((group) => {
    const rows = visible.filter((notification) => notification.group === group.id);
    if (rows.length === 0) return;

    const groupTitle = document.createElement("p");
    groupTitle.className = "group-title";
    groupTitle.textContent = group.label;
    children.push(groupTitle, ...rows.map(createRow));
  });

  const hint = document.createElement("p");
  hint.className = "swipe-hint";
  hint.textContent = "Swipe a notification left to delete it.";
  children.push(hint);

  listEl.replaceChildren(...children);
}

searchInput.addEventListener("input", () => {
  searchTerm = searchInput.value.trim().toLowerCase();
  searchClear.hidden = searchInput.value.length === 0;
  renderList();
});

undoButton.addEventListener("click", undoDelete);
retryButton.addEventListener("click", retryDelete);

searchClear.addEventListener("click", () => {
  searchInput.value = "";
  searchTerm = "";
  searchClear.hidden = true;
  searchInput.focus();
  renderList();
});

listEl.addEventListener("scroll", closeOpenRow);
inboxScreen.addEventListener("scroll", closeOpenRow);

document.getElementById("settings-button").addEventListener("click", () => tellApp({ type: "fm-go", route: "messages/preferences" }));
document.getElementById("back-button").addEventListener("click", () => tellApp({ type: "fm-back" }));

window.addEventListener("hashchange", applyRoute);
applyRoute();
