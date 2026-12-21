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
   - Consent / disable copy says "once a year" instead of "every month".
   - Overview, Billing Details, Manage Auto Pay and confirmations show the amount **per year** and the
     system-set withdrawal date (Billing matches the new "Auto Pay ON" Figma screen:
     "Auto Pay enabled. Payment will be withdrawn …").
   - After a plan change, the Auto Pay amount is raised to the new plan price and Manage Auto Pay
     explains it.
2. **One data allotment per term**
   - Overview + Usage Details show only the active plan's allotment (e.g. 20GB used / 40GB total
     after a 20GB → 40GB change) in "Freedom Nationwide + US + Mexico", plus a "Roam Beyond Data" card.
   - One shared "Your Data" header shows "All data resets on <renewal date>" once for all data cards
     (Figma comment), instead of repeating it per card.
   - After a plan change, a note in the first card explains that data used on the previous plan
     counts toward the new total.
3. **Top Up Review** has two versions (Figma comment): with and without Auto Pay setup.

## Prototype controls

Top bar: Auto Pay Off/On, Plan 20GB / Changed 20GB → 40GB, View Desktop/Mobile (mobile follows the Freedom mobile web pattern: hamburger header, blue section
 dropdown instead of tabs, full-width buttons, stacked tables, accordion footer), **Highlight changes** (dashed outline +
label on every new or changed element). State is in the URL: `?ap=on|off&plan=p20|change&view=mobile&changes=1` (phones under 600px open in Mobile by default).

Routes: `#/overview`, `#/usage`, `#/billing`, `#/autopay/setup|success|manage|edit|disable|disabled`,
`#/topup`, `#/topup/pay`, `#/topup/review`, `#/topup/review-ap`, `#/topup/success`, `#/topup/success-ap`.

## Sample data and assumptions (to verify)

- Term: activated Jan. 15, 2026, renews Jan. 15, 2027, Auto Pay withdrawal Jan. 13, 2027.
- 40GB BTY price ($199/year) is a placeholder.
- A mid-term plan change keeps the same renewal date and the same yearly allotment counter.
- No maximum Auto Pay amount is enforced (Top Up keeps its $5–$200 range).
- Taxes in Top Up use PST 7% + GST 5% (matches the existing $10.00 → $11.20 screens).

## Files

- `index.html` — shell (prototype bar, Freedom header, account tabs, footer)
- `assets/app.css` — styles matching the existing My Account screens
- `assets/app.js` — state, views, validation, hash router
- `assets/fonts/` — Ambra Sans trial (CC BY-NC, digits fall back to system font; licence needed for production)
