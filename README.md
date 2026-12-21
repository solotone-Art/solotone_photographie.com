# Solotone_photographie — Studio Website

A responsive website for **Solotone_photographie**, a professional photography studio. It is built with plain **HTML5, CSS3 and vanilla JavaScript**: no frameworks, no build step and no backend server.

- Portfolio pages for family, ISHOOT, corporate, conference, rebranding, outdoor, birthday, model/editorial, lifestyle and frames photography
- A gallery with category filters and a full-screen viewer
- Online booking with prices calculated as you choose, the end-of-year discount applied automatically, validation and a booking reference
- Two emails per booking through **EmailJS**: a notification to the studio and a confirmation to the client
- Every price, contact detail and setting lives in **one file**: `config/config.js`

---

## 1. Project overview

| Page | Purpose |
|---|---|
| `index.html` | Home page: hero, brand, services, 35% promotion, family portraits, ISHOOT, corporate, outdoor, birthday, model, lifestyle, frames, featured gallery, why Solotone, testimonials, booking call-to-action, contact |
| `booking.html` | Booking form, live price summary, full packages & pricing list, success and error dialogs |
| `gallery.html` | Full gallery with filters and a full-screen viewer (lightbox) |
| `contact.html` | Contact details and a quick message that opens WhatsApp or email |

The home page follows the planned flow: **Discovery → Trust → Portfolio → Service → Booking**.

---

## 2. Folder structure

```
solotone-photographie/
├── index.html            Home page
├── booking.html          Booking page
├── gallery.html          Gallery page
├── contact.html          Contact page
├── css/
│   ├── style.css         Design system and mobile-first styles
│   ├── responsive.css    Layouts for larger screens (560 / 768 / 1024 / 1280 / 1600px)
│   └── animations.css    Motion and reduced-motion rules
├── js/
│   ├── main.js           Shared helpers, navigation, promotion countdown, scroll effects, contact form
│   ├── booking.js        Pricing, discount, schedule, booking form, booking reference, dialogs
│   ├── validation.js     Form validation rules and error messages
│   ├── email.js          EmailJS integration (studio notification + client confirmation)
│   └── gallery.js        Gallery grid, filters, lightbox
├── config/
│   └── config.js         ← EVERYTHING the studio edits: details, prices, promo, email keys, gallery
├── assets/
│   ├── images/           Photographs, one folder per category (see section 4)
│   ├── fonts/            Self-hosted Bodoni Moda + Hanken Grotesk (no Google Fonts requests)
│   ├── icons/            (social icons are inline SVG in the HTML)
│   └── logo/             favicon.svg, apple-touch-icon.png, logo.svg
├── README.md
├── robots.txt
└── sitemap.xml
```

> One addition to the planned structure: `assets/fonts/`. The fonts are stored with the site so it loads faster, works offline and makes no third-party font requests.

---

## 3. Run it locally

**Option A: open the file.** Double-click `index.html`. Everything works directly from disk, including prices, booking, gallery and navigation. Email sending also works from disk once EmailJS is configured, but EmailJS rejects requests from origins you have not allowed (see section 8), so test emails from a local server or the live site.

**Option B: a local server (recommended for testing).** From the project folder, run one of these:

```bash
# Python 3
python3 -m http.server 8000
# or Node
npx serve .
```

Then visit `http://localhost:8000`.

You can edit every file in any text editor (VS Code, Sublime Text, Notepad++). There is nothing to compile: save the file and refresh the browser.

---

## 4. Replace the images

Every image is currently a **placeholder** labelled with its own file name (for example `Placeholder / family/family-studio.jpg`). To replace one, save the real photograph **with exactly the same file name** in the same folder.

| Folder | Files | Recommended size |
|---|---|---|
| `hero/` | `hero-desktop.jpg` (landscape), `hero-mobile.jpg` (portrait) | 1920×1080 and 900×1500 |
| `hero/` | `brand.jpg` (About section), `booking-cta.jpg` (booking banner) | 1000×1250, 1920×900 |
| `hero/` | `og-image.jpg`: preview shown when the site is shared on social media | 1200×630 |
| `family/` | 8 session cards | 900×1125 (4:5) |
| `ishoot/` | `ishoot-family.jpg`, `ishoot-rebranding.jpg`, `ishoot-conference.jpg` | 1000×1250 (4:5) |
| `corporate/` | `corporate-main.jpg` | 1000×1300 |
| `conference/` | Empty for now: conference photos are in `gallery/` | — |
| `outdoor/` | `outdoor-01.jpg` (wide) + `outdoor-02…04.jpg` | 1600×1000, 900×1125 |
| `birthday/` | `birthday-01.jpg` | 1000×1250 |
| `models/` | `model-01…03.jpg` | 900×1350 (2:3) |
| `lifestyle/` | `lifestyle-01.jpg` (wide), `lifestyle-02/03.jpg` | 1400×934, 900×1125 |
| `frames/` | `frames-01…03.jpg`: shown inside drawn frames | 900×1125 / 1400×934 |
| `gallery/` | Gallery photos, listed in `config.js` (see below) | ~1200px on the long side |

