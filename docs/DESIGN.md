# AllMart — DESIGN.md

**Version:** 0.1 (Draft for approval)
**Depends on:** PRD.md (functional source of truth). Requirement IDs (FR-x, NFR-x) refer to it.
**Visual reference:** https://stitch.google.com/projects/11181724663278965644

> **How to use this document (for the coding agent)**
>
> - This is the single source of truth for visual design and UX. Build from the tokens and components here. Do not invent one-off colors, sizes, or patterns.
> - If a needed pattern is missing, compose it from existing components and tokens, then flag it to the owner.
> - Tags: **[ASSUMPTION]** = provisional. **[DECISION NEEDED]** = blocked until the owner approves (Section 1).
> - Conflict rule: PRD.md wins on behavior. This document wins on visual and interaction detail. Where the Stitch design differs from this document, the owner decides which wins (see D-A).

---

## 1. Decisions Requiring Owner Approval

I could not read the Stitch project (it loaded as a login-gated shell), so the visual direction below is **proposed, not extracted** from your designs. Please compare it against Stitch.

| #   | Decision                                                                                     | Proposed default                                                                                                    | Impact if changed                                                                            |
| --- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| D-A | **Brand source:** Is there an existing logo, brand color, or typeface in the Stitch project? | **No existing brand.** Use the palette and type in Sections 4 and 5.                                                | Changing the primary color or typeface means updating tokens only; components stay the same. |
| D-B | **Primary brand color**                                                                      | **Deep teal** (Section 4)                                                                                           | Any replacement must pass the contrast rules in Section 4.3.                                 |
| D-C | **Dark mode**                                                                                | **Not in MVP.** Light theme only.                                                                                   | Adds a second token set and QA for every screen.                                             |
| D-D | **Mobile navigation**                                                                        | **Bottom tab bar** on browsing screens (Section 7.2)                                                                | Top-only navigation is simpler but slower to reach cart and account on phones.               |
| D-E | **Quick "Add to cart" on product cards**                                                     | **No.** Add to cart happens on the product page only.                                                               | Quick-add increases speed but adds out-of-stock, quantity, and error handling to every card. |
| D-F | **Language and direction**                                                                   | **English, left-to-right.** Arabic/RTL rules in Section 13 apply only if the PRD enables Arabic (UAE variant, D11). | RTL adds mirrored layouts and extra QA.                                                      |

---

## 2. Visual Direction and Design Principles

### 2.1 Direction: "Clear shelf"

AllMart should feel like a well-lit, well-organized shop: calm, honest, and fast. **Product photos are the visual hero.** The interface recedes: flat surfaces, thin borders, one confident brand color, and strong typographic hierarchy. Trust comes from clarity (visible prices, stock, delivery, returns), not decoration.

### 2.2 Principles

1. **Product first.** Imagery and price get the most visual weight on every shopping screen.
2. **One obvious next step.** Each screen or card region has at most one primary action.
3. **No surprises on price.** Total cost (item, tax, shipping) is visible before the final step. Never reveal a new charge at the last click.
4. **Plain words.** Say what happened and what to do next. No jargon, no raw error codes.
5. **Consistency over novelty.** The same thing always looks and behaves the same way. Reuse components.
6. **Thumb-friendly.** Mobile is the default design target; desktop adds room, not different logic.
7. **Accessible by default.** Meet WCAG 2.1 AA in every component, not as a later pass.

### 2.3 Explicitly Avoid

- Gradients, glassmorphism, blurred color blobs, glowing effects, neon accents
- Decorative stock illustrations, 3D shapes, and emoji used as icons
- Oversized centered hero banners with large gradient headlines
- Auto-rotating carousels, parallax, scroll-jacking, background videos
- Heavy drop shadows, many different corner radii, many accent colors
- Fake urgency (invented countdown timers, "12 people are viewing this")
- Pop-ups on page load (newsletter, discount, app install)

---

## 3. Design Tokens Overview

All styling comes from named tokens. Components never use raw values.
Categories: **color**, **type**, **space**, **radius**, **border**, **elevation**, **motion**, **breakpoint**, **z-layer**. Values are defined in Sections 4 to 8.

---

## 4. Color

### 4.1 Palette (Light theme)

**Neutrals (warm)**

| Token             | Value   | Use                                                             |
| ----------------- | ------- | --------------------------------------------------------------- |
| `bg-page`         | #FAF8F5 | Page background                                                 |
| `bg-surface`      | #FFFFFF | Cards, inputs, modals, header                                   |
| `bg-subtle`       | #F3F0EB | Image backgrounds, table headers, secondary panels              |
| `border-default`  | #E3DED6 | Card and divider borders                                        |
| `border-strong`   | #8A8379 | Input borders, checkbox/radio outlines (must meet 3:1 on white) |
| `text-primary`    | #1C1A17 | Body and headings                                               |
| `text-muted`      | #5E5850 | Secondary text, captions, helper text                           |
| `text-disabled`   | #8A8379 | Disabled text only (exempt from contrast rule)                  |
| `text-on-primary` | #FFFFFF | Text on primary buttons                                         |

