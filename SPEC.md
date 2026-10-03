# EYEOPSY(TM) MASTER WEBSITE ARCHITECTURE & DEVELOPMENT SPECIFICATION - COMPLETE V2

Reference prototypes + UI/UX rules + AI/GPT build prompt + developer system design
System: Public Website + Consumer/Patient Portal + Merchant Portal + Admin Portal
Design: Professional Minimal + EYEOPSY logo theme + subtle 3D + motion/gesture
Security: RBAC + protected APIs + strict verification + audit trail
Commerce: Catalogue -> Bulk Order / Quotation -> Order -> Payment -> Invoice -> Shipment
Operations: Inventory + Stock + Manual Orders + PDF Bills + Tracking + Email
Accounting: GST/HSN/SAC + ledgers + reports + P&L + Balance Sheet
Database: Single source of truth with role/resource-level access controls

Purpose: a single handoff document that another GPT/AI or human developer can use to understand the intended EYEOPSY system before coding.

## 1. NON-NEGOTIABLE MASTER REQUIREMENTS
- Secured by design: authentication, authorization, tenant/resource isolation, secure document handling and audit trails.
- Professional and minimal: avoid clutter, large promotional loaders and repetitive decorative panels.
- Strict merchant verification: business, identity, address, bank and GST verification with Admin review.
- Smooth ordering: clear Bulk Order vs Quotation distinction and minimal unnecessary steps.
- 3D + motion: use during taps/clicks, product presentation, route transitions and scroll; provide reduced-motion fallback.
- EYEOPSY theme: logo-derived identity is the anchor; do not force one identical colour palette across all pages.
- Product-specific marketing: every product can have its own tagline/positioning.
- Server-side enforcement: pricing, tax, offers, MOQ, trial eligibility, permissions and verification cannot be trusted to browser UI.

### 1.1 Naming
Use Consumer / Patient Login and Consumer / Patient Portal.
Use Merchant Portal and Admin Portal.
Do not use "Dashboard" as the main portal label in the final navigation.

## 2. PROTOTYPE 1 - WEBFLOW STRUCTURE
Entry / Role Flow:
- Public: Consumer / Patient Home -> Login Selection / public site
- Consumer / Patient: Consumer / Patient Login -> Consumer / Patient Portal
- Merchant: Merchant Login -> OTP/security -> Merchant Portal
- Admin: Authorized Admin credentials in Consumer/Patient login surface -> Admin Portal

## 3. HOME PAGE
Public EYEOPSY entry: header/navigation, Clear Vision / Brighter Lives hero, Explore Now CTA, service cards for Eye Care, Eyewear, Contact Lenses and LENZGLOW.

### 3.1 3D and motion
- Floating 3D spectacle in hero with subtle cursor/touch tilt.
- Parallax depth between eye imagery, eyewear and background.
- Tap/hover response on service cards.
- Scroll-triggered product showcases and smooth section transitions.
- Minimal loader: small brand mark/skeleton only.

### 3.2 Recommended public flow
Hero -> Explore EYEOPSY -> Featured Eyewear -> Eye Care -> Contact Lenses -> LENZGLOW -> Why EYEOPSY -> Appointment -> Footer.

## 4. MERCHANT LOGIN + SIGN UP
- Existing merchant: Merchant ID / Email + Password -> Mobile/Email OTP -> Security Check -> Merchant Portal.
- New merchant: Business Info -> Authorized Person -> Document Verification -> Contact Verification -> Account Security -> Review/Submit -> Under Review -> Approval/Activation.
- Documents: GST Certificate, Business PAN, Shop Establishment/License, UDHYAM Certificate, PAN/identity document.
- Mobile and email OTP; password policy; Terms/Privacy consent.
- Unique Application ID; Merchant Code generated only after approval.
- Secure server-side access and rate limiting.

## 5. MERCHANT PORTAL - HOME
Main B2B portal landing page. Quick access to LENZGLOW, Bulk Orders, Quotations, Categories, Orders, Invoices, Offers, My Profile, Verification, Support and Logout.
Use minimal data summaries and action-oriented widgets. Keep the page fast; promotional content is secondary.

