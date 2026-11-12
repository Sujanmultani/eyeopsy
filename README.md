# EYEOPSY — Optical Care B2B Platform

EYEOPSY is a dedicated B2B optical commerce platform powering optical retailers and eye-care merchants across India. It supports streamlined merchant onboarding, automated KYC verification, LENZGLOW cleaner distribution, bulk wholesale ordering with quantity-based minimum order rules (MOQ), real-time GST calculation, immutable double-entry stock ledgers, and audit logging.

---

## Setup Guide

### 1. Prerequisites
- **Node.js**: v20 or newer
- **Package Manager**: `npm`
- **Database**: MongoDB Atlas or local MongoDB instance (v6+)

### 2. Environment Variables
Copy `.env.example` to `.env.local` and configure your credentials:

```bash
cp .env.example .env.local
```

Key environment variables:
- `MONGODB_URI`: MongoDB connection string.
- `JWT_SECRET`: Secret key for HMAC-SHA256 session token signing (minimum 32 characters).
- `APP_URL`: Canonical application URL (e.g., `http://localhost:3000`).
- `CRON_SECRET`: Bearer token for scheduled jobs (e.g. `/api/cron/expire-orders`).
- `SMTP_*`: SMTP host, port, credentials, and from-address for transactional emails.
- `CLOUDINARY_*`: Cloudinary credentials for secure authenticated KYC document storage.
- `UPSTASH_*`: Upstash Redis REST credentials for distributed sliding-window rate limiting.

### 3. Database Seeding

Initialize the database with the default Super Admin and the seed catalogue:

```bash
# 1. Seed initial administrator
npm run seed:admin

# 2. Seed catalogue (Categories, LENZGLOW products, lens accessories, and initial stock)
npm run seed:catalogue
```

### 4. Running the Application

```bash
# Run local development server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser:
- **Merchant Portal**: `/merchant`
- **Admin Portal**: `/admin`
- **Merchant Onboarding**: `/merchant/signup`

### 5. Running Tests

Run the full automated test suite using Vitest:

```bash
# Run all unit and integration tests
npm test

# Run tests in watch mode
npm run test:watch
```

### 6. Linting and Type Checking

```bash
# Run ESLint across all TypeScript and TSX files
npm run lint

# Run TypeScript type check
npx tsc --noEmit

# Validate production build bundle
npm run build
```
