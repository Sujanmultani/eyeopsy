# EYEOPSY RULES (agent har task se pehle padhe)

## Stack
Next.js (App Router) + TypeScript strict, Tailwind, shadcn/ui, Framer Motion,
MongoDB Atlas + Mongoose, Zod, Razorpay, Nodemailer/Resend, Cloudinary (private).

## Non-negotiable
1. Business logic (price, GST, MOQ, trial, offers, permissions) sirf `src/server/services/` me. React components me kabhi nahi.
2. Paisa hamesha integer paise me store/calculate hota hai. Float kabhi nahi.
3. Har API route: auth -> role check -> Zod validation -> service -> audit log. Is order me.
4. Merchant ka koi bhi query `merchantId` se filter hoga (ownership check). ID guess karke dusre ka data na mile.
5. Order/stock/payment/trial changes Mongo transaction ke andar.
6. Financial records append-only. Edit nahi, reversing entry.
7. Password sirf hash (argon2/bcrypt). OTP hashed, 10 min expiry, rate limited.
8. KYC documents kabhi public URL pe nahi. Sirf signed/authorized access.
9. Secrets sirf .env. Client bundle me secret nahi.
10. Pricing/MOQ/trial frontend se kabhi trust nahi hota.
11. UI design hamesha Stitch (`StitchMCP`) tools ke through design / iterate karein.
12. UI work must follow DESIGN.md.

## Style
- Folder: src/app (routes), src/components, src/server/{models,services,validators,lib}, src/lib
- UI: professional minimal, EYEOPSY navy (#002050) + orange (#F26A21), subtle motion, prefers-reduced-motion respect.
- Portal labels: "Merchant Portal", "Admin Portal" (Dashboard word nahi).
- Har module ke saath basic tests (Vitest).