**Tips for fast pages**
- Export JPGs at quality 75–82, around 1200–1600px on the long side. Do not upload original camera files (often 10–30 MB).
- Images keep their own proportions in the full-screen viewer. In grids and cards they are cropped to the frame shape, so keep the subject near the centre.
- If you use a different file name, update the matching `src="…"` in the HTML, and describe the new photo in its `alt="…"` text.

**Gallery photos.** Add them in `config/config.js` → `GALLERY`:

```js
{ src: "assets/images/gallery/my-photo.jpg", category: "family", shape: "portrait", alt: "Family of five in the studio", featured: true },
```

- `category`: `family`, `portrait`, `outdoor`, `birthday`, `models`, `lifestyle`, `corporate`, `conference`, `rebranding` or `frames`
- `shape`: `portrait` (4:5), `tall` (2:3), `landscape` (3:2) or `square`
- `featured: true`: also shows the photo on the home page (up to 8)

---

## 5. Change prices and packages

All prices live in `config/config.js` → `SERVICES`. **The current prices are sample figures. Replace them before launch.**

```js
family: {
  name: "Family Portrait",
  askPeople: true,                     // show the "number of people" field
  packages: [
    { id: "premium", name: "Premium Family Portrait", price: 200000, discountEligible: true,
      sessionType: "Studio, 2 hours, 25 edited images, 1 framed print" },
  ]
}
```

- `price` is whole Naira with no commas: `200000`. Use `null` for **Request quote**.
- `id` is used in links such as `booking.html?service=family&package=premium`. If you change an `id`, update links that use it (the home page family cards use `data-service` / `data-package`).
- To add a package, copy a line and give it a new `id`. It appears automatically in the booking form, the price summary and the pricing list.
- Prices on the home page (family cards, "From ₦…" labels, frame sizes) are read from this same list, so they can never disagree with the booking form.

---

## 6. Business information

Also in `config/config.js` → `CONFIG`:

```js
email: "hello@yourstudio.com",
phone: "+234 801 234 5678",
whatsapp: "2348012345678",          // international format, no + or spaces
address: "12 Example Street, Lekki, Lagos",
businessHours: "Mon – Sat, 9:00am – 6:00pm",
mapUrl: "https://maps.app.goo.gl/…",
```

Any value still written as `"[LIKE THIS]"` is treated as **not set up**: the text shows as is, and the matching links and buttons are dimmed and do nothing. Nothing on the site links to a made-up address.

**Booking rules** (`bookingSettings`): minimum notice (days), how far ahead clients can book, opening and closing times, the spacing between time slots, open days of the week (`0` = Sunday … `6` = Saturday) and the maximum number of people.

**Header and footer** are repeated in each of the four HTML files. If you change a menu item, change it in all four.

---

## 7. The 35% end-of-year promotion

`config/config.js` → `promotion`:

```js
const promotion = {
  active: true,                              // false hides the promotion everywhere
  name: "End-of-Year Special",
  discount: 35,                              // percent
  endsAt: "2026-12-31T23:59:59+01:00",       // countdown target; the offer switches off after this
  eligibleServices: ["family", "couple"],
  terms: "…"
};
```

- **Where it appears (store-style pricing):**
  - Home hero: a red **−35%** badge linking to the sale.
  - Promotion section: scrolling sale tickers, a gold **35% off** figure that counts up, the biggest saving as a headline example, a ticking countdown, and a **sale shelf** with one card per eligible package. Each card shows the original price crossed out, the 35%-off price in gold, "Save ₦…" and a "Book this deal" button.
  - Family portrait cards: a −35% corner tag, with the original price crossed out and the sale price beside it.
  - Booking page: gold sale strip; "35% end-of-year discount applied" with the before and after prices; summary with the original price crossed out, the discount and "You save"; the full price list.
  - The two emails show the original price, the discount and the final price.
