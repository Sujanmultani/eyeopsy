import nodemailer from "nodemailer";

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
}

export function getTransporter() {
  if (!isSmtpConfigured()) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

export function renderBrandedEmailHtml({
  heading,
  subheading = "Care for Your Vision",
  bodyHtml,
}: {
  heading: string;
  subheading?: string;
  bodyHtml: string;
}): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${heading}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F5F8FC; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #44546C;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #F5F8FC; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; background-color: #FFFFFF; border-radius: 16px; border: 1px solid #E4E8EF; overflow: hidden; box-shadow: 0 4px 20px rgba(0, 32, 80, 0.06);">
          <!-- Brand Header -->
          <tr>
            <td style="background-color: #002050; padding: 28px 32px; text-align: left; border-bottom: 3px solid #F26A21;">
              <h1 style="margin: 0; font-size: 24px; font-weight: 900; letter-spacing: 0.05em; color: #FFFFFF; text-transform: uppercase;">EYEOPSY</h1>
              <p style="margin: 4px 0 0 0; font-size: 13px; color: #F5F8FC; opacity: 0.85; letter-spacing: 0.02em;">Care for Your Vision • B2B Optical Platform</p>
            </td>
          </tr>
          <!-- Body Content -->
          <tr>
            <td style="padding: 32px;">
              <h2 style="margin: 0 0 8px 0; font-size: 20px; font-weight: 800; color: #002050;">${heading}</h2>
              ${subheading ? `<p style="margin: 0 0 20px 0; font-size: 13px; color: #6B7A90;">${subheading}</p>` : ""}
              <div style="font-size: 14px; line-height: 1.6; color: #44546C;">
                ${bodyHtml}
              </div>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color: #F5F8FC; padding: 20px 32px; text-align: center; border-top: 1px solid #E4E8EF; font-size: 12px; color: #6B7A90;">
              <p style="margin: 0;">Access your account anytime at the <a href="https://eyeopsy.com/merchant" style="color: #F26A21; text-decoration: none; font-weight: 600;">Merchant Portal</a></p>
              <p style="margin: 6px 0 0 0;">© ${new Date().getFullYear()} EYEOPSY Optical Care Platform. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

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
  const isProduction = process.env.NODE_ENV === "production";

  const activeTransporter = getTransporter();
  if (activeTransporter) {
    try {
      await activeTransporter.sendMail({
        from,
        to,
        subject,
        html,
        text: text || html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
      });
      return true;
    } catch (error) {
      if (isProduction) {
        throw new Error("[Email Error]: Failed to send email via SMTP in production");
      }
      console.error("[Email Error]: Failed to send email via SMTP", error);
    }
  }

  // In production without working SMTP, throw immediately — never log OTPs/emails to console in production
  if (isProduction) {
    throw new Error(
      "[Security/Email Error]: SMTP is not configured or failed in production. Sending email aborted."
    );
  }

  // Development simulator: runs ONLY when NODE_ENV !== "production"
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
      : purpose === "password_reset"
      ? "Your EYEOPSY Password Reset OTP"
      : "Verify your email for EYEOPSY Merchant Signup";

  const bodyHtml = `
    <p style="font-size: 15px; color: #002050;">Use the following 6-digit verification code to proceed:</p>
    <div style="background-color: #F5F8FC; border: 1.5px dashed #F26A21; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0;">
      <span style="font-size: 34px; font-weight: 800; letter-spacing: 8px; color: #F26A21; font-family: monospace;">${otp}</span>
    </div>
    <p style="font-size: 13px; color: #6B7A90;">This code is valid for 10 minutes. For your security, do not share this code with anyone.</p>
  `;

  const html = renderBrandedEmailHtml({
    heading: "Security Verification Code",
    subheading: purpose === "password_reset" ? "Password Reset Verification" : "One-Time Password (OTP)",
    bodyHtml,
  });

  return sendEmail({
    to: email,
    subject,
    html,
    text: `Your EYEOPSY OTP is: ${otp}. It is valid for 10 minutes.`,
  });
}

export async function sendAdminSecurityAlertEmail({
  to,
  subject,
  ip,
  userAgent,
  time,
}: {
  to: string;
  subject: string;
  ip: string;
  userAgent: string;
  time: string;
}): Promise<boolean> {
  const bodyHtml = `
    <p style="font-size: 15px; color: #002050;">A new sign-in was detected on your administrator account:</p>
    <div style="background-color: #F5F8FC; border-left: 4px solid #F26A21; padding: 14px 18px; border-radius: 0 12px 12px 0; margin: 20px 0;">
      <p style="margin: 0; font-size: 13px; color: #002050;"><strong>IP Address:</strong> ${ip}</p>
      <p style="margin: 6px 0 0 0; font-size: 13px; color: #002050;"><strong>Browser / Client:</strong> ${userAgent}</p>
      <p style="margin: 6px 0 0 0; font-size: 13px; color: #002050;"><strong>Time:</strong> ${time}</p>
    </div>
    <p style="font-size: 13px; color: #6B7A90;">If this was you, no action is needed. If you did not sign in, please immediately reset your password and notify the technical team.</p>
  `;
  const html = renderBrandedEmailHtml({
    heading: "Security Alert: New Sign-in",
    subheading: "Admin Access Verification",
    bodyHtml,
  });
  return sendEmail({
    to,
    subject,
    html,
    text: `Security Alert: New sign-in detected from IP ${ip} at ${time}.`,
  });
}

