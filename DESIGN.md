# EYEOPSY DESIGN SYSTEM SPECIFICATION (DESIGN.md)

This design system is extracted directly from the approved Eyeopsy Home Page (`src/app/page.tsx` and its components).
All UI work across Public, Merchant Portal, and Admin Portal surfaces must adhere strictly to these tokens, patterns, and component rules.

---

## 1. Color Tokens & Palette

### Primary & Brand Colors
- **Brand Navy**: `#002050` (Headings, portal sidebar, navigation bars, primary text emphasis)
- **Brand Orange**: `#F26A21` (Primary CTA pill buttons, active state indicators, accent lines, headline highlights)
- **Brand Orange Hover**: `#D9560F` (Hover / active state for orange CTAs)
- **Deep Navy Contrast**: `#001738` (Deep sidebar background / dark mode headers)

### Text Colors
- **Headings**: `#002050` (Navy, extra-bold)
- **Eyebrow Label**: `#2C4868` (Small uppercase, tracking 0.2em, font-bold)
- **Body Text**: `#44546C` (Clean, legible slate-gray for paragraphs and readable data)
- **Muted Text**: `#6B7A90` (Captions, timestamps, secondary labels)
- **White / Contrast**: `#FFFFFF`

### Surface & Border Tokens
- **Surface White**: `#FFFFFF` (Default cards, elevated sheets, main panels)
- **Surface Soft**: `#F5F8FC` (Page backgrounds, secondary panels, table zebra/hover)
- **Border Default**: `#E4E8EF` (Card borders, dividers, subtle separators)
- **Border Subtle**: `#EDF2F7` (Inner table gridlines, quiet borders)
- **Icon Circle Border**: `#E4E4E8` (Circular badge and feature borders)

### Status Tokens (State & Tints)
- **Success**: `#1E8E5A` | Light Tint: `#ECFDF5` | Border Tint: `#A7F3D0`
- **Warning**: `#D98A00` | Light Tint: `#FFFBEB` | Border Tint: `#FDE68A`
- **Danger**: `#D64545` | Light Tint: `#FEF2F2` | Border Tint: `#FECACA`
- **Info**: `#2563EB` | Light Tint: `#EFF6FF` | Border Tint: `#BFDBFE`
- **Neutral / Draft**: `#6B7A90` | Light Tint: `#F1F5F9` | Border Tint: `#E2E8F0`

---

## 2. Radii & Shadows

### Border Radii
- **Pill (Buttons & Badges)**: `9999px` (`rounded-full`) — used for all primary & secondary action buttons, status pills, category pills.
- **Card**: `16px` (`rounded-2xl` / `rounded-[16px]`) — standard for cards, metric panels, modals, portal containers.
- **Input & Form Field**: `12px` (`rounded-xl` / `rounded-[12px]`) — text inputs, selects, dropdowns.
- **Badge / Chip**: `9999px` (`rounded-full`)
- **Icon Circle**: `9999px` (`rounded-full`)

### Shadows
- **Card Soft Shadow**: `0 8px 24px rgba(0, 32, 80, 0.06)`
- **Elevated Hover Shadow**: `0 12px 32px rgba(0, 32, 80, 0.10)`
- **CTA Orange Shadow**: `0 10px 24px rgba(242, 106, 33, 0.35)`
- **Modal / Floating Shadow**: `0 20px 48px rgba(0, 32, 80, 0.15)`

---

## 3. Typography & Hierarchy

- **Font Family**: Inter (`var(--font-inter), sans-serif`)
- **Headings**:
  - `H1` / Page Titles: `32px` to `48px`, font-black / extra-bold `#002050`, with optional key phrase in `#F26A21` on the second line.
  - `H2` / Section Headings: `24px` to `30px`, font-extrabold `#002050`.
  - `H3` / Card Titles: `18px` to `20px`, font-bold `#002050`.
- **Eyebrow Label**:
  - Small uppercase (`text-xs` or `11px-12px`), tracking `0.2em` (`tracking-[0.2em]`), font-bold, color `#2C4868`.
- **Body & Captions**:
  - Body: `14px` to `16px`, regular/medium `#44546C`.
  - Muted: `12px` to `13px`, medium `#6B7A90`.

---

## 4. UI Patterns & Components

### Buttons
- **Primary**: Pill button, `#F26A21` background, white text, bold, hover `#D9560F`, CTA shadow `0 10px 24px rgba(242,106,33,.35)`. Optional `ArrowRight` icon. Min height 44px.
- **Secondary**: Pill button, transparent background with 1.5px `#002050` outline, `#002050` text, hover `#F5F8FC`. Min height 44px.
- **Ghost**: Transparent background, `#002050` text, hover bg `#F5F8FC`.
- **Destructive**: Pill button, `#D64545` or light tint `#FEF2F2` with `#D64545` text.

### IconCircle Feature Item
- White circular badge (`w-12 h-12` or `w-14 h-14`), light border `#E4E4E8` / `#002050`/20, centered Lucide stroke icon, with a 2-line centered label below.

### StatusChip / Badge
- Universal badge supporting all system statuses (Orders, Payments, Quotations, Merchant KYC, Support Tickets) with consistent color mappings, light tint background, and matching text.

### Portal Shell
- **Left Sidebar**: Deep Navy `#002050` with white text, brand logo at the top. Active route has a 3px `#F26A21` left indicator bar and soft white/navy highlight (`bg-white/10`).
- **Top Bar**: Clean surface `#FFFFFF` with border-b `#E4E8EF`, global search, notification bell, user avatar, and merchant name/code.
- **Terminology**: Always use **"Merchant Portal"** and **"Admin Portal"**. Never use the word "Dashboard" as the primary navigation label.
