/* =============================================================================
   SOLOTONE_PHOTOGRAPHIE — CENTRAL CONFIGURATION
   -----------------------------------------------------------------------------
   This is the ONLY file the studio needs to edit for day-to-day changes:
   contact details, social links, opening hours, prices, packages, the
   end-of-year promotion, email service keys and the gallery list.

   Rules for editing:
   - Keep the quotes around text values: "like this".
   - Prices are whole Naira amounts with no commas or symbols: 150000
   - A price of null means "Request quote".
   - Values written as "[LIKE THIS]" are placeholders that must be replaced
     before the site goes live. The site still works with placeholders, but the
     matching links are disabled.
   ============================================================================= */

/* -----------------------------------------------------------------------------
   1. STUDIO / BUSINESS INFORMATION
   ----------------------------------------------------------------------------- */
const CONFIG = {
  studioName: "Solotone_photographie",
  tagline: "Professional Photography Studio",

  email: "solotonephotography@gmail.com",              // e.g. "hello@solotonephotographie.com"
  phone: "08139990659",              // e.g. "+234 801 234 5678"
  whatsapp: "2348139990659",        // international format, digits only is best: "2348012345678"
  address: "ALAKE HOUSE BEFORE MRS FILL STATION",          // e.g. "12 Example Street, Lekki, Lagos"
  businessHours: "",    // e.g. "Mon – Sat, 9:00am – 6:00pm"
  mapUrl: "[GOOGLE MAPS LINK]",         // optional: a Google Maps share link to the studio

  currency: "NGN",
  locale: "en-NG",

  // Message pre-filled when a visitor taps a WhatsApp button
  whatsappGreeting: "Hello Solotone_photographie, I'd like to ask about a photo session.",

  social: {
    instagram: "https://www.instagram.com/solotone_photographie?jplx=Z21zeXpoYjRxNGRy",       // e.g. "https://instagram.com/solotone_photographie"
    facebook: "[FACEBOOK URL]",
    tiktok: "tiktok.com/@solotone_photography"
  }
};

/* -----------------------------------------------------------------------------
   2. BOOKING SETTINGS
   ----------------------------------------------------------------------------- */
const bookingSettings = {
  minimumNoticeDays: 2,        // earliest bookable date = today + this many days
  maximumAdvanceDays: 365,     // how far ahead clients may book
  openingTime: "09:00",        // 24-hour format
  closingTime: "18:00",        // last selectable start time is one slot before this
  slotMinutes: 60,             // spacing between selectable start times
  // Days the studio accepts bookings: 0 = Sunday, 1 = Monday ... 6 = Saturday
  availableDays: [1, 2, 3, 4, 5, 6],
  maxPeople: 60                // upper limit for the "number of people" field
};

/* -----------------------------------------------------------------------------
   3. END-OF-YEAR PROMOTION
   - Set active: false to hide every promotion banner and stop the discount.
   - The promotion also switches itself off automatically after endsAt.
   - eligibleServices uses the service keys from SERVICES below.
   - Within an eligible service, only packages with discountEligible: true
     receive the discount.
   ----------------------------------------------------------------------------- */
const promotion = {
  active: true,
  name: "End-of-Year Special",
  discount: 35,                                 // percent
  endsAt: "2026-12-31T23:59:59+01:00",         // countdown target (Lagos time)
  eligibleServices: ["family", "couple"],      // Family Portrait, Couple Portrait
  terms: "Applies to selected family and couple portrait sessions booked before the offer ends. Cannot be combined with other offers. Frames and prints are charged separately."
};

/* -----------------------------------------------------------------------------
   3b. PROMO CODES
   Only the codes listed here are accepted in the booking form's "Promo code"
   field. Any other code is declined and the booking can't be sent until the
   visitor corrects it or clears the field (the field itself is optional).
   - Matching ignores capital letters and spaces, so "Solotone -art",
     "solotone-art" and "SOLOTONE-ART" are all accepted.
   - An accepted code is shown in the booking summary and sent to the studio
     in the booking email. It does not change the price on the website.
   - Like everything in this file, this list can be seen by anyone who opens
     the page source — treat codes as marketing codes, not secrets.
   ----------------------------------------------------------------------------- */
const PROMO_CODES = ["Solotone -art", "Solotone-art-tech", "SolotoneEmber"];

/* -----------------------------------------------------------------------------
   4. EMAIL SERVICE (EmailJS — https://www.emailjs.com)
   Only PUBLIC, browser-safe values belong here. Never paste SMTP passwords,
   the EmailJS private key or any other secret into this file.
   See README.md → "Configure the email service" for the full setup.
   ----------------------------------------------------------------------------- */