- **Sale card photos** come from each package's `image` in `SERVICES`. Leave it out and the card shows a dark panel with the tag.
- **Motion** (the gold sheen, tickers, light sweeping over tags, the count-up and the ticking digits) stops automatically for visitors who have "reduce motion" turned on.
- **Which packages:** a package is discounted only if its service is in `eligibleServices` **and** the package has `discountEligible: true`.
- **Calculation:** `finalPrice = originalPrice × (100 − discount) / 100`, which is `× 0.65` for 35%. It is always recalculated from `config.js` when the booking is sent, so the discount cannot be set or changed by the visitor.
- **Turning it off:** set `active: false`, or let `endsAt` pass. The offer then disappears automatically, even on a page that is already open.
- **Promo codes:** the field is optional, but only the codes in `PROMO_CODES` are accepted:
  ```js
  const PROMO_CODES = ["Solotone -art", "Solotone-art-tech", "SolotoneEmber"];
  ```
  - Capital letters and spaces are ignored, so `solotone-art`, `SOLOTONE -ART` and `Solotone -art` all match.
  - **Accepted:** a green "Promo code … accepted" appears under the field, and the code shows in the booking summary and the studio email (spelled as in `config.js`).
  - **Declined:** "This promo code isn't valid…" appears, and the booking can't be sent until the code is corrected or the field is cleared.
  - A code does **not** change the price on the website. The studio applies whatever the code stands for when confirming.
  - To add or remove a code, edit the list. The codes can be seen in the page source, so treat them as marketing codes, not secrets.

---

## 8. Configure the email service (EmailJS)