**Brand**

| Token            | Value   | Use                                                    |
| ---------------- | ------- | ------------------------------------------------------ |
| `primary`        | #0B6B63 | Primary buttons, links, selected states, focus accents |
| `primary-hover`  | #095750 | Hover/pressed for primary                              |
| `primary-subtle` | #E3F1EF | Selected row/chip background, light highlights         |

**Semantic**

| Token     | Value   | Subtle background | Use                                                    |
| --------- | ------- | ----------------- | ------------------------------------------------------ |
| `success` | #1F7A3D | #E6F4EA           | Delivered, refunded, saved                             |
| `warning` | #8A5A00 | #FFF4DB           | Low stock, pending payment, return requested           |
| `error`   | #B42318 | #FDECEA           | Validation errors, failed payment, destructive actions |
| `info`    | #1D5F9E | #E6F0FA           | Confirmed, packed, shipped, neutral notices            |
| `deal`    | #B45309 | #FDF0E1           | Discount badge and savings text only                   |

### 4.2 Usage Rules

- **One brand color.** `primary` is for actions and selection only. Do not use it for decoration or large background fills.
- **Price color:** prices use `text-primary`. Discount percentage and savings use `deal`. The struck-through original price uses `text-muted`.
- **Never color alone.** Every status, error, and stock indicator must also have text and/or an icon.
- **Links** are `primary`, underlined inside body text; navigation links may omit underline but must show a clear hover and focus state.
- **Page backgrounds** alternate only between `bg-page` and `bg-surface`. No colored section bands.

### 4.3 Contrast Requirements (WCAG 2.1 AA)

- Body and small text: at least **4.5:1** against its background.
- Large text (24px, or 18.66px bold) and UI component boundaries/icons: at least **3:1**.
- Ratios for the values above were estimated by hand. **Verify every token pair with a contrast checker during implementation**, and adjust the value (not the rule) if one fails.
- Any new color (e.g. an owner-chosen brand color, D-B) must pass the same checks before use.

### 4.4 Order and Return Status Mapping

Badges always show the status text. Color is secondary.

| Status                     | Badge style                         |
| -------------------------- | ----------------------------------- |
| Pending Payment            | warning                             |
| Confirmed, Packed, Shipped | info                                |
| Delivered, Refunded        | success                             |
| Cancelled                  | neutral (`bg-subtle`, `text-muted`) |
| Return Requested           | warning                             |
| Return Approved            | info                                |
| Return Rejected            | error                               |

### 4.5 Stock Indicators

| State                                       | Display                                                                |
| ------------------------------------------- | ---------------------------------------------------------------------- |
| In stock                                    | No badge; optional plain text "In stock"                               |
| Low stock (at or below the admin threshold) | `warning` text with icon: "Only N left"                                |
| Out of stock                                | Neutral badge "Out of stock"; Add to Cart disabled with the same label |

---

## 5. Typography

### 5.1 Typeface

- **Primary family: Noto Sans** (UI, headings, body). Reason: broad language coverage (including Devanagari and Arabic companions) and strong legibility at small sizes. **[ASSUMPTION]** If Stitch uses another typeface, see D-A.
- **Fallback stack:** system UI sans-serif fonts. The layout must not break if the web font fails to load.
- **Numerals:** use tabular (fixed-width) figures in prices, tables, order totals, and quantities so columns align.
- Load at most two weights beyond regular (500 and 700) to protect load time (NFR-1).

### 5.2 Type Scale

| Role                         | Size / line height (mobile) | Size / line height (desktop) | Weight |
| ---------------------------- | --------------------------- | ---------------------------- | ------ |
| Display (home headline only) | 28 / 36                     | 36 / 44                      | 700    |
| H1 (page title)              | 24 / 32                     | 30 / 38                      | 700    |
| H2 (section title)           | 20 / 28                     | 24 / 32                      | 700    |
| H3 (card/group title)        | 16 / 24                     | 18 / 26                      | 700    |
| Body                         | 16 / 24                     | 16 / 24                      | 400    |
| Body small                   | 14 / 20                     | 14 / 20                      | 400    |
| Label (form, button)         | 14 / 20                     | 14 / 20                      | 500    |
| Caption                      | 12 / 16                     | 12 / 16                      | 400    |
| Price (large, product page)  | 24 / 32                     | 28 / 36                      | 700    |
| Price (card, list)           | 16 / 24                     | 16 / 24                      | 700    |

### 5.3 Rules

