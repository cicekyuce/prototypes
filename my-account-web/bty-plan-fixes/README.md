# Prepaid By The Year Plan Fixes — My Account Web

Interactive prototype for the By-the-Year (BTY) plan fixes in Freedom My Account (web).
Source designs: Figma "By-The-Year Plan Fixes" (existing screens, comments, alert banner, BRD note).
SingleView is out of scope.

A **Plan** toggle shows the same Auto Pay setup for three prepaid plan types:

| Plan | Example | Auto Pay amount / frequency | Data resets |
|---|---|---|---|
| Yearly | By The Year 5G+ Nationwide 20GB ($129/year) | Yearly Amount, once a year | At yearly renewal |
| 6 Month | 6 Month 5G+ Canada-U.S. 15GB per month ($150/6 months) | 6-Month Amount, every 6 months | Every month (15GB), separate from the 6-month Auto Pay |
| Monthly | Total Freedom 125GB + Roam Beyond 5GB ($65/mo.) | Monthly Amount, once a month | At monthly renewal |

An **Account** toggle switches between Single line prepaid, Multi-line prepaid and Hybrid
(prepaid + postpaid) accounts. Multi-line adds
(604) 210-0587 on the 6 Month plan with Auto Pay **OFF** and (604) 210-0612 on the Monthly plan
with Auto Pay **ON**. In multi-line, the Auto Pay toggle On = this default scenario, Off = every line off.

- Manage Auto Pay lists every line, without plan names (Prepaid Line(s) / Auto Pay ON-OFF / Amount / Frequency /
  Next payment) with an **Edit** link per line. Editing an OFF line adds it to Auto Pay with the
  saved card; Remove Autopay on one line only removes that line.
- Set Up Auto Pay shows one block per line ("Line" + number, then amount, frequency and dates from
  that line's plan; no checkbox or plan name) and one withdrawal banner. All listed lines are set up.
- Confirmations list every line; the Set Up confirmation shows a first-payment banner per line.
- Top Up lets you choose either line; the optional Auto Pay box uses the chosen line's plan.

Hybrid = the multi-line prepaid lines plus 3 postpaid lines ((604) 210-0745, -0790, -0833; sample bills
$85 / $70 / $55, monthly, due Jan. 5, 2027):

- Postpaid lines use the same table (Postpaid Line(s) / Auto Pay / Amount / Frequency / Next payment)
  with **no Edit per line**: Auto Pay is set up and turned off for all postpaid lines together.
- Set Up Auto Pay lists the postpaid lines under "Postpaid Lines" (no checkbox). If prepaid lines already use Auto Pay,
  Manage Auto Pay offers "Set Up Auto Pay for Postpaid Lines" (one consent, all lines).
- **Disable Auto Pay** turns off every line on the account (prepaid and postpaid).
- Top Up only lists prepaid lines.

## What changes

1. **Auto Pay follows the plan term**
   - Amount field is labelled by term (**Yearly / 6-Month / Monthly Amount (before taxes)**), auto-filled with the plan price and editable
     (Set Up Auto Pay, Manage Auto Pay > Edit, Top Up > Optional: Set up Auto Pay).
   - Customers **can no longer pick an Auto Pay date**. The monthly "Nth of the month" picker is
     replaced by read-only **Payment frequency** (Once a year / Every 6 months / Once a month), **Renewal date** and
     **Next scheduled payment** (2 days before renewal, previous business day if weekend/holiday).
   - The yellow withdrawal-rule banner (Figma `Alert-desktop`) shows wherever the customer reviews
     Auto Pay details: Set Up, Edit, Top Up optional setup, Top Up Review (with Auto Pay).
   - BRD: an amount below the plan price blocks setup with an inline error; an amount equal or above
     is saved and applied to the next renewal.
   - Consent box copy is plan-agnostic (no "yearly" / "monthly"), so it works for all plans.
   - Overview, Billing Details, Manage Auto Pay and confirmations show the amount **per plan term** and the
     system-set withdrawal date (Billing matches the new "Auto Pay ON" Figma screen:
     "Auto Pay enabled. Payment will be withdrawn …").
2. **Data display**
   - Overview + Usage Details show the active plan's allotment in "Freedom Nationwide + US + Mexico",
     plus a "Roam Beyond Data" card. Each card shows "Data resets on <renewal date>" (Figma comment).
   - No special treatment for rate plan changes: after a change, the cards simply show the updated
     plan information (the duplicate-entitlement fix is back end).
3. **Top Up Review** has two versions (Figma comment): with and without Auto Pay setup.

## Prototype controls

Top bar: Auto Pay Off/On, Plan Yearly/6 Month/Monthly, Account Single line prepaid/Multi-line prepaid/Hybrid, View Desktop/Mobile (mobile follows the Freedom mobile web pattern: hamburger header, blue section
 dropdown instead of tabs, full-width buttons, stacked tables, accordion footer), **Highlight changes** (dashed outline +
label on every new or changed element). State is in the URL: `?ap=on|off&plan=yearly|sixmonth|monthly&lines=multi|hybrid&view=mobile&changes=1` (phones under 600px open in Mobile by default).

Routes: `#/overview`, `#/usage`, `#/billing`, `#/autopay/setup|success|manage|edit|disable|disabled`,
`#/topup`, `#/topup/pay`, `#/topup/review`, `#/topup/review-ap`, `#/topup/success`, `#/topup/success-ap`.

## Sample data and assumptions (to verify)

- Yearly: activated Jan. 15, 2026, renews Jan. 15, 2027, Auto Pay withdrawal Jan. 13, 2027, 8GB of 20GB used.
- 6 Month: activated Oct. 15, 2026, renews Apr. 15, 2027, Auto Pay withdrawal Apr. 13, 2027; 6GB of 15GB used, data resets Jan. 15, 2027. No Roam Beyond card.
- Monthly: activated Sep. 15, 2026, renews Jan. 15, 2027, Auto Pay withdrawal Jan. 13, 2027; 42GB of 125GB + 1GB of 5GB Roam Beyond used.
- 6 Month ($150) and Monthly ($65) prices are placeholders.
- No maximum Auto Pay amount is enforced (Top Up keeps its $5–$200 range).
- Taxes in Top Up use PST 7% + GST 5% (matches the existing $10.00 → $11.20 screens).

## Files

- `index.html` — shell (prototype bar, Freedom header, account tabs, footer)
- `assets/app.css` — styles matching the existing My Account screens
- `assets/app.js` — state, views, validation, hash router
- `assets/fonts/` — Ambra Sans trial (CC BY-NC, digits fall back to system font; licence needed for production)
