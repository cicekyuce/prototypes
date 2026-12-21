# Prepaid By The Year Plan Fixes — My Account Web

Interactive prototype for the By-the-Year (BTY) plan fixes in Freedom My Account (web).
Source designs: Figma "By-The-Year Plan Fixes" (existing screens, comments, alert banner, BRD note).
SingleView is out of scope.

## What changes

1. **Auto Pay follows the plan term, not the month**
   - Amount field is **Yearly Amount (before taxes)**, auto-filled with the plan price and editable
     (Set Up Auto Pay, Manage Auto Pay > Edit, Top Up > Optional: Set up Auto Pay).
   - Customers **can no longer pick an Auto Pay date**. The monthly "Nth of the month" picker is
     replaced by read-only **Payment frequency: Once a year**, **Renewal date** and
     **Next scheduled payment** (2 days before renewal, previous business day if weekend/holiday).
   - The yellow withdrawal-rule banner (Figma `Alert-desktop`) shows wherever the customer reviews
     Auto Pay details: Set Up, Edit, Top Up optional setup, Top Up Review (with Auto Pay).
   - BRD: an amount below the plan price blocks setup with an inline error; an amount equal or above
     is saved and applied to the next renewal.
   - Consent box copy is plan-agnostic (no "yearly" / "monthly"), so it works for all plans.
   - Overview, Billing Details, Manage Auto Pay and confirmations show the amount **per year** and the
     system-set withdrawal date (Billing matches the new "Auto Pay ON" Figma screen:
     "Auto Pay enabled. Payment will be withdrawn …").
2. **Data display**
   - Overview + Usage Details show the active plan's allotment in "Freedom Nationwide + US + Mexico",
     plus a "Roam Beyond Data" card. Each card shows "Data resets on <renewal date>" (Figma comment).
   - No special treatment for rate plan changes: after a change, the cards simply show the updated
     plan information (the duplicate-entitlement fix is back end).
3. **Top Up Review** has two versions (Figma comment): with and without Auto Pay setup.

## Prototype controls

Top bar: Auto Pay Off/On, View Desktop/Mobile (mobile follows the Freedom mobile web pattern: hamburger header, blue section
 dropdown instead of tabs, full-width buttons, stacked tables, accordion footer), **Highlight changes** (dashed outline +
label on every new or changed element). State is in the URL: `?ap=on|off&view=mobile&changes=1` (phones under 600px open in Mobile by default).

Routes: `#/overview`, `#/usage`, `#/billing`, `#/autopay/setup|success|manage|edit|disable|disabled`,
`#/topup`, `#/topup/pay`, `#/topup/review`, `#/topup/review-ap`, `#/topup/success`, `#/topup/success-ap`.

## Sample data and assumptions (to verify)

- Term: activated Jan. 15, 2026, renews Jan. 15, 2027, Auto Pay withdrawal Jan. 13, 2027.
- Plan: By The Year 5G+ Nationwide 20GB, $129/year, 8GB used.
- No maximum Auto Pay amount is enforced (Top Up keeps its $5–$200 range).
- Taxes in Top Up use PST 7% + GST 5% (matches the existing $10.00 → $11.20 screens).

## Files

- `index.html` — shell (prototype bar, Freedom header, account tabs, footer)
- `assets/app.css` — styles matching the existing My Account screens
- `assets/app.js` — state, views, validation, hash router
- `assets/fonts/` — Ambra Sans trial (CC BY-NC, digits fall back to system font; licence needed for production)