- Body text is never below 16px on inputs (prevents mobile zoom-on-focus). Caption (12px) is only for non-essential metadata.
- Maximum line length for reading text: about 65 to 75 characters.
- Use sentence case everywhere (headings, buttons, labels). No all-caps except short badges.
- Left-align text. Do not justify. Center only short single-line elements (empty-state headline, confirmation title).
- Product titles clamp to 2 lines in cards, with the full title on the product page.
- One H1 per page.

---

## 6. Spacing, Layout, and Shape

### 6.1 Spacing Scale (4px base)

`space-1` 4 · `space-2` 8 · `space-3` 12 · `space-4` 16 · `space-5` 24 · `space-6` 32 · `space-7` 48 · `space-8` 64

**Usage rules**

- Inside components: space-2 to space-4.
- Between related elements (label to field, title to text): space-1 to space-2.
- Between groups/sections within a page: space-5 to space-7.
- Page edge padding: space-4 (mobile), space-5 (tablet), space-6 (desktop).
- Use only these values. No arbitrary pixel numbers.

### 6.2 Grid and Containers

| Breakpoint | Range           | Columns | Margin | Gutter |
| ---------- | --------------- | ------- | ------ | ------ |
| Mobile     | 0 to 599 px     | 4       | 16     | 16     |
| Tablet     | 600 to 1023 px  | 8       | 24     | 24     |
| Desktop    | 1024 to 1439 px | 12      | 32     | 24     |
| Wide       | 1440 px and up  | 12      | auto   | 24     |

- Content max width: **1280 px**, centered. Text-heavy pages (static pages, forms): **720 px**.
- Minimum supported width: **360 px**. Nothing may require horizontal page scroll (tables scroll inside their own container).

### 6.3 Radius, Borders, Elevation

- **Radius:** `radius-sm` 4 (badges, checkboxes) · `radius-md` 8 (buttons, inputs, cards, modals) · `radius-full` (chips, avatar, count bubble). Use nothing else.
- **Borders:** 1 px `border-default` for cards and dividers; inputs use `border-strong`.
- **Elevation:** surfaces are flat with borders by default. Only three levels exist:
  - `elev-0`: flat (default)
  - `elev-1`: subtle shadow for sticky bars, dropdowns, toasts
  - `elev-2`: stronger shadow for modals and drawers, plus a dimmed backdrop

### 6.4 Z-Layers

Base < sticky header < sticky action bar < dropdown < drawer/modal backdrop < drawer/modal < toast.

### 6.5 Iconography

- One consistent line-icon set, 24 px default (20 px inside compact controls), 1.5 to 2 px stroke, `currentColor`.
- Icons accompany text for important actions; icon-only buttons need an accessible name and a tooltip on desktop.
- Never use emoji as icons.

### 6.6 Imagery

- Product images: **1:1 ratio**, shown with "contain" fit on a `bg-subtle` background so nothing is cropped.
- Lazy-load below the fold; always reserve the image's space to avoid layout shift.
- Alt text = product title (plus view, e.g. "back view") on the product gallery.
- No decorative photography on transactional screens (cart, checkout, account).

---

## 7. Navigation

### 7.1 Customer Header (all breakpoints)

- Contents: logo (links to Home), **search field**, Account, Cart with item-count badge.
- **Desktop:** logo left, wide search in the middle, Account and Cart right. Category links in a second row beneath.
- **Mobile:** top row with menu button, logo, Cart. Search field full-width in a second row. Menu opens a left drawer listing categories and account links.
- Header is sticky on scroll-up and hides on scroll-down on mobile **[ASSUMPTION]** to maximize product space; always sticky on desktop.
- Cart badge shows the count, capped at "99+". It is announced to assistive tech when it changes.

### 7.2 Mobile Bottom Tab Bar (D-D)

- Tabs: **Home, Categories, Cart, Account**. Maximum 4 tabs; each has icon + text label.
- Shown on: Home, listing, search results, cart, account, orders.
- **Hidden on:** product detail (replaced by the sticky Add-to-cart bar), checkout, and login/register, so the primary action is never competing with navigation.
- Active tab uses `primary` color plus a filled icon and bold label (not color alone).

### 7.3 Breadcrumbs

- Shown on listing and product pages on tablet and desktop: Home > Category > Product.
- On mobile, replace with a single "Back to [Category]" link.

### 7.4 Footer

- Required content (PRD FR-40): business/legal details, contact, and links to Terms, Privacy, Returns & Refund Policy, Delivery Information, Contact & Complaints/Grievances.
- Compact on mobile (stacked link groups), multi-column on desktop. Footer links must meet the same contrast and target-size rules as other links.

### 7.5 Admin Navigation

- **Desktop/tablet landscape:** fixed left sidebar (Dashboard, Products, Categories, Orders, Returns, Complaints if present, Settings) with the current section highlighted and a top bar with the admin user menu.
- **Tablet portrait/mobile:** sidebar collapses into a menu button and drawer.
- A clear "View store" link in the admin top bar.