The site sends email with [EmailJS](https://www.emailjs.com), which works from the browser with only a **public** key. The free plan currently allows a limited number of emails per month; check EmailJS pricing for the current limits.

### Step 1: account and email service
1. Create an EmailJS account.
2. **Email Services → Add New Service**: connect the studio mailbox (Gmail, Outlook, Zoho or SMTP). Copy the **Service ID**.

### Step 2: create two templates (Email Templates → Create New Template)

**Template A: Studio notification**
- **To Email:** type the studio address directly (for example `bookings@yourstudio.com`), rather than a variable, so this template can only ever email the studio
- **Reply To:** `{{reply_to}}` (replying goes to the client)
- **Subject:** `NEW PHOTOGRAPHY BOOKING — Solotone_photographie ({{booking_reference}})`
- **Content:**
```
New booking request: {{booking_reference}}

Client:   {{client_name}}
Email:    {{client_email}}
Phone:    {{client_phone}}

Service:  {{service}}
Package:  {{package}}
Date:     {{date}}
Time:     {{time}}
Location: {{location}}
People:   {{people}}

Original price: {{original_price}}
Discount:       {{discount}}
Final price:    {{final_price}}
Promo code:     {{promo_code}}

Message:
{{message}}

Submitted: {{submitted_at}}
```

**Template B: Client confirmation**
- **To Email:** `{{to_email}}`
- **Reply To:** `{{reply_to}}` (replying goes to the studio)
- **Subject:** `Solotone_photographie — Booking Confirmation ({{booking_reference}})`
- **Content:**
```
Dear {{client_name}},

Thank you for choosing Solotone_photographie. Your booking request has been successfully received. Our studio will contact you to confirm the final arrangements.

Booking reference: {{booking_reference}}
Service:  {{service}}
Package:  {{package}}
Date:     {{date}}
Time:     {{time}}
Location: {{location}}

Price:    {{original_price}}
Discount: {{discount}}
Total:    {{final_price}}

Solotone_photographie
{{studio_email}} · {{studio_phone}} · WhatsApp {{studio_whatsapp}}
{{studio_address}}
```

Copy each **Template ID**.

### Step 3: add the IDs to `config/config.js`
```js
const EMAIL_CONFIG = {
  publicKey: "…",          // Account → General → Public Key
  serviceId: "…",
  clientTemplateId: "…",   // Template B
  studioTemplateId: "…"    // Template A
};
```

### Step 4: protect the account (important)
In the EmailJS dashboard (**Account → Security**):
- Add your live domain (and `localhost` while testing) to the **allowed origins / domains** list, so other websites cannot use your key.
- Turn on **rate limiting** (for example 1 request per 10 seconds) and consider enabling **reCAPTCHA** on the templates.

**Never** put an SMTP password, the EmailJS *private* key or any other secret in the website files. Anything in the browser can be read by visitors.

### How sending behaves
1. The **studio notification is sent first**.
2. The **client confirmation is sent only if the studio notification succeeded**, so a client is never told "received" when the studio has nothing.
3. Results:
   - Both sent: success dialog with the booking reference.
   - Studio sent, client failed: *"Your booking information was received, but we were unable to complete the email confirmation. Please contact Solotone_photographie directly."* with **Call studio** and **WhatsApp studio** buttons.
   - Studio failed, EmailJS not configured, or the EmailJS script blocked or offline: *"Your booking request wasn't sent"*. The same buttons appear, and the WhatsApp button opens a message already filled in with the booking details and reference.
4. Useful, non-sensitive errors are logged to the browser console (F12 → Console) during development.

---

## 9. Social media links

`config/config.js` → `CONFIG.social`:

```js
social: {
  instagram: "https://instagram.com/your_handle",
  facebook: "https://facebook.com/your_page",
  tiktok: "https://tiktok.com/@your_handle"
}
```
WhatsApp, email and phone icons use the numbers and address set in section 6. To remove a network, delete its `<li>` in the footer of each HTML file.

---

## 10. Deploy

The site is static, so upload the whole folder as it is. No build step and no server code.

- **Netlify:** drag the `solotone-photographie` folder onto app.netlify.com/drop.
- **Cloudflare Pages / Vercel:** create a project from a Git repository or upload the folder; leave the build command empty and set the output directory to `/`.
- **GitHub Pages:** push to a repository → Settings → Pages → deploy from the main branch, root folder.

**Before going live**
1. Replace `YOUR-DOMAIN.com` in the four HTML files (canonical and Open Graph tags), `robots.txt` and `sitemap.xml`.
2. Replace every `"[PLACEHOLDER]"` value and the sample prices in `config.js`.
3. Replace the placeholder images and the `[CLIENT TESTIMONIAL]` blocks in `index.html` (use real quotes with the client's permission, or delete the section).
4. Configure EmailJS (section 8) and add the live domain to its allowed origins.
5. Make a real test booking and check that both emails arrive.

---

## 11. Known limitations of a frontend-only site

- **Validation runs in the browser only.** It catches mistakes but is not security: a technical user can bypass it. Treat each booking email as a *request* and confirm the details, date and price before accepting payment.
- **No database.** Bookings exist only as emails. Nothing is stored on the website, and no customer data is saved in the browser's storage. The studio inbox is the record.
- **No live availability or double-booking check.** Two clients can request the same slot; the studio confirms one.
- **Booking references** are generated in the browser (`SP-YYYYMMDD-` + 4 random digits). They are practically unique for a studio's volume, but uniqueness isn't guaranteed without a server.
- **Discounts are display logic.** The site always calculates the correct price, but the studio should check the price in the email before invoicing.
- **The EmailJS public key is visible** by design. Domain restrictions and rate limits (section 8) are the protection.
- **Promo codes are visible** in `config/config.js` to anyone who opens the page source, and the accept/decline check runs in the browser.
- **Spam:** a hidden "honeypot" field blocks simple bots. Turn on EmailJS reCAPTCHA for stronger protection.
- **Header and footer** are duplicated in each page, because there is no build step to share them.

---

## 12. Testing checklist

Run these after any significant change. Use browser DevTools device mode for the screen sizes.

**Navigation**: desktop menu links; mobile menu opens, closes after choosing a link, and closes with Esc; anchor links land on their sections; the header stays visible after a jump.

**Gallery**: every filter, including the empty state for a category with no photos; the `gallery.html?category=family` link; the viewer opens; next and previous (buttons, arrow keys, swipe on phones); close (button, Esc, clicking the dark area); focus returns to the photo.

**Booking**
| Scenario | Expected |
|---|---|
| Submit empty | Summary of 7 errors at the top; focus moves to Full name |
| `ada@example` | "Please enter a valid email address." |
| `12345` as the phone number | "Please enter a valid phone number…" |
| No service | Package stays disabled; "Please choose a service." |
| Date in the past / within the notice period | "Please choose a date at least 2 days from today." |
| A closed day (Sunday) | "The studio isn't open for bookings on Sundays…" |
| Family → Premium | ₦200,000 − ₦70,000 = **₦130,000**, "35% end-of-year discount applied" |
| Birthday → Portrait | ₦70,000, no discount |
| A "Request quote" package | "Quote on request" |
| `booking.html?service=family&package=premium` | Service and package preselected |
| Double-click Send | Only one booking is sent |
| Valid booking, EmailJS configured | Success dialog with the reference; two emails received |
| EmailJS keys still placeholders | "Your booking request wasn't sent" with Call and WhatsApp buttons |
| Promotion `active: false`, or `endsAt` in the past | No discount anywhere; promotion hidden |
| Promo code `solotone-art-tech` | "Promo code Solotone-art-tech accepted."; shown in the summary and the email |
| Promo code `SAVE50` | "This promo code isn't valid…"; booking can't be sent until it's fixed or cleared |

**Email**: client confirmation received; studio notification received; failure path (temporarily use a wrong template ID); missing configuration.

**Responsive**: 320, 375, 390, 768, 1024 and 1440px wide: no sideways scrolling, buttons are easy to tap, the price total stays visible on phones.

**Accessibility**: tab through each page (visible focus on every control); every form field has a label; dialogs trap focus and close with Esc; images have meaningful `alt` text; turn on "reduce motion" in the operating system and check that animations stop.

---

© 2026 Solotone_photographie. All rights reserved.
#   s o l o t o n e _ p h o t o g r a p h i e . c o m  
 