export async function sendPasswordChangedNoticeEmail(email: string): Promise<boolean> {
  const bodyHtml = `
    <p style="font-size: 15px; color: #002050;">Your EYEOPSY account password was recently changed.</p>
    <p style="font-size: 14px; color: #44546C;">All active sessions have been invalidated as a precaution. You can now log in using your new credentials.</p>
    <p style="font-size: 13px; color: #D64545;">If you did not perform this change, please contact EYEOPSY support immediately.</p>
  `;
  const html = renderBrandedEmailHtml({
    heading: "Password Changed Successfully",
    subheading: "Security Notification",
    bodyHtml,
  });
  return sendEmail({
    to: email,
    subject: "Your EYEOPSY Password Has Been Changed",
    html,
    text: "Your EYEOPSY account password was recently changed. If you did not make this change, contact support immediately.",
  });
}

export async function sendApplicationReceivedEmail(
  email: string,
  businessName: string,
  applicationId: string
): Promise<boolean> {
  const subject = `EYEOPSY Merchant Application Received — ${applicationId}`;
  const bodyHtml = `
    <p style="font-size: 15px; color: #002050;">Dear <strong>${businessName}</strong>,</p>
    <p style="font-size: 14px; color: #44546C; line-height: 1.6;">
      Thank you for submitting your merchant onboarding application with EYEOPSY.
    </p>
    <div style="background-color: #F5F8FC; padding: 16px 20px; border-radius: 12px; border: 1px solid #E4E8EF; margin: 20px 0;">
      <p style="margin: 0; font-size: 14px; color: #002050;"><strong>Application ID:</strong> <span style="font-family: monospace; color: #F26A21;">${applicationId}</span></p>
      <p style="margin: 6px 0 0 0; font-size: 14px; color: #002050;"><strong>Status:</strong> <span style="color: #D98A00; font-weight: 600;">Under Review</span></p>
    </div>
    <p style="font-size: 14px; color: #44546C; line-height: 1.6;">
      Our compliance desk is currently validating your GSTIN, Shop Establishment credentials, and optical trade documentation. We will notify you once review is complete.
    </p>
  `;

  const html = renderBrandedEmailHtml({
    heading: "Application Under Review",
    subheading: "Retailer & Dispensary Onboarding",
    bodyHtml,
  });

  return sendEmail({
    to: email,
    subject,
    html,
    text: `Dear ${businessName}, your EYEOPSY merchant application ${applicationId} has been received and is under review.`,
  });
}

export async function sendMerchantApprovalEmail(
  email: string,
  businessName: string,
  merchantCode: string
): Promise<boolean> {
  const subject = `Welcome to EYEOPSY! Your Merchant Account is Approved (${merchantCode})`;
  const bodyHtml = `
    <p style="font-size: 15px; color: #002050;">Dear <strong>${businessName}</strong>,</p>
    <p style="font-size: 14px; color: #44546C; line-height: 1.6;">
      Congratulations! Your optical dispensary application has been verified and approved. You now have full access to wholesale tier pricing and tax invoices.
    </p>
    <div style="background-color: #ECFDF5; border: 1.5px solid #A7F3D0; padding: 18px 20px; border-radius: 12px; margin: 20px 0;">
      <p style="margin: 0; font-size: 13px; color: #1E8E5A; text-transform: uppercase; font-weight: 700; letter-spacing: 0.05em;">Your Verified Merchant Code</p>
      <p style="margin: 4px 0 0 0; font-size: 22px; font-weight: 800; font-family: monospace; color: #002050;">${merchantCode}</p>
    </div>
    <p style="font-size: 14px; color: #44546C; line-height: 1.6;">
      You can now log in to the <strong>Merchant Portal</strong> using your registered email or merchant code to place orders, request custom quotations, and manage dispatches.
    </p>
  `;

  const html = renderBrandedEmailHtml({
    heading: "Merchant Account Approved",
    subheading: "Welcome to the EYEOPSY Network",
    bodyHtml,
  });

  return sendEmail({
    to: email,
    subject,
    html,
    text: `Congratulations ${businessName}! Your EYEOPSY merchant account is approved. Merchant Code: ${merchantCode}. Log in to your Merchant Portal to get started.`,
  });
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

  const bodyHtml = `
    <p style="font-size: 15px; color: #002050;">Dear <strong>${businessName}</strong>,</p>
    <p style="font-size: 14px; color: #44546C; line-height: 1.6;">
      ${
        isRejected
          ? "Thank you for your interest in EYEOPSY. After careful compliance review, we are unable to approve your merchant application at this time."
          : "Our optical compliance team has reviewed your application and requires additional information or document clarification before proceeding."
      }
    </p>
    <div style="background-color: ${isRejected ? "#FEF2F2" : "#FFFBEB"}; border-left: 4px solid ${isRejected ? "#D64545" : "#F26A21"}; padding: 14px 18px; border-radius: 0 12px 12px 0; margin: 20px 0;">
      <p style="margin: 0; font-size: 12px; font-weight: 700; color: #6B7A90; text-transform: uppercase;">Compliance Desk Remarks</p>
      <p style="margin: 4px 0 0 0; font-size: 14px; font-weight: 600; color: #002050;">${note}</p>
    </div>
    ${
      !isRejected
        ? `<p style="font-size: 14px; color: #44546C;">Please visit the <a href="https://eyeopsy.com/merchant" style="color: #F26A21; font-weight: 600;">Merchant Portal</a> or contact partner support to submit updated records.</p>`
        : ""
    }
  `;

  const html = renderBrandedEmailHtml({
    heading: isRejected ? "Application Status Update" : "Action Required on Application",
    subheading: "Retailer & Dispensary Onboarding",
    bodyHtml,
  });

  return sendEmail({
    to: email,
    subject,
    html,
    text: `Dear ${businessName}, your EYEOPSY application has been updated. Remarks: ${note}`,
  });
}