### 7.6 Navigation Rules

- The current location is always indicated (active state + `aria-current`).
- Back behavior must work with the browser back button; no navigation traps.
- After login, return the user to the page they came from (PRD Section 11).

---

## 8. Components

Each component has: purpose, anatomy, variants, states. All interactive components support **default, hover, focus-visible, active/pressed, disabled, and loading** where applicable.

### 8.1 Button

- **Variants:** Primary (filled `primary`), Secondary (outlined, `border-strong`, `text-primary`), Tertiary (text-only, `primary`), Destructive (filled `error`, used only for irreversible actions).
- **Sizes:** Medium (44 px high, default), Large (48 px, primary actions in checkout and sticky bars), Small (36 px, admin tables only; still keep a 44 px hit area on touch).
- **Rules:**
  - One Primary button per screen region. Everything else is Secondary or Tertiary.
  - Labels are verbs: "Add to cart", "Place order", "Save address". Never "Submit" or "OK".
  - Full-width on mobile inside forms and sticky bars; auto width on desktop.
  - **Loading:** show a spinner and keep the button width; text changes to the progressive form ("Placing order…"). The button is disabled while loading to prevent double submission.
  - **Disabled:** reserved for genuinely unavailable actions (e.g. out of stock). For forms, do not disable the submit button for invalid input; show errors instead (Section 9).

### 8.2 Text Input

- Anatomy: label above, field, optional helper text, error text below.
- Height 44 px, `radius-md`, 1 px `border-strong`, 16 px text.
- States: default, hover (border darkens), focus (focus ring), filled, disabled, error (2 px `error` border + icon + message), read-only.
- Optional fields are marked "(optional)" in the label. Required fields are not marked with asterisks; instead, mark the exceptions.
- Placeholder text is only an example (e.g. "name@example.com"), never the label.

### 8.3 Other Form Controls

- **Password:** includes a show/hide toggle button.
- **Phone:** fixed country-code prefix shown inside the field, numeric keyboard.
- **Select:** native select on mobile for reliability; styled select allowed on desktop.
- **Checkbox / Radio:** 24 px visible control inside a 44 px hit area; label is part of the target.
- **Textarea:** minimum 3 rows; show a character count only when a limit exists.
- **Quantity stepper:** minus button, numeric field, plus button (each 44 px). Minimum 1; maximum is the lesser of available stock and the PRD cap. At a limit, the button disables and a message explains why ("Only 3 available").
- **Search:** input with leading search icon and a clear button; submits on Enter and on the icon button; recent-search suggestions are out of MVP.

### 8.4 Product Card

- Layout (top to bottom): image (1:1), title (max 2 lines), price block, stock note if low or out.
- **Price block:** current price (bold); if an original price exists, show it struck through in `text-muted` and the discount % in `deal`.
- The **whole card is one link** (single tab stop). No nested buttons (D-E).
- States: hover (border darkens, no lift), focus-visible, out-of-stock (image slightly reduced opacity + "Out of stock" badge).
- Grid: 2 columns on mobile, 3 on tablet, 4 on desktop.

### 8.5 Price Display

- Always shows the currency symbol/code with the amount; formatting follows Section 13.
- On product, cart, checkout, and order screens, show **"inclusive of all taxes"** or the tax line in muted text (per PRD FR-14/FR-38).
- Totals use the large price style; line items use the standard style.

### 8.6 Badge and Status Pill

- Small (24 px high), `radius-sm`, text 12 to 14 px, semantic subtle background + matching text color (Section 4.4).
- Always contains text; may include an icon.

### 8.7 Alert (inline banner)

- Used for page- or section-level messages that persist (payment failed, stock changed, session expired).
- Variants: info, success, warning, error. Structure: icon, bold one-line title, optional one-sentence detail, optional action link.
- Appears at the top of the affected section, not as an overlay.

### 8.8 Toast

- Short confirmation of a completed action ("Added to cart", "Address saved").
- Success/info auto-dismiss after 5 s; error toasts stay until dismissed. One toast at a time; new replaces old.
- Position: bottom-center on mobile (above the tab bar/sticky bar), top-right on desktop. Announced via a polite live region.
- Never used for something the user must act on (use Alert or inline error instead).

### 8.9 Modal Dialog

- For confirmations that need a decision (cancel order, delete address, discard changes). Small, centered, one question, two buttons: a clear cancel and the specific action. Destructive action uses the Destructive button.
- Focus moves into the dialog, is trapped inside it, closes on Escape, and returns to the trigger on close.
- Do not use modals for long forms or browsing.

### 8.10 Drawer and Bottom Sheet

- **Drawer (left):** mobile main menu.
- **Bottom sheet:** mobile filters and sort. Has a title, close button, and a sticky footer with "Show N results" (primary) and "Clear all".
- On desktop, filters appear in a left sidebar instead.
- Same focus-management rules as modals.