## 6. LENZGLOW - MERCHANT ORDER PAGE
- LENZGLOW Standard / Clear (50 ml + 100 ml)
- LENZGLOW PLUS / Premium (100 ml only)
- Trial: 10 bottles once per merchant (100 ml only). One-time sampling logic. After trial: MOQ 50.
- Trial is for sampling/quality checking. After successful trial purchase, merchant's trial eligibility is permanently consumed server-side.
- Taglines: "LENZGLOW - Crystal Clear Vision - Every Time", "LENZGLOW PLUS - Make Every Lens Glow".

## 7. BULK ORDERS - MERCHANT PORTAL
Direct purchase mechanism: merchant selects products, quantities and uses displayed merchant pricing.
- Final order value < 20,000: Limited configured offers
- 20,000 to < 50,000: Additional limited/category/volume offers
- >= 50,000: All available eligible offers
Admin controls offer rules and eligibility.

## 8. QUOTATIONS - MERCHANT PORTAL
Quotation = proposed price/order before confirmation.
Status: Draft -> Requested -> Under Review -> Quotation Prepared -> Sent to Merchant -> Accepted / Rejected -> Converted to Order -> Completed.

## 9. ADMIN PORTAL - QUOTATION REVIEW
Admin receives merchant request, checks inventory, sets commercial pricing, GST/shipping, validity and terms.
Actions: Approve & Send, Request More Info, Modify & Re-Quote, Reject, Convert to Order. Versioned with audit trail.

## 10. PRODUCT CATALOGUE / CATEGORIES - MERCHANT PORTAL
Categories: SPECTACLES, SUNGLASSES, SPORTS, KIDS, CONTACT LENSES, EYE CARE, LENZGLOW, ACCESSORIES.
Product card: Image, tagline, brand, SKU, variant, merchant price, availability, View Details, Add to Bulk Order, Request Quotation.

## 11. MY ORDERS / ORDER HISTORY - MERCHANT PORTAL
Confirmed purchases. Search/filter, details, timeline, invoice download, shipment tracking, reorder.
Lifecycle: Confirmed -> Processing -> Packed -> Shipped -> In Transit -> Out for Delivery -> Delivered -> Completed.

## 12. INVOICES - MERCHANT PORTAL
Merchant-facing billing/accounting view. Document label: INVOICE / GST INVOICE.
Default tax: GST 18% (CGST 9% + SGST 9% for Gujarat, IGST 18% for others).
Admin can upload external PDF bills, attach to orders, and email to merchants.

## 13. MY PROFILE / BUSINESS PROFILE
Business info, owner/authorized person, GSTIN, contact, addresses, bank details, KYC, settings.
Change workflow requires Admin review & approval.

## 14. OFFERS - MERCHANT PORTAL
Admin-controlled offers: discount, combo, freebie, seasonal, free shipping, minimum-order programs.

## 15. VERIFICATION - MERCHANT PORTAL
Business, Identity, Address, Bank, and GST verification.
Status: Not Started -> Submitted -> Under Review -> Verified / Resubmit. Verified info cannot be edited directly.

## 16. SUPPORT - MERCHANT PORTAL
Tickets: Created -> Open -> Assigned -> In Progress -> Waiting for Merchant -> Resolved -> Closed.
Channels: Call, Email, WhatsApp, Live Chat, Schedule Meeting.

## 17. LOGOUT - MERCHANT PORTAL
Confirm -> invalidate session/tokenVersion -> clear cookies -> audit -> redirect to Login. Cache-Control no-store.

## 18. CONSUMER / PATIENT PORTAL
Appointments, Eye Care, Eyewear, Contact Lenses, Orders, Prescriptions, Records, Support.

## 19. ADMIN PORTAL - MASTER DASHBOARD
Control centre: Dashboard (KPIs, exceptions, queue), Consumers, Merchants, Products, Inventory, Orders, Quotations, Invoices, Payments, Accounting, Offers, Verification, Support, Reports, Settings, Audit Logs.

## 20-34. OPERATIONS, ACCOUNTING, DATABASE & IMPLEMENTATION
- Relational/structured entities with strict RBAC.
- Business logic strictly in server services.
- Integer paise for all monetary values.
- Audit logs for all admin and financial actions.