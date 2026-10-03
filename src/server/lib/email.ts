import nodemailer from "nodemailer";

const isSmtpConfigured = Boolean(
  process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
);

const transporter = isSmtpConfigured
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })
  : null;

export async function sendEmail({
  to,
  subject,
  html,
  text,
}: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<boolean> {
  const from = process.env.SMTP_FROM || 'EYEOPSY <no-reply@eyeopsy.com>';

  if (transporter) {
    try {
      await transporter.sendMail({
        from,
        to,
        subject,
        html,
        text: text || html.replace(/<[^>]+>/g, ""),
      });
      return true;
    } catch (error) {
      console.error("[Email Error]: Failed to send email via SMTP", error);
      // Fall through to dev console log
    }
  }

  // Development fallback: print clearly in terminal
  console.log("==================== [DEV EMAIL SIMULATOR] ====================");
  console.log(`To: ${to}`);
  console.log(`Subject: ${subject}`);
  console.log(`Body:\n${text || html.replace(/<[^>]+>/g, " ")}`);
  console.log("===============================================================");
  return true;
}

export async function sendOtpEmail(email: string, otp: string, purpose: string): Promise<boolean> {
  const subject =
    purpose === "login"
      ? "Your EYEOPSY Login OTP"
      : "Verify your email for EYEOPSY Merchant Signup";

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #0B2A5B; margin-bottom: 8px;">EYEOPSY</h2>
      <p style="color: #64748B; margin-top: 0;">Care for Your Vision</p>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
      <p style="font-size: 16px; color: #1e293b;">Use the following verification code to proceed:</p>
      <div style="background-color: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 6px; padding: 16px; text-align: center; margin: 24px 0;">
        <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #F26A21;">${otp}</span>
      </div>
      <p style="font-size: 14px; color: #64748B;">This code is valid for 10 minutes. Do not share this code with anyone.</p>
      <p style="font-size: 12px; color: #94a3b8; margin-top: 32px;">© ${new Date().getFullYear()} EYEOPSY Optical Care Platform. All rights reserved.</p>
    </div>
  `;

  return sendEmail({ to: email, subject, html, text: `Your EYEOPSY OTP is: ${otp}` });
}

export async function sendApplicationReceivedEmail(
  email: string,
  businessName: string,
  applicationId: string
): Promise<boolean> {
  const subject = `EYEOPSY Merchant Application Received — ${applicationId}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #0B2A5B; margin-bottom: 8px;">EYEOPSY</h2>
      <p style="color: #64748B; margin-top: 0;">Merchant Onboarding</p>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
      <p style="font-size: 16px; color: #1e293b;">Dear ${businessName},</p>
      <p style="font-size: 14px; color: #334155; line-height: 1.6;">
        Thank you for submitting your merchant onboarding application with EYEOPSY.
      </p>
      <div style="background-color: #f1f5f9; padding: 12px 16px; border-radius: 6px; margin: 16px 0;">
        <p style="margin: 0; font-size: 14px; color: #0f172a;"><strong>Application ID:</strong> ${applicationId}</p>
        <p style="margin: 4px 0 0 0; font-size: 14px; color: #0f172a;"><strong>Status:</strong> Under Review</p>
      </div>
      <p style="font-size: 14px; color: #334155; line-height: 1.6;">
        Our team will review your business credentials and documents. You will receive an update once the review is complete.
      </p>
    </div>
  `;
  return sendEmail({ to: email, subject, html });
}

export async function sendMerchantApprovalEmail(
  email: string,
  businessName: string,
  merchantCode: string
): Promise<boolean> {
  const subject = `Welcome to EYEOPSY! Your Merchant Account is Approved (${merchantCode})`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #0B2A5B; margin-bottom: 8px;">EYEOPSY</h2>
      <h3 style="color: #16a34a; margin-top: 0;">Application Approved!</h3>
      <p style="font-size: 14px; color: #334155;">Dear ${businessName},</p>
      <p style="font-size: 14px; color: #334155;">
        Congratulations! Your application has been verified and approved. You now have full access to the EYEOPSY Merchant Portal.
      </p>
      <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; padding: 12px 16px; border-radius: 6px; margin: 16px 0;">
        <p style="margin: 0; font-size: 16px; color: #166534;"><strong>Your Merchant Code:</strong> ${merchantCode}</p>
      </div>
      <p style="font-size: 14px; color: #334155;">
        You can log in using your registered email or your merchant code.
      </p>
    </div>
  `;
  return sendEmail({ to: email, subject, html });
}

export async function sendMerchantStatusEmail(
  email: string,
  businessName: string,
  status: "rejected" | "needs_info",
  note: string
): Promise<boolean> {
  const isRejected = status === "rejected";
  const subject = isRejected
    ? "EYEOPSY Merchant Application Update"
    : "EYEOPSY Merchant Application — Action Required";

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #0B2A5B; margin-bottom: 8px;">EYEOPSY</h2>
      <p style="font-size: 14px; color: #334155;">Dear ${businessName},</p>
      <p style="font-size: 14px; color: #334155;">
        ${
          isRejected
            ? "Your merchant application could not be approved at this time."
            : "Our verification team requires additional information to process your application."
        }
      </p>
      <div style="background-color: #fff7ed; border-left: 4px solid #f97316; padding: 12px 16px; margin: 16px 0;">
        <p style="margin: 0; font-size: 14px; color: #9a3412;"><strong>Reviewer Note:</strong> ${note}</p>
      </div>
    </div>
  `;
  return sendEmail({ to: email, subject, html });
}