### 8.11 Chips and Filters

- Filter chips show the active filter with an "x" to remove; a "Clear all" link appears when two or more are active.
- Selected state uses `primary-subtle` background, `primary` border, and a check icon (not color alone).

### 8.12 Image Gallery (product page)

- Main image plus thumbnails (up to 5 images). Mobile: swipeable main image with dots and a visible "1/4" counter; no auto-play. Desktop: thumbnails beside or below; clicking selects the image.
- Keyboard accessible (arrow keys on thumbnails); zoom is optional and out of MVP.

### 8.13 Cart Line Item

- Layout: thumbnail, title (link), unit price, quantity stepper, line total, "Remove" tertiary button.
- Out-of-stock or price-changed lines show an inline warning and block checkout until resolved (PRD FR-15).

### 8.14 Order Summary Panel

- Rows: subtotal, shipping, tax (if shown separately), total. Total is the largest text.
- Sticky in the right column on desktop checkout and cart; collapsible "Order summary" accordion at the top on mobile checkout, showing the total in the collapsed state.

### 8.15 Order Status Timeline

- Vertical list of the lifecycle steps (Placed, Confirmed, Packed, Shipped, Delivered) with date/time on completed steps, a filled marker for done, an outlined marker for upcoming, and a bold label for current.
- Cancelled and return paths replace the remaining steps with their own labeled steps.
- Tracking: courier name and tracking number shown with a **Copy** button; no external links unless the PRD adds them.

### 8.16 Address Card

- Shows name, phone, and full address; "Default" badge; Edit and Delete tertiary actions.
- In checkout, address cards are selectable (radio behavior) with a selected state (border + check) and an "Add new address" card/button.

### 8.17 Data Table (admin)

- Header row on `bg-subtle`, 48 px rows, sortable columns indicated by icon and `aria-sort`, row actions at the end, sticky header when scrolling.
- Filters and search sit above the table. Pagination below.
- On narrow screens, the table scrolls horizontally inside its container; the first column (identifier) stays fixed.

### 8.18 Pagination

- Numbered pages with Previous and Next on tablet and desktop. Mobile: "Previous / Page 2 of 8 / Next".
- Changing page scrolls to the top of the results and moves focus to the results heading.

### 8.19 Tabs and Accordion

- Tabs: only for switching views of the same content (e.g. admin order detail sections). Accordion: product description details, checkout summary on mobile, policy pages.

### 8.20 Skeleton, Empty State, and Error Components

Defined in Section 10.

---

## 9. Forms and Validation

### 9.1 Layout

- Single-column forms. Group related fields under a visible heading (e.g. "Contact", "Address").
- Labels always above the field. Helper text under the label or field, in `text-muted`.
- Short fields may share a row on tablet and desktop (e.g. city and state), never on mobile.
- Primary action at the end of the form; destructive or secondary actions to the left of or below it.

### 9.2 Validation Behavior

- Validate **on blur** and **on submit**; once a field shows an error, re-validate as the user types so the error clears immediately when fixed.
- On submit with errors: show an error summary at the top of the form listing each problem as a link to its field, and move focus to that summary. Each field also shows its own inline error.
- Error message format: **what is wrong + how to fix it** ("Enter a 10-digit mobile number"). Never "Invalid input".
- Do not clear what the user typed when an error occurs (except passwords after a failed login).
- Server errors that cannot be tied to a field appear in an Alert at the top of the form.

### 9.3 Input Assistance

- Use correct input types and keyboard hints (email, telephone, numeric) and autofill hints (name, email, address fields, one-time password) so browsers and password managers can help.
- Do not block paste on any field.
- Passwords: allow at least the PRD-defined rules with the rules shown beforehand (not only after failure).

### 9.4 Key Forms

- **Login/Register:** minimal fields; link between the two; "Forgot password" link below the password field. Registration states the Terms and Privacy agreement in a short sentence with links.
- **Address:** fields in the order defined by the PRD address format (FR-5). A "Make this my default address" checkbox.
- **Checkout:** 3 steps: Address → Review → Payment (PRD FR-17). A step indicator shows progress ("Step 2 of 3"); completed steps are summarized and editable. Back never loses entered data.
- **Complaint/Contact form:** name, email, optional order number, message. Confirmation screen states what happens next and when.
- **Admin product form:** two columns on desktop (details left, images/status right); sticky Save bar; unsaved-changes warning on leaving.

---

## 10. Loading, Empty, and Error States

### 10.1 Loading

