(function () {
  "use strict";

  /* Plan setups. Prices and dates are sample data. */
  var PLANS = {
    yearly: {
      label: "Yearly",
      name: "By The Year 5G+ Nationwide 20GB",
      cardName: "By The Year 5G+<br>Nationwide 20GB",
      price: 129,
      per: "year", perShort: "/year",
      amountLabel: "Yearly Amount",
      adj: "yearly",
      freq: "Once a year", freqShort: "Yearly",
      term: { activation: "Jan. 15, 2026", renewal: "Jan. 15, 2027", nextPayment: "Jan. 13, 2027" },
      data: { title: "Freedom Nationwide + US + Mexico", help: "Data included with your plan, for use in Canada, the US and Mexico.", used: 8, total: 20,
              reset: "Jan. 15, 2027", resetHelp: "Your data allotment resets when your yearly plan renews." },
      roam: { used: 10, total: 60 }
    },
    sixmonth: {
      label: "6 Month",
      name: "6 Month 5G+ Canada-U.S. 15GB per month",
      cardName: "6 Month 5G+ Canada-U.S.<br>15GB per month",
      price: 150,
      per: "6 months", perShort: "/6 months",
      amountLabel: "6-Month Amount",
      adj: "6-month",
      freq: "Every 6 months", freqShort: "Every 6 months",
      term: { activation: "Oct. 15, 2026", renewal: "Apr. 15, 2027", nextPayment: "Apr. 13, 2027" },
      data: { title: "Nationwide and US Data", help: "Data included with your plan, for use in Canada and the US.", used: 6, total: 15,
              reset: "Jan. 15, 2027", resetHelp: "Your 15GB renews every month. Your plan and Auto Pay renew every 6 months." },
      roam: null
    },
    monthly: {
      label: "Monthly",
      name: "Total Freedom 125GB + Roam Beyond 5GB",
      cardName: "Total Freedom 125GB +<br>Roam Beyond 5GB",
      price: 65,
      per: "month", perShort: "/mo.",
      amountLabel: "Monthly Amount",
      adj: "monthly",
      freq: "Once a month", freqShort: "Monthly",
      term: { activation: "Sep. 15, 2026", renewal: "Jan. 15, 2027", nextPayment: "Jan. 13, 2027" },
      data: { title: "Freedom Nationwide + US + Mexico", help: "Data included with your plan, for use in Canada, the US and Mexico.", used: 42, total: 125,
              reset: "Jan. 15, 2027", resetHelp: "Your data allotment resets when your monthly plan renews." },
      roam: { used: 1, total: 5 }
    }
  };
  var TERM;
  var LINE = "(604) 210-0534";
  /* Extra lines in the multi-line scenario. Line 1 follows the Plan toggle. */
  var EXTRA_LINES = {
    "2": { number: "(604) 210-0587", plan: "sixmonth", apDefault: false },
    "3": { number: "(604) 210-0612", plan: "monthly", apDefault: true }
  };
  var CARD = "Visa - xxxx 1000";
  var TOPUP_MIN = 5;
  var TOPUP_MAX = 200;

  var params = new URLSearchParams(location.search);
  var state = {
    ap: params.get("ap") === "on",
    plan: PLANS[params.get("plan")] ? params.get("plan") : "yearly",
    apAmount: null,
    flash: null,
    topup: null,
    multi: params.get("lines") === "multi" || params.get("lines") === "hybrid",
    hybrid: params.get("lines") === "hybrid",
    postAp: false,
    extra: {},
    editLine: "1",
    device: params.get("view") === "mobile" || (!params.get("view") && window.innerWidth < 600) ? "mobile" : "desktop"
  };
  TERM = plan().term;
  state.apAmount = plan().price;

  resetExtraLines();

  /* Auto Pay toggle On = default scenario (extra lines use their default); Off = every line off. */
  function resetExtraLines() {
    Object.keys(EXTRA_LINES).forEach(function (id) {
      var x = EXTRA_LINES[id];
      state.extra[id] = { ap: state.ap && x.apDefault, apAmount: PLANS[x.plan].price };
    });
    state.postAp = state.ap;
  }

  /* Hybrid accounts: postpaid lines share one Auto Pay setting (set up / turned off together). Sample bills. */
  var POSTPAID = [
    { id: "p1", number: "(604) 210-0745", bill: 85 },
    { id: "p2", number: "(604) 210-0790", bill: 70 },
    { id: "p3", number: "(604) 210-0833", bill: 55 }
  ];
  var POSTPAID_PLAN = { freqShort: "Monthly", term: { nextPayment: "Jan. 5, 2027" } };
  function postLines() {
    return state.hybrid ? POSTPAID.map(function (p) {
      return { id: p.id, number: p.number, plan: POSTPAID_PLAN, ap: state.postAp, apAmount: p.bill, postpaid: true };
    }) : [];
  }

  function plan() { return PLANS[state.plan]; }

  function lineInfo(id) {
    var x = EXTRA_LINES[id];
    return x
      ? { id: id, number: x.number, plan: PLANS[x.plan], ap: state.extra[id].ap, apAmount: state.extra[id].apAmount }
      : { id: "1", number: LINE, plan: plan(), ap: state.ap, apAmount: state.apAmount };
  }
  function lines() {
    return state.multi ? ["1"].concat(Object.keys(EXTRA_LINES)).map(lineInfo) : [lineInfo("1")];
  }
  function anyAp() { return lines().some(function (l) { return l.ap; }) || (state.hybrid && state.postAp); }
  function setLineAp(id, on, amount) {
    var target = EXTRA_LINES[id] ? state.extra[id] : state;
    target.ap = on;
    if (amount !== undefined && amount !== null) target.apAmount = amount;
  }
  function money(n) { return "$" + Number(n).toFixed(2); }
  function parseMoney(v) {
    var n = parseFloat(String(v).replace(/[^0-9.]/g, ""));
    return isNaN(n) ? null : Math.round(n * 100) / 100;
  }
  function taxes(amount) {
    var pst = Math.round(amount * 7) / 100;
    var gst = Math.round(amount * 5) / 100;
    return { pst: pst, gst: gst, tax: pst + gst, total: amount + pst + gst };
  }

  /* ---------- Icons + shared snippets ---------- */
  var chev = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';
  var infoIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="7" x2="12" y2="13"/><circle cx="12" cy="16.5" r=".7" fill="currentColor"/></svg>';
  var dangerIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 20h20L12 3z"/><line x1="12" y1="9.5" x2="12" y2="14.5"/><circle cx="12" cy="17.3" r=".7" fill="currentColor"/></svg>';
  var bigCheck = '<svg class="done-check" viewBox="0 0 56 40" fill="none" stroke="#2f6aa0" stroke-width="5" aria-hidden="true"><polyline points="4 20 20 35 52 4"/></svg>';
  var smallCheck = '<svg viewBox="0 0 28 22" fill="none" stroke="#2f6aa0" stroke-width="3" aria-hidden="true"><polyline points="2 11 10 19 26 2"/></svg>';
  var pencil = '<svg class="ic" viewBox="0 0 24 24" fill="#333" aria-hidden="true"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>';
  var closeX = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><line x1="5" y1="5" x2="19" y2="19"/><line x1="19" y1="5" x2="5" y2="19"/></svg>';
  var printer = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><rect x="7" y="14" width="10" height="7"/></svg>';
  var cardLogos = '<div class="cards-row" aria-label="Accepted cards: Visa, Mastercard, American Express, Discover"><span class="cc-visa">VISA</span><span class="cc-mc"><i></i><i></i></span><span class="cc-amex">AMERICAN<br>EXPRESS</span><span class="cc-disc">DISCOVER</span></div>';

  var RULE_TEXT = "We’ll withdraw the funds to pay your bill <b>2 days before the renewal date</b>, adjusted to the <b>previous business day</b> if that date falls on a weekend or bank holiday.";
  var RULE_PLAIN = "We’ll withdraw the funds 2 days before the renewal date, adjusted to the previous business day if that date falls on a weekend or bank holiday.";

  function alertBanner(text, note, danger) {
    return '<div class="alert' + (danger ? " alert-danger" : "") + ' chg" data-note="' + (note || "New: withdrawal rule banner") + '" role="note">' + (danger ? dangerIcon : infoIcon) + "<p style=\"margin:0\">" + (text || RULE_TEXT) + "</p></div>";
  }
  function help(title) {
    return '<span class="help" title="' + title + '" aria-label="' + title + '" tabindex="0">?</span>';
  }

  /* Amount + read-only schedule fields used in every Auto Pay form (no date picker). */
  function apFields(prefix, value, pl, noBanner) {
    var p = pl || plan();
    var T = p.term;
    return (
      '<div class="field-row">' +
        '<label class="field chg" data-note="Auto-filled with plan price · editable" id="' + prefix + '-amount-field">' +
          '<span class="f-label">' + p.amountLabel + " (before taxes)</span>" +
          '<span class="money"><span>$</span><input id="' + prefix + '-amount" inputmode="decimal" autocomplete="off" value="' + Number(value).toFixed(2) + '" aria-describedby="' + prefix + '-amount-hint ' + prefix + '-amount-err"></span>' +
        "</label>" +
        '<div class="field chg" data-note="Replaces the monthly date picker">' +
          '<span class="f-label">Payment frequency</span>' +
          '<span class="ro-val">' + p.freq + "</span>" +
        "</div>" +
      "</div>" +
      '<p class="hint" id="' + prefix + '-amount-hint">Minimum ' + money(p.price) + ", the " + p.adj + " price of your " + p.name + " plan.</p>" +
      '<p class="err" id="' + prefix + '-amount-err" role="alert" hidden></p>' +
      '<div class="field-row ro-row chg" data-note="Read-only: dates come from the plan term">' +
        '<div class="field"><span class="f-label">Renewal date</span><span class="ro-val">' + T.renewal + "</span></div>" +
        '<div class="field"><span class="f-label">Next scheduled payment</span><span class="ro-val">' + T.nextPayment + "</span></div>" +
      "</div>" +
      (noBanner ? "" : alertBanner())
    );
  }

  function validateApAmount(prefix, pl) {
    var input = document.getElementById(prefix + "-amount");
    var err = document.getElementById(prefix + "-amount-err");
    var hint = document.getElementById(prefix + "-amount-hint");
    var field = document.getElementById(prefix + "-amount-field");
    var v = parseMoney(input.value);
    var min = (pl || plan()).price;
    var msg = "";
    if (v === null) msg = "Enter an Auto Pay amount.";
    else if (v < min) msg = "Enter an amount of at least " + money(min) + " to cover your plan renewal. Auto Pay can’t be set up for less than your plan price.";
    err.textContent = msg;
    err.hidden = !msg;
    hint.hidden = !!msg;
    field.classList.toggle("has-error", !!msg);
    if (msg) { input.focus(); return null; }
    input.value = v.toFixed(2);
    return v;
  }

  function validateConsent(id) {
    var box = document.getElementById(id);
    var wrap = box.closest(".check");
    var err = document.getElementById(id + "-err");
    var ok = box.checked;
    wrap.classList.toggle("has-error", !ok);
    err.hidden = ok;
    if (!ok && !document.querySelector(".field.has-error")) box.focus();
    return ok;
  }

  function consent(id, text, note) {
    return (
      '<label class="check' + (note ? " chg" : "") + '"' + (note ? ' data-note="' + note + '"' : "") + '><input type="checkbox" id="' + id + '"><span>' + text + "</span></label>" +
      '<p class="err" id="' + id + '-err" role="alert" hidden>You must agree to the terms before proceeding.</p>'
    );
  }

  function cardForm(withClearPrefill) {
    return (
      cardLogos +
      '<label class="field"><span class="f-label">Credit card number</span><input inputmode="numeric" autocomplete="off" value="' + (withClearPrefill ? "4000 0000 0000 1000" : "") + '"></label>' +
      '<label class="field"><span class="f-label">Name as it appears on card</span><input autocomplete="off" value="' + (withClearPrefill ? "Jennifer" : "") + '"></label>' +
      '<div class="field-row"><label class="field"><span class="f-label">Expiry date</span><input autocomplete="off" value="' + (withClearPrefill ? "03/30" : "") + '"></label>' +
      '<label class="field"><span class="f-label">CVC</span><input inputmode="numeric" autocomplete="off" value=""></label></div>'
    );
  }

  function billingDetails() {
    return (
      "<h3>Billing Details</h3>" +
      '<p class="lead">Please confirm your address, postal code, and email address below and make any changes if required.</p>' +
      '<label class="field"><span class="f-label">Billing Address</span><input value="1060 Bow Valley Dr NE, Calgary, AB, Canada"></label>' +
      '<label class="field" style="max-width:50%"><span class="f-label">Postal Code</span><input value="T2E 8L3"></label>' +
      '<label class="field"><span class="f-label">Email Address</span><input type="email" value=""></label>'
    );
  }

  function printBtn() {
    return '<div class="print"><button type="button" data-action="print">Print ' + printer + "</button></div>";
  }

  function apPill(on) {
    return '<span class="ap-pill ' + (on ? "is-on" : "is-off") + '">' + (on ? "ON" : "OFF") + "</span>";
  }

  function lineCell(l) {
    return '<span class="line-cell">' + l.number + "</span>";
  }

  /* Auto Pay table: one row per line. opts.edit adds an Edit link per row; opts.allOff shows every line OFF. */
  function linesTable(list, opts) {
    opts = opts || {};
    var first = opts.header || (state.multi ? "Prepaid Line(s)" : "Line");
    var heads = [first, "Auto Pay", "Amount", "Frequency", "Next payment"];
    if (opts.edit) heads.push("");
    var body = list.map(function (l) {
      var on = !opts.allOff && l.ap;
      var cells = [
        [first, lineCell(l)],
        ["Auto Pay", apPill(on)],
        ["Amount", on ? money(l.apAmount) : ""],
        ["Frequency", on ? l.plan.freqShort : ""],
        ["Next payment", on ? l.plan.term.nextPayment : ""]
      ];
      if (opts.edit) cells.push(["", '<a class="edit-btn" href="#/autopay/edit" data-action="edit-line" data-line="' + l.id + '" aria-label="Edit Auto Pay for ' + l.number + '">Edit ' + pencil + "</a>"]);
      return "<tr>" + cells.map(function (c) {
        return "<td" + (c[1] === "" ? ' class="td-empty"' : "") + ">" + (c[0] ? '<span class="td-label">' + c[0] + "</span>" : "") + c[1] + "</td>";
      }).join("") + "</tr>";
    }).join("");
    return (
      '<table class="line-table wide' + (state.multi ? " multi" : "") + ' chg" data-note="' + (opts.header ? "Hybrid: postpaid lines, set up and turned off together" : state.multi ? "Multi-line: Auto Pay per line" : "Plan-term amount + system-set payment date") + '">' +
        "<thead><tr>" + heads.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead>" +
        "<tbody>" + body + "</tbody>" +
      "</table>"
    );
  }

  /* Line + Auto Pay status only (edit header, disabled confirmation). */
  function statusTable(list, on, header) {
    var first = header || (state.multi ? "Prepaid Line(s)" : "Line");
    return (
      '<table class="line-table' + (state.multi ? " multi" : "") + '" style="margin:0;max-width:340px">' +
        "<thead><tr><th>" + first + "</th><th>Auto Pay</th></tr></thead><tbody>" +
        list.map(function (l) {
          var isOn = on === undefined ? l.ap : on;
          return '<tr><td><span class="td-label">' + first + "</span>" + lineCell(l) + '</td><td><span class="td-label">Auto Pay</span>' + apPill(isOn) + "</td></tr>";
        }).join("") +
      "</tbody></table>"
    );
  }

  function postTable(opts) {
    opts = opts || {};
    opts.header = "Postpaid Line(s)";
    return linesTable(postLines(), opts);
  }

  /* ---------- Data card (Overview + Usage) ---------- */
  function dataCard() {
    var u = plan().data;
    var pct = Math.round((u.used / u.total) * 100);
    var remaining = u.total - u.used;
    return (
      '<div class="card data-card">' +
        '<p class="data-big">' + u.used + "GB <small>used / " + u.total + "GB total</small></p>" +
        '<p class="data-sub">Full Speed Data</p>' +
        '<div class="bar" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100" aria-label="Data used"><span style="width:' + pct + '%"></span></div>' +
        '<div class="data-foot"><p><b>' + pct + "%</b> of total data used · <b>" + remaining + "GB</b> remaining</p>" + resetLine() + "</div>" +
      "</div>"
    );
  }

  function resetLine() {
    return '<p class="reset chg" data-note="New: reset date (Figma comment)">Data resets on <b>' + plan().data.reset + "</b> " + help(plan().data.resetHelp) + "</p>";
  }

  function roamSection() {
    var r = plan().roam;
    if (!r) return "";
    var pct = Math.round((r.used / r.total) * 100);
    return (
      '<h2 class="section-title data-title">Roam Beyond Data ' + help("Data for use in Roam Beyond destinations.") + "</h2>" +
      '<div class="grid-2"><div class="card data-card">' +
        '<p class="data-big">' + r.used + "GB <small>used / " + r.total + "GB total</small></p>" +
        '<div class="bar" style="margin-top:18px" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100" aria-label="Roam Beyond data used"><span style="width:' + pct + '%"></span></div>' +
        '<div class="data-foot"><p><b>' + pct + "%</b> of total data used</p>" + resetLine() + "</div>" +
      "</div><div></div></div>"
    );
  }

  /* ---------- Views ---------- */
  function viewOverview() {
    var p = plan();
    var apRows = state.ap
      ? '<div class="chg" data-note="Amount per plan term"><dt>Auto Top Up Amount: ' + help("Charged to your saved card when your plan renews.") + "</dt><dd>" + money(state.apAmount) + " / " + p.per + "</dd></div>" +
        '<div class="chg" data-note="System-set date (2 days before renewal)"><dt>Auto Top Up Date:</dt><dd>' + TERM.nextPayment + "</dd></div>"
      : "<div><dt>Auto Top Up: " + help("Set up Auto Pay to renew your plan automatically.") + '</dt><dd><a class="link" href="#/autopay/setup">Activate Now</a></dd></div>';
    return (
      '<div class="card topup-card">' +
        '<div class="tu-amt"><p class="tu-label">Top-Up Amount</p><p class="tu-price">' + money(p.price) + '</p><p class="tu-due">Due on: ' + TERM.renewal + "</p></div>" +
        '<dl class="kv">' + apRows + "<div><dt>Account Balance:</dt><dd>$0.00</dd></div></dl>" +
        '<div class="tu-cta"><a class="btn" href="#/topup">Top Up Now</a>' + (state.ap ? '<a class="link-plain" href="#/autopay/manage">Manage Auto Pay</a>' : "") + "</div>" +
      "</div>" +
      '<h2 class="section-title data-title">' + plan().data.title + " " + help(plan().data.help) + "</h2>" +
      '<div class="grid-2">' + dataCard() +
        '<div class="card link-list"><a href="#/usage">View All Usage Details' + chev + '</a><a href="#/overview">Add a One-Time Pass' + chev + "</a></div>" +
      "</div>" +
      roamSection() +
      '<h2 class="section-title">My Services</h2><p class="section-sub">Optional copy dolor sit amet, consectetur adipiscing elit.</p>' +
      '<div class="grid-3">' +
        '<div class="card svc"><p class="svc-eyebrow">My Plan</p><p class="svc-title">' + p.cardName + '</p><p class="svc-price">$' + p.price + "<small>" + p.perShort + "</small></p>" +
          '<div class="svc-foot"><p>' + "Activation Date: " + TERM.activation + '</p><a class="btn btn-block" href="#/overview">View Plan Details</a></div></div>' +
        '<div class="card svc"><p class="svc-eyebrow">My Device</p><p class="svc-title">You brought your own phone</p><div class="svc-foot"><p>You may be eligible for a hardware upgrade.</p><a class="btn btn-block" href="#/overview">Shop Devices</a></div></div>' +
        '<div class="card svc"><p class="svc-eyebrow">My Lines</p><p class="svc-title">You have ' + (lines().length + postLines().length) + ' line(s) on your account</p><div class="svc-foot"><p>You are ineligible to add a line at this time.</p><a class="btn btn-block" href="#/overview">View Profile</a></div></div>' +
      "</div>" +
      '<h2 class="section-title">More Great Services</h2><p class="section-sub">Optional copy dolor sit amet, consectetur adipiscing elit.</p>' +
      '<div class="card promo"><h3><b>new user default</b> -Freedom TV &amp; Internet Bundles starting at $54.95/mo.</h3><p>Bundling Freedom TV and Internet offers more affordability and flexibility, allowing you the freedom to choose the channel line-up that’s best for you.</p><a class="btn btn-block" href="#/overview">Shop TV &amp; Internet Bundles</a></div>'
    );
  }

  function viewUsage() {
    return (
      '<div class="card hero"><h2>View Your Usage</h2><p>Up-to-date usage details for your current billing cycle.</p></div>' +
      '<h2 class="section-title data-title">' + plan().data.title + " " + help(plan().data.help) + "</h2>" +
      '<div class="grid-2">' +
        dataCard() +
        '<div class="card link-list"><a href="#/usage">View Usage History' + chev + '</a><a href="#/usage">View Coverage Map' + chev + '</a><a href="#/usage">Add a One-Time Pass' + chev + '</a><a href="#/overview">View Plan Details' + chev + '</a><a href="#/usage">Compare Your Usage' + chev + "</a></div>" +
      "</div>" +
      roamSection() +
      '<div class="usage-row" style="margin-top:8px"><div><h2 class="section-title">Talk</h2><div class="card small-card">You have no talk usage to report</div></div>' +
      '<div><h2 class="section-title">Text</h2><div class="card small-card">You have no text usage to report</div></div></div>' +
      '<h2 class="section-title">Roaming</h2><div class="card col-main" style="padding:30px 32px"><h3 style="margin:0 0 6px;font-size:22px;font-weight:400">Nothing to report as of yet</h3><p style="margin:0 0 16px;font-size:13px">All of our plans include flexible roaming data options. Planning on travelling? Consider purchasing a One-Time Pass.</p><a class="btn" href="#/usage">View One-Time Passes</a></div>'
    );
  }

  function viewBilling() {
    var p = plan();
    var rows = "<div><dt>Account Balance:</dt><dd>$0.00</dd></div>" +
      (state.ap ? '<div class="chg" data-note="Amount per plan term"><dt>Autopay Amount</dt><dd>' + money(state.apAmount) + " / " + p.per + "</dd></div>" : "");
    var status = state.ap
      ? '<p class="bill-status chg" data-note="System-set withdrawal date">Auto Pay enabled. Payment will be withdrawn ' + TERM.nextPayment + ". " + help(RULE_PLAIN) + "</p>"
      : '<p class="bill-status">Auto Pay disabled. ' + help("Set up Auto Pay to renew your plan automatically.") + "</p>";
    return (
      '<div class="card hero"><h2>Your Billing Details</h2><p>Up-to-date billing details for your current billing cycle.</p></div>' +
      '<h2 class="section-title" style="margin-top:44px">Your Latest Bill</h2>' +
      '<div class="grid-2">' +
        '<div class="card bill-card"><div class="bill-top"><div><p style="margin:0;font-size:16px">Top Up Amount</p><p class="bill-amt">' + money(p.price) + '</p><p style="margin:0;font-size:12px">Due on: ' + TERM.renewal + '</p></div><a class="btn" href="#/topup">Top Up Now</a></div>' +
          '<dl class="bill-rows">' + rows + "</dl>" + status + "</div>" +
        '<div class="card link-list">' + (state.ap ? '<a href="#/autopay/manage">Manage Auto Pay' + chev + "</a>" : '<a href="#/autopay/setup">Enable Auto Pay' + chev + "</a>") +
          '<a href="#/billing">Download Auto Pay Form' + chev + '</a><a href="#/billing">Understanding Your Bill' + chev + '</a><a href="#/billing">View Payment History' + chev + '</a><a href="#/billing">View Adjustment History' + chev + "</a></div>" +
      "</div>" +
      '<h2 class="section-title" style="margin-top:44px">Your Device</h2>' +
      '<div class="card col-main" style="max-width:none;width:65%"><p style="margin:0;font-size:15px">My Device</p><p style="margin:0;font-size:22px">You brought your own phone</p>' +
        '<div class="device"><div class="phone-art"></div><div><b>Want To Upgrade Your Device?</b><br>Check out our latest devices and learn more about how our convenient long-term payment plan could help you.<br><a class="btn" style="margin-top:12px;min-height:38px" href="#/billing">Shop all our newest devices</a></div></div></div>' +
      '<h2 class="section-title" style="margin-top:44px">Payment History</h2>' +
      '<div style="width:65%"><div class="card table-card"><table><thead><tr><th>Date</th><th>Confirmation #</th><th>Payment Amount</th></tr></thead><tbody><tr><td>' + TERM.activation + "</td><td>P40001500749</td><td>" + money(taxes(p.price).total) + '</td></tr></tbody></table></div><p class="more-link"><a href="#/billing">View more payment history</a></p></div>' +
      '<h2 class="section-title" style="margin-top:36px">Your Adjustment History</h2><div class="card small-card" style="width:65%">No adjustment history.</div>'
    );
  }

  function viewApSetup() {
    if (anyAp()) return viewApManage();
    var linesBlock = state.multi
      ? '<div class="field" style="margin-bottom:6px"><span class="f-label">Lines</span><p class="lead" style="margin:4px 0 0">Select the lines to add to Auto Pay. Each line follows its own plan term.</p></div>' +
        lines().map(function (l) {
          return (
            '<div class="line-block chg" data-note="Multi-line: amount and dates per line">' +
              '<label class="check compact line-pick"><input type="checkbox" id="setup-use-' + l.id + '"' + (l.id === "1" ? " checked" : "") + '><span><b>' + l.number + '</b><span class="line-plan">' + l.plan.name + "</span></span></label>" +
              apFields("setup" + l.id, l.plan.price, l.plan, true) +
            "</div>"
          );
        }).join("") +
        (state.hybrid
          ? '<div class="line-block chg" data-note="Hybrid: all postpaid lines together">' +
              '<label class="check compact line-pick"><input type="checkbox" id="setup-use-post" checked><span><b>All postpaid lines</b><span class="line-plan">Auto Pay is set up for all your postpaid lines together. Each bill is paid in full on its due date.</span></span></label>' +
              '<p class="post-list">' + postLines().map(function (p) { return p.number; }).join("<br>") + "</p>" +
            "</div>"
          : "") +
        '<p class="err" id="setup-lines-err" role="alert" hidden>Select at least one line to set up Auto Pay.</p>' +
        alertBanner()
      : '<div class="field"><span class="f-label">Line</span><span class="ro-line" style="display:block;margin:4px 0 0">' + LINE + "</span></div>" +
        apFields("setup1", state.apAmount);
    return (
      '<div class="card flow">' +
        '<div class="flow-head"><h2>Set Up Auto Pay</h2><p>Update your Auto Pay settings for the line(s) below.</p></div>' +
        cardForm(false) +
        linesBlock +
        consent("setup-consent", "I provide consent to Freedom Mobile to save this card for future payments and to automatically charge this card for all the lines that I setup for Auto Pay.") +
        '<hr class="rule">' + billingDetails() +
        '<div class="btn-stack"><button class="btn" type="button" data-action="setup-confirm">Confirm</button><a class="btn btn-outline" href="#/billing">Cancel</a></div>' +
      "</div>"
    );
  }

  function firstPaymentBanner(l) {
    return alertBanner(
      "Your first Auto Pay payment of <b>" + money(l.apAmount) + "</b> (plus taxes)" + (state.multi ? " for <b>" + l.number + "</b>" : "") +
      " will be withdrawn on <b>" + l.plan.term.nextPayment + "</b>, 2 days before your renewal date.",
      "New: first payment date banner"
    );
  }

  function viewApSuccess() {
    var on = lines().filter(function (l) { return l.ap; });
    return (
      '<div class="card flow">' +
        '<div class="flow-head"><h2>Setup Auto Pay</h2></div>' + bigCheck +
        '<p class="done-title">Thank You</p><p class="done-sub">Auto Payment is now enabled.</p>' +
        '<dl class="conf"><div><dt>Confirmation #</dt><dd>31798207</dd></div><div><dt>Credit Card Used</dt><dd>' + CARD + "</dd></div></dl>" +
        '<div style="max-width:420px;margin:0 auto">' + linesTable(lines()) + (state.hybrid ? '<div style="margin-top:18px">' + postTable() + "</div>" : "") + "</div>" +
        '<div style="max-width:420px;margin:22px auto 0">' + on.map(firstPaymentBanner).join("") + "</div>" +
        '<p class="fine">Print this confirmation for your records. You can always come back to <a href="#/autopay/manage">Manage Auto Pay</a> to modify your payment preferences.</p>' +
        '<div class="btn-stack" style="max-width:220px"><a class="btn" href="#/overview">Return to Overview</a></div>' + printBtn() +
      "</div>"
    );
  }

  function cardSection() {
    return (
      '<h3 class="center" style="margin-top:0">Active Credit Card</h3>' +
      '<div class="saved-card"><span class="cc-visa">VISA</span>' + CARD + ' <button class="edit-btn" type="button">Edit ' + pencil + "</button></div>" +
      '<hr class="rule" style="margin:20px 0">' +
      '<h3 class="center" style="margin-top:0">Your Phone Lines</h3><p class="lead center">' + (state.multi ? "Update your Auto Pay settings for your prepaid line(s) below" : "Update or remove your prepaid lines below") + "</p>"
    );
  }

  function viewApManage() {
    if (!anyAp()) return viewApSetup();
    var flash = "";
    if (state.flash === "edited") flash = '<p class="success-msg" role="status">Success! Autopay has been successfully changed.</p>';
    else if (state.flash === "post-on") flash = '<p class="success-msg" role="status">Success! Auto Pay is now on for all your postpaid lines.</p>';
    else if (state.flash && state.flash.indexOf("removed:") === 0) flash = '<p class="success-msg" role="status">Auto Pay has been removed for ' + lineInfo(state.flash.slice(8)).number + ".</p>";
    return (
      '<div class="card flow">' +
        '<div class="flow-head"><h2>Manage Auto Pay</h2><p>Manage your Auto Pay settings below.</p></div>' +
        cardSection() + flash +
        '<div style="margin-top:16px">' + linesTable(lines(), { edit: true }) + "</div>" +
        (state.hybrid ? postSection() : "") +
        '<hr class="rule" style="margin:20px 0">' +
        '<h3 class="center" style="margin-top:0">' + (state.hybrid ? "Disable Auto Pay" : "Remove Card &amp; Disable Auto Pay") + '</h3><p class="lead center">Please note that this change will apply to all lines on your account.</p>' +
        '<div class="btn-stack" style="margin-top:18px"><a class="btn" href="#/autopay/disable">Disable Auto Pay</a><a class="btn btn-outline" href="#/overview">Return to Overview</a></div>' +
      "</div>"
    );
  }

  function postSection() {
    return (
      '<div class="post-section chg" data-note="Hybrid: postpaid lines can’t be edited one by one">' +
        '<p class="lead">' + (state.postAp
          ? "Your postpaid lines are listed below. While Auto Pay is active, payment will automatically be taken from your card for the below lines:"
          : "Auto Pay is off for your postpaid lines. Set it up once for all your postpaid lines.") + "</p>" +
        postTable() +
        '<p class="hint" style="margin:10px 0 0">Postpaid lines can’t be edited one by one. Auto Pay is set up and turned off for all postpaid lines together.</p>' +
        (state.postAp ? "" : '<div class="btn-stack" style="margin-top:16px"><a class="btn btn-outline" href="#/autopay/postpaid">Set Up Auto Pay for Postpaid Lines</a></div>') +
      "</div>"
    );
  }

  function viewApPostpaid() {
    if (!state.hybrid || state.postAp) return viewApManage();
    if (!anyAp()) return viewApSetup();
    return (
      '<div class="card flow">' +
        '<div class="flow-head"><h2>Manage Auto Pay</h2><p>Manage your Auto Pay settings below.</p></div>' +
        cardSection() +
        '<p class="lead chg" data-note="Hybrid: postpaid lines set up together">Auto Pay will be turned on for all your postpaid lines. Each bill is paid in full from your saved card on its due date.</p>' +
        postTable() +
        '<div style="margin-top:18px">' +
        consent("post-consent", "I provide consent to Freedom Mobile to automatically charge my saved credit card for all the lines that I setup for Auto Pay.") +
        "</div>" +
        '<div class="btn-stack" style="margin-top:20px"><button class="btn" type="button" data-action="post-setup">Confirm</button><a class="btn btn-outline" href="#/autopay/manage">Cancel</a></div>' +
      "</div>"
    );
  }

  function viewApEdit() {
    if (!anyAp()) return viewApSetup();
    var l = lineInfo(state.multi ? state.editLine : "1");
    var removeBtn = !l.ap
      ? '<a class="btn btn-outline" href="#/autopay/manage">Cancel</a>'
      : state.multi
        ? '<button class="btn btn-outline" type="button" data-action="remove-line">Remove Autopay</button>'
        : '<a class="btn btn-outline" href="#/autopay/disable">Remove Autopay</a>';
    return (
      '<div class="card flow">' +
        '<div class="flow-head"><h2>Manage Auto Pay</h2><p>Manage your Auto Pay settings below.</p></div>' +
        cardSection() +
        '<div class="edit-head">' + statusTable([l]) +
          '<a class="edit-btn" href="#/autopay/manage">Cancel ' + closeX + "</a></div>" +
        (l.ap ? "" : '<p class="lead chg" data-note="Multi-line: add a line to Auto Pay">Auto Pay is off for this line. Confirm the amount below to add it to Auto Pay with your saved card.</p>') +
        apFields("edit", l.ap ? l.apAmount : l.plan.price, l.plan) +
        consent("edit-consent", "I provide consent to Freedom Mobile to automatically charge my saved credit card with the amount above on the scheduled payment date.") +
        '<div class="btn-stack" style="margin-top:20px"><button class="btn" type="button" data-action="edit-save">Save Changes</button>' + removeBtn + "</div>" +
      "</div>"
    );
  }

  function viewApDisable() {
    if (!anyAp()) return viewApSetup();
    return (
      '<div class="card flow">' +
        '<div class="flow-head"><h2>Manage Auto Pay</h2></div>' +
        '<h3 class="center" style="margin-top:0">Disable Auto Pay</h3>' +
        '<p class="lead center">You will receive a text or email before your renewal date. Please top up by <b>' + TERM.renewal + "</b> to keep your services active.</p>" +
        alertBanner("Auto Pay will be disabled for all lines listed on this account.", "New: applies to all lines") +
        alertBanner("Disabling Auto Pay will remove your $5/mo. Digital Discount.", "New: Digital Discount warning", true) +
        consent("disable-consent", "By disabling Auto Pay, I accept that I will be responsible for paying for my services before the due date to ensure they stay active.") +
        '<div class="btn-stack" style="margin-top:20px"><button class="btn" type="button" data-action="disable-confirm">Disable Auto Pay</button><a class="btn btn-outline" href="#/autopay/manage">Cancel</a></div>' +
      "</div>"
    );
  }

  function viewApDisabled() {
    return (
      '<div class="card flow">' +
        '<div class="flow-head"><h2>Manage Auto Payment</h2></div>' + bigCheck +
        '<p class="done-title">You’re All Set!</p><p class="done-sub">Auto payment is now disabled.</p>' +
        '<dl class="conf"><div><dt>Confirmation #</dt><dd>31798213</dd></div></dl>' +
        '<div style="max-width:340px;margin:14px auto 0">' + statusTable(lines(), false) + (state.hybrid ? '<div style="margin-top:14px">' + statusTable(postLines(), false, "Postpaid Line(s)") + "</div>" : "") + "</div>" +
        '<p class="fine">Print this confirmation for your records. You can always reactivate Auto Pay from the Overview or Billing page.</p>' +
        '<div class="btn-stack" style="max-width:220px"><a class="btn" href="#/overview">Return to Overview</a></div>' + printBtn() +
      "</div>"
    );
  }

  /* ---------- Top Up flow ---------- */
  function tuLine() { return lineInfo(state.multi && EXTRA_LINES[state.topupLine] ? state.topupLine : "1"); }

  function topupDefaults(withAp, amount) {
    return { amount: amount || null, setupAp: !!withAp, apAmount: tuLine().plan.price };
  }

  var caret2 = '<svg class="cselect-caret" viewBox="0 0 16 24" fill="none" stroke="#db5c05" stroke-width="1.6" aria-hidden="true"><polyline points="3 9 8 4 13 9"/><polyline points="3 15 8 20 13 15"/></svg>';

  function lineSelect() {
    var opts = [["", "Choose a Line"]].concat(lines().map(function (l) { return [l.id, l.number]; }));
    var current = state.topupLine || "";
    var label = "Choose a Line";
    opts.forEach(function (o) { if (o[0] === current) label = o[1]; });
    return (
      '<div class="cselect" id="tu-line-field">' +
        '<button class="cselect-btn" type="button" id="tu-line-btn" data-action="line-toggle" aria-haspopup="listbox" aria-expanded="false" aria-controls="tu-line-list" aria-label="Phone number">' +
          "<span>" + label + "</span>" + caret2 + "</button>" +
        '<ul class="cselect-list" id="tu-line-list" role="listbox" aria-label="Choose a Line" hidden>' +
          opts.map(function (o) {
            return '<li role="option" tabindex="0" data-action="line-pick" data-line="' + o[0] + '" aria-selected="' + (o[0] === current) + '">' + o[1] + "</li>";
          }).join("") +
        "</ul>" +
      "</div>" +
      '<p class="err" id="tu-line-err" role="alert" hidden>Please choose a line.</p>'
    );
  }

  function toggleLineList(open) {
    var list = document.getElementById("tu-line-list");
    if (!list) return;
    list.hidden = !open;
    document.getElementById("tu-line-btn").setAttribute("aria-expanded", String(open));
    document.getElementById("tu-line-field").classList.toggle("is-open", open);
    if (open) (list.querySelector("[aria-selected=true]") || list.firstChild).focus();
  }

  function viewTopup() {
    return (
      '<div class="card flow">' +
        '<div class="flow-head"><h2>Top Up Now</h2><p>Paying online is the fastest way to pay your bill. Just choose your phone number, how you’d like to pay, and hit “Continue”.</p></div>' +
        "<h3>Phone number</h3>" +
        lineSelect() +
        '<hr class="rule">' +
        "<h3>Payment Method</h3><p class=\"lead\">Choose how you would like to pay</p>" +
        '<label class="check compact" style="margin-bottom:10px"><input type="radio" name="tu-method" checked style="border-radius:3px"><span>Credit Card</span></label>' +
        '<label class="check compact"><input type="radio" name="tu-method" style="border-radius:3px"><span>Top Up Code</span></label>' +
        '<div class="btn-stack"><button class="btn" type="button" data-action="topup-continue">Continue</button><a class="btn btn-outline" href="#/overview">Cancel</a></div>' +
      "</div>"
    );
  }

  function viewTopupPay() {
    var L = tuLine();
    var p = L.plan;
    var T = p.term;
    var savedCard = anyAp();
    var payBlock = savedCard
      ? "<h3 style=\"text-transform:uppercase;margin-top:0\">Pay by credit card</h3>" +
        '<label class="check compact" style="margin:14px 0"><input type="radio" name="tu-card" checked><span><span class="cc-visa">VISA</span> <b>' + CARD + "</b></span></label>" +
        '<label class="check compact"><input type="radio" name="tu-card"><span>Pay With Another Credit Card</span></label><hr class="rule">'
      : cardForm(false) +
        '<label class="check"><input type="checkbox" id="tu-save"><span>Save this credit card for future payments. This will replace your currently saved credit card.</span></label><hr class="rule">' +
        billingDetails() + '<hr class="rule">';
    var apBlock = L.ap
      ? '<div class="ap-on-note chg" data-note="New: Auto Pay summary instead of setup">' + help("Auto Pay").replace(">?<", ">i<") +
        "<span>Auto Pay is on. <b>" + money(L.apAmount) + "</b> will be withdrawn on <b>" + T.nextPayment + "</b> for your plan renewal. <a href=\"#/autopay/manage\">Manage Auto Pay</a></span></div>"
      : '<div class="optional-box chg" data-note="Updated: plan-term amount, no date picker">' +
          "<h4>Optional: Set up Auto Pay " + help("Auto Pay pays your plan renewal automatically.") + "</h4>" +
          '<p class="lead">To activate Auto Pay, confirm the amount below and check the box.</p>' +
          apFields("tuap", state.topup.apAmount, p) +
          '<label class="check"><input type="checkbox" id="tu-ap"' + (state.topup.setupAp ? " checked" : "") + "><span>I provide consent to Freedom Mobile to save this card for future payments and to automatically charge this card for all the lines that I setup for auto pay.</span></label>" +
        "</div>";
    return (
      '<div class="card flow">' +
        '<div class="flow-head"><h2>Top Up Now</h2><p>Topping up for ' + L.number + "</p></div>" +
        payBlock +
        "<h3>Payment Amount</h3>" +
        '<p style="margin:0;font-size:12.5px;line-height:1.7"><b>Payment Due Date:</b> ' + T.renewal + " " + help("Your plan renewal date.") +
          "<br><b>Available Balance:</b> $0.00 " + help("Funds already on your account.") +
          "<br><b>Top-up Amount:</b> " + money(p.price) + " " + help("Your plan price.") + "</p>" +
        '<p style="font-size:12.5px;margin:10px 0 18px">Choose an amount between $' + TOPUP_MIN + " and $" + TOPUP_MAX + ". You are still required to pay the full amount due by " + T.renewal + "</p>" +
        '<label class="field" id="tu-amount-field" style="max-width:50%"><span class="f-label">Amount (before taxes)</span><span class="money"><span>$</span><input id="tu-amount" inputmode="decimal" value="' + (state.topup.amount ? state.topup.amount.toFixed(2) : "") + '"></span></label>' +
        '<p class="err" id="tu-amount-err" role="alert" hidden></p>' +
        apBlock +
        '<div class="btn-stack"><button class="btn" type="button" data-action="topup-pay">Confirm And Pay Now</button><a class="btn btn-outline" href="#/overview">Cancel</a></div>' +
      "</div>"
    );
  }

  function amountsList(t) {
    var x = taxes(t.amount);
    return '<dl class="sum"><div><dt>Top Up Amount:</dt><dd>' + money(t.amount) + "</dd></div><div><dt>PST:</dt><dd>" + money(x.pst) + "</dd></div><div><dt>GST:</dt><dd>" + money(x.gst) + "</dd></div><div><dt>Total Tax:</dt><dd>" + money(x.tax) + "</dd></div><div><dt>Total:</dt><dd>" + money(x.total) + "</dd></div></dl>";
  }

  function viewTopupReview() {
    var t = state.topup;
    var L = tuLine();
    var p = L.plan;
    var apSection = t.setupAp
      ? '<hr class="rule"><div class="chg" data-note="Version with Auto Pay setup (Figma comment)">' +
          '<h3 class="center" style="margin-top:0">Auto Pay</h3><p class="review-lead" style="margin-bottom:14px">Auto Pay will be activated with the details below.</p>' +
          '<dl class="sum spaced"><div><dt>' + p.amountLabel + " (before taxes):</dt><dd>" + money(t.apAmount) + "</dd></div><div><dt>Payment frequency:</dt><dd>" + p.freq + "</dd></div><div><dt>Renewal date:</dt><dd>" + p.term.renewal + "</dd></div><div><dt>Next scheduled payment:</dt><dd>" + p.term.nextPayment + "</dd></div></dl>" +
          '<div style="max-width:420px;margin:18px auto 0">' + alertBanner() + "</div>" +
        "</div>"
      : "";
    return (
      '<div class="card flow">' +
        '<div class="flow-head"><h2>Top Up Now</h2><p>Topping up for ' + L.number + "</p></div>" +
        '<p class="review-lead">Please confirm the phone number, credit card, and amount before submitting your payment.</p>' +
        '<div class="saved-card"><span class="cc-visa">VISA</span>' + CARD + "</div>" +
        amountsList(t) + apSection +
        '<div class="btn-stack"><button class="btn" type="button" data-action="topup-confirm">Confirm</button><a class="btn btn-outline" href="#/topup/pay">Back</a></div>' +
      "</div>"
    );
  }

  function viewTopupSuccess() {
    var t = state.topup;
    var L = tuLine();
    var shown = { id: L.id, number: L.number, plan: L.plan, ap: true, apAmount: t.apAmount };
    var apDone = t.setupAp
      ? '<p class="inline-done">' + smallCheck + "Auto Pay is now active!</p>" +
        '<dl class="conf"><div><dt>Confirmation #</dt><dd>31798215</dd></div><div><dt>Credit Card Used</dt><dd>' + CARD + "</dd></div></dl>" +
        '<div style="max-width:420px;margin:0 auto">' + linesTable([shown]) + "</div>"
      : "";
    return (
      '<div class="card flow">' +
        '<div class="flow-head"><h2>Top Up Now</h2><p>Topping up for ' + L.number + "</p></div>" +
        '<p class="inline-done" style="margin-top:0">' + smallCheck + "Thank You For Your Payment</p>" +
        '<dl class="conf" style="margin-bottom:16px"><div><dt>Confirmation #</dt><dd>31798214</dd></div></dl>' +
        amountsList(t) + apDone +
        '<p class="fine">Print this page or view and download your bills form the billing section of the Overview page.</p>' +
        '<div class="btn-stack" style="max-width:220px"><a class="btn" href="#/overview">Return to Overview</a></div>' + printBtn() +
      "</div>"
    );
  }

  /* ---------- Actions ---------- */
  var actions = {
    print: function () { window.print(); },
    "line-toggle": function () { toggleLineList(document.getElementById("tu-line-list").hidden); },
    "line-pick": function (el) {
      state.topupLine = el.getAttribute("data-line");
      document.querySelector("#tu-line-btn span").textContent = el.textContent;
      document.querySelectorAll("#tu-line-list li").forEach(function (li) { li.setAttribute("aria-selected", String(li === el)); });
      if (state.topupLine) { document.getElementById("tu-line-err").hidden = true; document.getElementById("tu-line-field").classList.remove("has-error"); }
      toggleLineList(false);
      document.getElementById("tu-line-btn").focus();
    },
    "topup-continue": function () {
      var ok = !!state.topupLine;
      document.getElementById("tu-line-err").hidden = ok;
      document.getElementById("tu-line-field").classList.toggle("has-error", !ok);
      if (!ok) { document.getElementById("tu-line-btn").focus(); return; }
      state.topup = topupDefaults(false);
      go("/topup/pay");
    },
    "setup-confirm": function () {
      var chosen = lines().filter(function (l) { return !state.multi || document.getElementById("setup-use-" + l.id).checked; });
      var post = state.hybrid && document.getElementById("setup-use-post").checked;
      if (state.multi) document.getElementById("setup-lines-err").hidden = chosen.length > 0 || post;
      var amounts = {};
      var bad = !chosen.length && !post;
      chosen.forEach(function (l) {
        var a = validateApAmount("setup" + l.id, l.plan);
        if (a === null) bad = true;
        amounts[l.id] = a;
      });
      var ok = validateConsent("setup-consent");
      if (bad || !ok) return;
      chosen.forEach(function (l) { setLineAp(l.id, true, amounts[l.id]); });
      if (post) state.postAp = true;
      go("/autopay/success");
    },
    "post-setup": function () {
      if (!validateConsent("post-consent")) return;
      state.postAp = true;
      state.flash = "post-on";
      go("/autopay/manage");
    },
    "edit-line": function (el) {
      state.editLine = el.getAttribute("data-line");
      go("/autopay/edit");
    },
    "edit-save": function () {
      var l = lineInfo(state.multi ? state.editLine : "1");
      var amt = validateApAmount("edit", l.plan);
      var ok = validateConsent("edit-consent");
      if (amt === null || !ok) return;
      setLineAp(l.id, true, amt);
      state.flash = "edited";
      go("/autopay/manage");
    },
    "remove-line": function () {
      var id = state.editLine;
      setLineAp(id, false);
      if (!anyAp()) { go("/autopay/disabled"); return; }
      state.flash = "removed:" + id;
      go("/autopay/manage");
    },
    "disable-confirm": function () {
      if (!validateConsent("disable-consent")) return;
      lines().forEach(function (l) { setLineAp(l.id, false); });
      state.postAp = false;
      go("/autopay/disabled");
    },
    "topup-pay": function () {
      var L = tuLine();
      var input = document.getElementById("tu-amount");
      var err = document.getElementById("tu-amount-err");
      var v = parseMoney(input.value);
      var msg = v === null || v < TOPUP_MIN || v > TOPUP_MAX ? "Choose an amount between $" + TOPUP_MIN + " and $" + TOPUP_MAX + "." : "";
      err.textContent = msg; err.hidden = !msg;
      document.getElementById("tu-amount-field").classList.toggle("has-error", !!msg);
      var apBox = document.getElementById("tu-ap");
      var setupAp = !!(apBox && apBox.checked);
      var apAmt = state.topup.apAmount;
      if (setupAp) {
        apAmt = validateApAmount("tuap", L.plan);
        if (apAmt === null) return;
      }
      if (msg) { input.focus(); return; }
      state.topup = { amount: v, setupAp: setupAp, apAmount: apAmt };
      go("/topup/review");
    },
    "topup-confirm": function () {
      if (state.topup.setupAp) setLineAp(tuLine().id, true, state.topup.apAmount);
      go("/topup/success");
    }
  };

  /* ---------- Router ---------- */
  var ROUTES = {
    "/overview": { tab: "overview", view: viewOverview },
    "/usage": { tab: "usage", view: viewUsage },
    "/billing": { tab: "billing", view: viewBilling },
    "/autopay/setup": { tab: "billing", view: viewApSetup },
    "/autopay/success": { tab: "billing", view: viewApSuccess },
    "/autopay/manage": { tab: "billing", view: viewApManage },
    "/autopay/edit": { tab: "billing", view: viewApEdit },
    "/autopay/postpaid": { tab: "billing", view: viewApPostpaid },
    "/autopay/disable": { tab: "billing", view: viewApDisable },
    "/autopay/disabled": { tab: "billing", view: viewApDisabled },
    "/topup": { tab: "overview", view: viewTopup },
    "/topup/pay": { tab: "overview", view: viewTopupPay },
    "/topup/review": { tab: "overview", view: viewTopupReview },
    "/topup/review-ap": { tab: "overview", view: viewTopupReview, ap: true },
    "/topup/success": { tab: "overview", view: viewTopupSuccess },
    "/topup/success-ap": { tab: "overview", view: viewTopupSuccess, ap: true }
  };

  var app = document.getElementById("app");
  var lastPath = null;

  function go(path) {
    if (location.hash === "#" + path) render(); else location.hash = path;
  }

  function render() {
    var path = location.hash.replace(/^#/, "") || "/overview";
    var route = ROUTES[path] || ROUTES["/overview"];
    if (path.indexOf("/topup/") === 0 && path !== "/topup/pay" && (!state.topup || !state.topup.amount || route.ap !== undefined)) {
      state.topup = topupDefaults(route.ap && !state.ap, 10);
    }
    if (path === "/topup/pay" && !state.topup) state.topup = topupDefaults(false);
    if (path === "/topup") state.topup = topupDefaults(false);
    if (path === "/topup" && (lastPath || "").indexOf("/topup") !== 0) state.topupLine = "";
    app.innerHTML = route.view();
    if (path !== "/autopay/manage") state.flash = null;
    document.querySelectorAll("#tabs a").forEach(function (a) {
      var on = a.getAttribute("data-tab") === route.tab;
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    renderSectionMenu(route.tab);
    syncControls();
    if (lastPath !== path) { window.scrollTo(0, 0); app.focus({ preventScroll: true }); }
    lastPath = path;
  }

  var sectionBtn = document.getElementById("m-section-btn");
  var sectionMenu = document.getElementById("m-section-menu");

  function renderSectionMenu(activeTab) {
    var html = "";
    document.querySelectorAll("#tabs a").forEach(function (a) {
      var on = a.getAttribute("data-tab") === activeTab;
      if (on) document.getElementById("m-section-label").textContent = a.textContent;
      html += '<a href="' + a.getAttribute("href") + '"' + (on ? ' class="is-active" aria-current="page"' : "") + ">" + a.innerHTML + "</a>";
    });
    sectionMenu.innerHTML = html;
    toggleSectionMenu(false);
  }

  function toggleSectionMenu(open) {
    sectionMenu.hidden = !open;
    sectionBtn.setAttribute("aria-expanded", String(open));
  }

  /* ---------- Prototype controls ---------- */
  function syncControls() {
    document.querySelectorAll("[data-ap]").forEach(function (b) { b.setAttribute("aria-checked", String((b.getAttribute("data-ap") === "on") === state.ap)); });
    document.body.classList.toggle("is-mobile", state.device === "mobile");
    document.querySelectorAll("[data-device]").forEach(function (b) { b.setAttribute("aria-checked", String(b.getAttribute("data-device") === state.device)); });
    var q = new URLSearchParams();
    q.set("ap", state.ap ? "on" : "off");
    q.set("plan", state.plan);
    var acct = state.hybrid ? "hybrid" : state.multi ? "multi" : "single";
    if (acct !== "single") q.set("lines", acct);
    document.querySelectorAll("[data-lines]").forEach(function (b) { b.setAttribute("aria-checked", String(b.getAttribute("data-lines") === acct)); });
    document.querySelectorAll("[data-plan]").forEach(function (b) { b.setAttribute("aria-checked", String(b.getAttribute("data-plan") === state.plan)); });
    if (state.device === "mobile") q.set("view", "mobile");
    if (document.body.classList.contains("show-changes")) q.set("changes", "1");
    history.replaceState(null, "", location.pathname + "?" + q.toString() + location.hash);
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-action]");
    if (a && actions[a.getAttribute("data-action")]) { e.preventDefault(); actions[a.getAttribute("data-action")](a); return; }
    if (!e.target.closest(".cselect")) toggleLineList(false);
    if (e.target.closest("#m-section-btn")) { toggleSectionMenu(sectionMenu.hidden); return; }
    if (!e.target.closest("#m-section-menu")) toggleSectionMenu(false);
    var dev = e.target.closest("[data-device]");
    if (dev) { state.device = dev.getAttribute("data-device"); syncControls(); window.scrollTo(0, 0); return; }
    var ln = e.target.closest("[data-lines]");
    if (ln) {
      state.multi = ln.getAttribute("data-lines") !== "single";
      state.hybrid = ln.getAttribute("data-lines") === "hybrid";
      resetExtraLines();
      state.editLine = "1"; state.topupLine = ""; state.topup = null; state.flash = null;
      render(); return;
    }
    var pl = e.target.closest("[data-plan]");
    if (pl) {
      state.plan = pl.getAttribute("data-plan");
      TERM = plan().term;
      state.apAmount = plan().price; state.topup = null;
      render(); return;
    }
    var ap = e.target.closest("[data-ap]");
    if (ap) {
      state.ap = ap.getAttribute("data-ap") === "on";
      state.apAmount = plan().price; state.topup = null;
      resetExtraLines();
      render(); return;
    }
  });

  var showChanges = document.getElementById("show-changes");
  showChanges.checked = params.get("changes") === "1";
  document.body.classList.toggle("show-changes", showChanges.checked);
  showChanges.addEventListener("change", function () { document.body.classList.toggle("show-changes", showChanges.checked); syncControls(); });

  document.addEventListener("keydown", function (e) {
    var li = e.target.closest && e.target.closest("#tu-line-list li");
    if (e.key === "Escape" && document.getElementById("tu-line-list") && !document.getElementById("tu-line-list").hidden) { toggleLineList(false); document.getElementById("tu-line-btn").focus(); return; }
    if (!li) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); actions["line-pick"](li); }
    else if (e.key === "ArrowDown" && li.nextElementSibling) { e.preventDefault(); li.nextElementSibling.focus(); }
    else if (e.key === "ArrowUp" && li.previousElementSibling) { e.preventDefault(); li.previousElementSibling.focus(); }
  });

  window.addEventListener("hashchange", render);
  render();
})();