const EMAIL_CONFIG = {
  publicKey: "hJGL0PxwaoZRlkrn2",                 // EmailJS → Account → General → Public Key
  serviceId: "service_93clsde",                 // EmailJS → Email Services
  clientTemplateId: "template_9qferki",  // template: "Booking Confirmation" (to the client)
  studioTemplateId: "template_uwdfyrx"   // template: "New Booking" (to the studio)
};

/* -----------------------------------------------------------------------------
   5. SERVICES & PACKAGES  (the single source of truth for every price)
   IMPORTANT: the prices below are SAMPLE figures for development.
   Replace them with the studio's real prices before launch.

   Each service:
     name          – shown in the booking dropdown and emails
     askPeople     – true shows the "number of people" field
     packages      – list of bookable packages
   Each package:
     id            – short unique code (letters, numbers, dashes). Used in links
                     such as booking.html?service=family&package=premium
     name          – shown to clients
     price         – whole Naira, or null for "Request quote"
     discountEligible – true if the end-of-year promotion can apply
     sessionType   – short description shown on cards (optional)
     image         – photo shown on the sale cards in the promotion (optional)
   ----------------------------------------------------------------------------- */
const SERVICES = {
  family: {
    name: "Family Portrait",
    askPeople: true,
    packages: [
      { id: "studio", name: "Family Studio Portrait", price: 100000, discountEligible: true, sessionType: "Studio, , 10 edited images", image: "assets/images/family/family-studio.jpg" },
      { id: "parents-children", name: "Parents & Children", price: 120000, discountEligible: true, sessionType: "Studio, , 12 edited images", image: "assets/images/family/parents-children.jpg" },
      { id: "generational", name: "Generational Portrait", price: 180000, discountEligible: true, sessionType: "Studio, , 15 edited images", image: "assets/images/family/generational.jpg" },
      { id: "celebration", name: "Family Celebration", price: 150000, discountEligible: true, sessionType: "Studio or venue, 2 ", image: "assets/images/family/family-celebration.jpg" },
      { id: "maternity", name: "Maternity & Family", price: 130000, discountEligible: true, sessionType: "Studio, , 12 edited images", image: "assets/images/family/maternity-family.jpg" },
      { id: "birthday-family", name: "Birthday Family Portrait", price: 140000, discountEligible: true, sessionType: "Studio, , 12 edited images", image: "assets/images/family/birthday-family.jpg" },
      { id: "premium", name: "Premium Family Portrait", price: 200000, discountEligible: true, sessionType: "Studio, , 25 edited images, 1 framed print", image: "assets/images/family/premium-family.jpg" }
    ]
  },
  couple: {
    name: "Couple Portrait",
    askPeople: false,
    packages: [
      { id: "studio", name: "Couple Studio Portrait", price: 80000, discountEligible: true, sessionType: "Studio, 45 minutes, 8 edited images", image: "assets/images/family/couple-portrait.jpg" },
      { id: "outdoor", name: "Couple Outdoor Session", price: 110000, discountEligible: true, sessionType: "Outdoor, 90 minutes, 12 edited images", image: "assets/images/outdoor/outdoor-03.jpg" },
      { id: "premium", name: "Premium Couple Portrait", price: 160000, discountEligible: true, sessionType: "Studio + outdoor, 2 hours, 20 edited images", image: "assets/images/lifestyle/lifestyle-03.jpg" }
    ]
  },
  birthday: {
    name: "Birthday Shoot",
    askPeople: true,
    packages: [
      { id: "portrait", name: "Birthday Portrait", price: 70000, discountEligible: false, sessionType: "Studio, 45 minutes" },
      { id: "lifestyle", name: "Birthday Lifestyle Shoot", price: 100000, discountEligible: false, sessionType: "Studio or outdoor, 90 minutes" },
      { id: "editorial", name: "Birthday Editorial Session", price: 150000, discountEligible: false, sessionType: "Styled set, 2 hours" },
      { id: "event", name: "Birthday Event Coverage", price: null, discountEligible: false, sessionType: "Your venue, priced by duration" }
    ]
  },
  outdoor: {
    name: "Outdoor Shoot",
    askPeople: true,
    packages: [
      { id: "portrait", name: "Outdoor Portrait", price: 80000, discountEligible: false, sessionType: "1 location, 1 hour" },
      { id: "family", name: "Family Outdoor Session", price: 140000, discountEligible: false, sessionType: "1 location, 90 minutes" },
      { id: "editorial", name: "Editorial Portrait", price: 150000, discountEligible: false, sessionType: "2 looks, 2 hours" },
      { id: "creative", name: "Creative Portrait", price: 120000, discountEligible: false, sessionType: "Concept-led, 90 minutes" }
    ]
  },
  model: {
    name: "Model Shoot",
    askPeople: false,
    packages: [
      { id: "portfolio-starter", name: "Portfolio Starter", price: 90000, discountEligible: false, sessionType: "2 looks, 10 edited images" },
      { id: "portfolio-pro", name: "Portfolio Pro", price: 180000, discountEligible: false, sessionType: "4 looks, 25 edited images" },
      { id: "editorial", name: "Editorial / Fashion", price: 150000, discountEligible: false, sessionType: "Styled set, 3 looks" },
      { id: "social", name: "Social Media Content", price: 100000, discountEligible: false, sessionType: "Stills for 1 month of posts" },
      { id: "campaign", name: "Campaign Photography", price: null, discountEligible: false, sessionType: "Brief-led, quoted per campaign" }
    ]
  },
  lifestyle: {
    name: "Lifestyle Shoot",
    askPeople: true,
    packages: [
      { id: "personal", name: "Personal Lifestyle", price: 90000, discountEligible: false, sessionType: "Home or city, 1 hour" },
      { id: "couple", name: "Couple Lifestyle", price: 110000, discountEligible: false, sessionType: "90 minutes" },
      { id: "family", name: "Family Lifestyle", price: 140000, discountEligible: false, sessionType: "At home, 2 hours" },
      { id: "creator", name: "Creator Lifestyle", price: 120000, discountEligible: false, sessionType: "Content-focused, 2 hours" },
      { id: "brand", name: "Brand Lifestyle", price: null, discountEligible: false, sessionType: "Quoted per brief" }
    ]
  },
  ishoot: {
    name: "ISHOOT",
    askPeople: true,
    packages: [
      { id: "family", name: "ISHOOT Family Portrait", price: 120000, discountEligible: false, sessionType: "Studio or location" },
      { id: "rebranding", name: "ISHOOT Company Rebranding", price: null, discountEligible: false, sessionType: "Quoted per brief" },
      { id: "conference", name: "ISHOOT Company Conference", price: null, discountEligible: false, sessionType: "Quoted per event" }
    ]
  },
  corporate: {
    name: "Corporate Photography",
    askPeople: true,
    packages: [
      { id: "headshot", name: "Corporate Headshot (per person)", price: 35000, discountEligible: false, sessionType: "Studio or office, 3 edited images" },
      { id: "team", name: "Team Photography", price: null, discountEligible: false, sessionType: "Your office, quoted by team size" },
      { id: "branding", name: "Corporate Branding", price: null, discountEligible: false, sessionType: "Website & marketing imagery" },
      { id: "product", name: "Product / Campaign", price: null, discountEligible: false, sessionType: "Commercial, quoted per brief" }
    ]
  },
  rebranding: {
    name: "Company Rebranding",
    askPeople: true,
    packages: [
      { id: "essentials", name: "Rebranding Essentials", price: 450000, discountEligible: false, sessionType: "Half day, headshots + workplace" },
      { id: "complete", name: "Complete Visual Refresh", price: null, discountEligible: false, sessionType: "Multi-day, quoted per brief" }
    ]
  },
  conference: {
    name: "Conference Photography",
    askPeople: false,
    packages: [
      { id: "half-day", name: "Half-Day Coverage", price: 350000, discountEligible: false, sessionType: "Up to 4 hours, 1 photographer" },
      { id: "full-day", name: "Full-Day Coverage", price: 600000, discountEligible: false, sessionType: "Up to 9 hours, 1 photographer" },
      { id: "multi-day", name: "Multi-Day / Multi-Photographer", price: null, discountEligible: false, sessionType: "Quoted per event" }
    ]
  },
  frames: {
    name: "Frames Photo",
    askPeople: false,
    packages: [
      { id: "a4", name: "20 by 16 Framed Print", price: 35000, discountEligible: false, sessionType: "8.3 × 11.7 in" },
      { id: "a3", name: " 24 by 30 Framed Print", price: 45000, discountEligible: false, sessionType: "11.7 × 16.5 in" },
      { id: "large", name: "Large Wall Frame (24 × 36 in)", price: 95000, discountEligible: false, sessionType: "Statement wall piece" },
      { id: "gallery-wall", name: "Gallery Wall Set", price: null, discountEligible: false, sessionType: "Curated set, quoted per wall" }
    ]
  },
  other: {
    name: "Other",
    askPeople: true,
    packages: [
      { id: "custom", name: "Custom Request", price: null, discountEligible: false, sessionType: "Tell us what you need" }
    ]
  }
};