| Situation                                   | Treatment                                                                                                                               |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| First load of lists and detail pages        | **Skeletons** matching the final layout (card grids, table rows, order details). Keep the layout stable to avoid shifting.              |
| Short actions (add to cart, apply quantity) | Button spinner; cart badge updates on success                                                                                           |
| Page transition                             | Thin progress bar at the top of the viewport; content area keeps the previous page until the next is ready for fast routes              |
| Long operations (> 3 s)                     | Add a text line under the spinner ("Still working…")                                                                                    |
| Payment processing/verification             | **Full-screen status page**: spinner, "Confirming your payment", "Please don't close or refresh this page". No other actions available. |
| Images                                      | Reserved space with `bg-subtle` placeholder; fade in on load                                                                            |

- Never show a blank white screen. Never use a spinner alone for a full page when a skeleton is possible.

### 10.2 Empty States

Structure (always the same): simple line icon, short headline, one sentence explaining the situation, **one** primary action.

| Screen                              | Headline and action                                                                                             |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Search or listing, no results       | "No products found" · suggestions: check spelling, clear filters · action: Clear filters / Browse all products  |
| Cart                                | "Your cart is empty" · action: Continue shopping                                                                |
| My Orders                           | "No orders yet" · action: Start shopping                                                                        |
| Address book                        | "No saved addresses" · action: Add address                                                                      |
| Admin orders / returns / complaints | "No orders match these filters" / "No return requests" / "No complaints" · action: Clear filters where relevant |
| Admin low-stock                     | "All products are well stocked" (positive tone, no action)                                                      |

### 10.3 Error States

Four levels, each with a fixed component:

| Level          | Component                                | Example                                                                     |
| -------------- | ---------------------------------------- | --------------------------------------------------------------------------- |
| Field          | Inline error under the field             | "Enter a valid email address"                                               |
| Section/action | Alert banner in the section              | "Payment failed. Your cart is saved. Try again or choose Cash on Delivery." |
| Transient      | Error toast (persistent until dismissed) | "Couldn't remove the item. Try again."                                      |
| Page           | Full error page/section with Retry       | Network or server failure on load                                           |

**Message formula:** what happened, why (if known and helpful), what to do now, with a button for that action.

**Specific cases (from PRD Section 11)**

- **Network/server error on load:** page-level message with a "Try again" button; navigation stays available.
- **Out of stock or price changed at checkout:** warning alert at the top of the cart/checkout listing exactly what changed; affected lines marked; "Update cart" button; checkout/payment is blocked until resolved.
- **Payment failed or cancelled:** return to the payment step, cart intact, alert with the reason if provided, actions: Try again, choose another method.
- **Payment pending verification:** informational state "We're confirming your payment", with an explanation that an email will follow; no repeat-payment button.
- **Session expired:** modal or banner "Please log in again. Your cart is saved." then return to the previous page after login.
- **403:** "You don't have access to this page" with a link home. **404:** "We can't find that page" with search and a link home.
- **Offline:** persistent banner "You're offline. Some actions won't work."

---

## 11. Interaction and Motion

### 11.1 Principles

Motion explains change (something appeared, moved, or updated). It never decorates, delays the user, or loops.

### 11.2 Timing and Easing

| Type     | Duration      | Use                                                           |
| -------- | ------------- | ------------------------------------------------------------- |
| Micro    | 100 to 150 ms | Hover, press, checkbox, focus changes                         |
| Standard | 200 ms        | Dropdowns, toasts, accordions, fades                          |
| Overlay  | 250 to 300 ms | Drawer, bottom sheet, modal enter; exits are about 20% faster |

- Easing: "ease-out" for entering elements, "ease-in" for leaving, "ease-in-out" for movement within the page. Define once as tokens.
- Animate only opacity and position/scale. No animation of layout properties that cause shifts.

### 11.3 Defined Interactions

- **Add to cart:** button shows spinner, then a brief "Added" confirmation state (check icon) for about 1.5 s; the header cart badge updates with a quick scale pulse; a toast with a "View cart" action appears. All changes are also announced to screen readers.
- **Quantity change:** line total and summary update after the server confirms; show a small spinner in the stepper meanwhile. Do not optimistically update stock- or payment-critical values.
- **Remove from cart:** line collapses; toast offers "Undo" for 5 s.
- **Form errors:** focus moves to the error summary; fields get an error state without shaking or flashing.
- **Hover:** subtle border/underline/background change; no movement or enlargement of cards.
- **Press feedback:** slightly darker background; no ripple effects required.
- **Page changes:** instant swap or a 150 ms fade at most; scroll position resets to top on new pages and restores on back navigation.
- **Carousels:** manual only (swipe/arrows); no auto-advance.

### 11.4 Reduced Motion

When the user's system requests reduced motion, remove movement and scaling; keep only instant state changes or short fades. Essential feedback (loading indicators) remains.

---

## 12. Responsive Behavior

### 12.1 Approach

Mobile-first. Layouts are designed at 360 px and expanded; they are not shrunk from desktop.

### 12.2 Pattern Changes by Breakpoint

| Element               | Mobile                                                                 | Tablet                               | Desktop                                          |
| --------------------- | ---------------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------ |
| Header                | Menu, logo, cart; search below                                         | Logo, search, account, cart          | Full header with category row                    |
| Primary navigation    | Bottom tab bar + drawer                                                | Header categories, no tab bar        | Header categories                                |
| Product grid          | 2 columns                                                              | 3 columns                            | 4 columns                                        |
| Filters               | Bottom sheet from a "Filter" button                                    | Bottom sheet or collapsible panel    | Left sidebar                                     |
| Product page          | Stacked: gallery, title, price, stock, details; sticky Add-to-cart bar | Two columns                          | Two columns (gallery left, purchase panel right) |
| Cart/checkout summary | Collapsible or below content; sticky total + CTA bar                   | Right column                         | Sticky right column                              |
| Forms                 | Single column                                                          | Single column, short fields can pair | Single column, max 720 px (pairs allowed)        |
| Admin tables          | Horizontal scroll inside container                                     | Full table                           | Full table with sidebar                          |
| Admin sidebar         | Drawer                                                                 | Drawer or collapsed                  | Fixed sidebar                                    |

### 12.3 Rules

- Touch targets at least **44 × 44 px** with at least 8 px between adjacent targets.
- Sticky bars (add to cart, checkout CTA) include safe-area padding for phones with system gesture areas.
- Support text zoom to 200% and viewport zoom without loss of content or function. Do not disable pinch zoom.
- Test at 360, 390, 768, 1024, 1280, and 1440 px widths, in portrait and landscape.
- Hover-only behavior is not allowed; everything hover reveals must also be reachable by tap and keyboard.

---

## 13. Localization and Formatting

- **Currency:** follows the PRD market. India: ₹ with Indian digit grouping (e.g. ₹1,23,456). UAE: "AED" before the amount with thousands separators. Cards and lists show whole amounts when there are no decimals; cart, checkout, and order screens always show two decimals.
- **Dates:** dd/mm/yyyy or "12 Mar 2026" in text; times in 12-hour format with am/pm. Use the same format throughout.
- **Phone:** fixed country prefix, validated per PRD.
- **Language:** English left-to-right for the India variant.
- **If Arabic is enabled (UAE variant):** mirror the layout (navigation, icon direction such as arrows and back, progress, timelines); use logical start/end spacing rather than left/right; keep digits in Western numerals; use the Arabic companion font of the primary family; QA every page in RTL. Prices and phone numbers remain left-to-right isolated inside RTL text.
- All user-facing text is stored as translatable strings, never hard-coded into components.

---

## 14. Accessibility Requirements (WCAG 2.1 AA)

These are acceptance criteria for every component and page (PRD NFR-8).

**Structure and semantics**

- Use proper landmarks (header, nav, main, footer), one H1 per page, and a logical heading order.
- Provide a "Skip to main content" link as the first focusable element.
- Page titles are unique and descriptive (e.g. "Cart – AllMart").
- Set the page language.

**Keyboard and focus**

- Everything is usable with a keyboard alone, in a logical order matching the visual order.
- **Focus indicator:** 2 px solid ring in `text-primary` color with a 2 px white offset, visible on every interactive element and meeting 3:1 contrast against its surroundings. Never remove outlines without an equal replacement.
- Modals, drawers, and sheets trap focus, close with Escape, and return focus to their trigger.
- After route changes, move focus to the page's H1 (or main region).

**Visual**

- Contrast rules in Section 4.3.
- Text can be resized to 200% without clipping; layouts reflow at 320 CSS px width.
- Information is never conveyed by color alone (status, errors, selected states, stock).
- Touch/click targets are at least 44 × 44 px (24 × 24 px absolute minimum on dense desktop admin tables).

**Forms**

- Every control has a programmatically associated label; helper and error text is linked to its field.
- Errors are announced (error summary receives focus; inline errors are connected to inputs).
- Required, optional, and format expectations are stated before input.
- Don't rely on placeholder text for instructions.

**Dynamic content**

- Toasts, cart count changes, and loading completions use polite live regions; critical errors use assertive announcements.
- Loading skeletons are hidden from assistive tech, with a single "Loading" status announced.
- Stock-reservation notice (PRD FR-20): if shown, give it as plain text, not a countdown that rushes users; never auto-redirect without warning.

**Media**

- Product images have meaningful alt text; purely decorative images have empty alt text.
- Icons used as buttons have accessible names.
- No auto-playing audio or video; no content flashing more than 3 times per second.

**Testing**

- Automated checks in the build pipeline plus manual checks before launch: keyboard-only run-through of browse → cart → checkout → order tracking, and a screen reader pass on the same journey (at minimum one mobile and one desktop screen reader).

---

## 15. Page-Level Layout Guidance

Screens correspond to PRD Section 7. Each lists the order of content from top to bottom on mobile; desktop rearranges only as stated in Section 12.