/* -----------------------------------------------------------------------------
   6. GALLERY
   To add a photograph:
     1. Put the file in assets/images/gallery/ (about 1200px on the long side,
        JPG quality ~80 keeps it fast).
     2. Add a line below.
   category must be one of: family, portrait, outdoor, birthday, models,
   lifestyle, corporate, conference, rebranding, frames
   shape: "portrait" (4:5), "tall" (2:3), "landscape" (3:2) or "square"
   featured: true also shows the photo on the home page.
   ----------------------------------------------------------------------------- */
const GALLERY = [
  { src: "assets/images/gallery/family-01.jpg", category: "family", shape: "portrait", alt: "Family portrait in the studio", featured: true },
  { src: "assets/images/gallery/portrait-02.jpg", category: "portrait", shape: "tall", alt: "Studio portrait with soft window light", featured: true },
  { src: "assets/images/gallery/outdoor-01.jpg", category: "outdoor", shape: "landscape", alt: " portrait at golden hour", featured: true },
  { src: "assets/images/gallery/models-01.jpg", category: "models", shape: "tall", alt: "Editorial model portrait", featured: true },
  { src: "assets/images/gallery/corporate-01.jpg", category: "corporate", shape: "portrait", alt: "Executive headshot", featured: true },
  { src: "assets/images/gallery/corporate-0.jpg", category: "corporate", shape: "portrait", alt: "Executive protrait", featured: true },
  { src: "assets/images/gallery/birthday-01.jpg", category: "birthday", shape: "portrait", alt: "Birthday portrait session", featured: true },
  { src: "assets/images/gallery/birthday-01x.jpg", category: "Christmax", shape: "portrait", alt: "christmax portrait session", featured: true },
  { src: "assets/images/gallery/conference-01.jpg", category: "conference", shape: "landscape", alt: "Speaker on stage at a conference", featured: true },
  { src: "assets/images/gallery/lifestyle-02.jpg", category: "lifestyle", shape: "portrait", alt: "Lifestyle portrait at home", featured: true },
  { src: "assets/images/gallery/family-02.jpg", category: "family", shape: "landscape", alt: "Three generations photographed together" },
  { src: "assets/images/gallery/portrait-01.jpg", category: "portrait", shape: "portrait", alt: "Close portrait in low-key light" },
  { src: "assets/images/gallery/rebranding-01.jpg", category: "rebranding", shape: "landscape", alt: "Company team photographed for a rebrand" },
  { src: "assets/images/gallery/frames-01.jpg", category: "shoot art", shape: "portrait", alt: "portrait on a living room wall" },
  { src: "assets/images/gallery/lifestyle-01.jpg", category: "lifestyle", shape: "landscape", alt: "Couple lifestyle session" },
  { src: "assets/images/gallery/lifestyle0.jpg", category: "lifestyle", shape: "landscape", alt: "Couple lifestyle session" },
  { src: "assets/images/gallery/lifestyle1.jpg", category: "lifestyle", shape: "landscape", alt: "Couple lifestyle session" },
  { src: "assets/images/gallery/models-02.jpg", category: "models", shape: "portrait", alt: "Fashion portrait for a model portfolio" },
  { src: "assets/images/gallery/family-03.jpg", category: "family", shape: "portrait", alt: "Parents and children portrait" },
  { src: "assets/images/gallery/conference-02.jpg", category: "conference", shape: "landscape", alt: "Conference audience and panel" },
  { src: "assets/images/gallery/conference.jpg", category: "conference", shape: "landscape", alt: "Conference audience and panel" },
  { src: "assets/images/gallery/outdoor-02.jpg", category: "protrait1", shape: "portrait", alt: " editorial portrait" },
  { src: "assets/images/gallery/corporate-02.jpg", category: "corporate", shape: "landscape", alt: "Corporate team portrait" },
  { src: "assets/images/gallery/birthday-02.jpg", category: "birthday", shape: "landscape", alt: "Family birthday celebration" },
  { src: "assets/images/gallery/birthday3.jpg", category: "birthday", shape: "landscape", alt: "Family birthday celebration" },
  { src: "assets/images/gallery/portrait-03.jpg", category: "portrait", shape: "square", alt: "Creative portrait" },
  { src: "assets/images/gallery/rebranding-02.jpg", category: "rebranding", shape: "portrait", alt: "Founder portrait for a brand refresh" },
  { src: "assets/images/gallery/rebranding1.jpg", category: "rebranding", shape: "portrait", alt: "Founder portrait for a brand refresh" },
  { src: "assets/images/gallery/frames-02.jpg", category: "shoot", shape: "square", alt: "Gallery wall of framed prints" },
  { src: "assets/images/gallery/IMG_0277.jpg", category: "birthday", shape: "square", alt: "Gallery wall of framed image" }


];