### 15.1 Customer Pages

**Home**

1. Header.
2. Search emphasis is in the header; no separate hero search.
3. Category row (image or icon tiles, horizontally scrollable on mobile, grid on desktop).
4. Optional single promotional banner (static, owner-managed text and image; not a carousel). **[ASSUMPTION]** Banner management is not an MVP admin feature; it may be a fixed content block until the PRD adds it.
5. "New arrivals" product grid, then a "View all products" link.
6. Footer.

**Product Listing / Search Results**

1. Breadcrumb (or back link), page title with result count.
2. Filter and Sort controls (sticky row on mobile); active filter chips.
3. Product grid, then pagination.

- Desktop: filters in a left sidebar; sort at the top right of the grid.

**Product Detail**

1. Gallery.
2. Title, price block, stock indicator.
3. Quantity stepper and Add to cart (sticky bottom bar on mobile; fixed in the right panel on desktop).
4. Delivery and returns snippet (estimate text and link to policy pages).
5. Description (accordion on mobile, open on desktop), product declarations where required by the PRD.

- Out-of-stock: Add to cart disabled and labeled "Out of stock".

**Cart**

1. Title "Cart (N items)".
2. Line items.
3. Order summary and "Checkout" primary button (sticky on mobile).
4. Notices (stock or price changes) appear as an alert above the items.

- Not-logged-in visitors see the same cart; "Checkout" prompts login and returns them to checkout.

**Login / Register / Reset Password**

- Single centered card (max 440 px) on `bg-surface`, no marketing panels. Tab bar hidden. Link between login and register; forgot password link.

**Checkout**

- Minimal header (logo and a "Secure checkout" text + back to cart link); no category navigation and no tab bar.
- Mobile order: step indicator, active step content, collapsible summary at the top, sticky "Continue"/"Place order" bar.
- Desktop: step content in the left two-thirds, sticky summary on the right.
- Review step shows address, items, shipping, payment method, and the total before the final button. The final button states the total ("Place order · ₹1,299").

**Order Confirmation**

- Success icon and headline ("Order placed"), order number with Copy, summary, delivery estimate, link to "View order" and "Continue shopping". Mention the confirmation email. For a pending payment, show the verification state from Section 10.3 instead.

**My Orders**

- List of order cards: order number, date, total, status badge, thumbnails of up to 3 items, "View details". Pagination.

**Order Detail**

- Header: order number, status badge, date.
- Status timeline and tracking info.
- Items, address, payment details, totals.
- Actions at the end: Cancel order (when allowed) or Request return (when allowed), plus the invoice view if the PRD enables it. Destructive cancel uses the confirmation modal.

**Account (Profile and Addresses)**

- Simple page with sections: Profile, Password, Addresses. On desktop, a side list of sections; on mobile, stacked sections.

**Static / Policy Pages**

- Narrow reading column (720 px), H1, short intro, clear H2 sections, table of contents link list for long pages. Contact/complaint pages follow Section 9.4.

**404 / Error**

- Plain message, search field, link home. No illustration needed.

### 15.2 Admin Pages

Admin favors **density and speed** over visual flair, using the same tokens and components.

**Dashboard**

- Row of 4 summary tiles (orders today, revenue today, pending orders, low-stock count), each linking to its filtered list. Below: recent orders table and low-stock list.

**Products List / Product Create-Edit**

- List: search, category filter, status filter, table with image thumbnail, title, price, stock, status, edit action; "Add product" primary button above.
- Form: Section 9.4. Image upload area with drag-and-drop **and** a visible "Choose files" button; thumbnails reorderable by buttons (drag is optional); the first image is the main image and is labeled.

**Categories**

- Simple table with inline add/edit; deletion blocked with an explanation when products exist.

**Orders List / Order Detail**

- List: filters (status, date), search by order number or email, table with status badges.
- Detail: customer and address on the left, items and totals in the center, status control and tracking entry on the right (stacked on smaller screens). Allowed next statuses only are offered; the action button states the result ("Mark as shipped").

**Returns (and Complaints)**

- List with status filters; detail drawer or page showing reason, order link, and Approve/Reject with an optional note.

**Settings**

- Sections for shipping, low-stock threshold, and store/legal details; a single Save button with a success toast.

---

## 16. Quality Checklist (Definition of Done for any screen)

- [ ] Uses only tokens and components from this document
- [ ] Works at 360 px and 1440 px; no horizontal page scroll
- [ ] Loading, empty, and error states are implemented
- [ ] Keyboard-only run-through passes; focus order and focus ring are correct
- [ ] Contrast checks pass; status not conveyed by color alone
- [ ] Error and helper text follow Section 9
- [ ] Touch targets at least 44 px; no hover-only behavior
- [ ] Reduced-motion behavior verified
- [ ] Text is plain, sentence case, and uses verb-based button labels
