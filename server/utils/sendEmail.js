/**
 * Email Dispatch Utility
 * Sends transactional emails via Nodemailer with SMTP configuration.
 * Development Fallback: If SMTP credentials are not set, outputs the reset link
 * directly to the server console so developers can test seamlessly.
 */
const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
  const { email, subject, message, resetUrl } = options;

  // Check if SMTP is configured in environment
  const isSmtpConfigured =
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS;

  if (isSmtpConfigured) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT || 587,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      const mailOptions = {
        from: process.env.EMAIL_FROM || 'BugTracker <noreply@bugtracker.com>',
        to: email,
        subject,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #dfe1e6; rounded: 8px;">
            <h2 style="color: #0052cc;">BugTracker Password Reset</h2>
            <p>${message}</p>
            <div style="margin: 25px 0;">
              <a href="${resetUrl}" style="background-color: #0052cc; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                Reset Password
              </a>
            </div>
            <p style="font-size: 12px; color: #6b778c;">
              This link is valid for 15 minutes. If you did not request a password reset, you can safely ignore this email.
            </p>
            <p style="font-size: 11px; color: #97a0af;">
              Or copy and paste this link into your browser:<br/>
              <span style="color: #0052cc;">${resetUrl}</span>
            </p>
          </div>
        `,
      };

      await transporter.sendMail(mailOptions);
      console.log(`[Email Service] Reset link email sent to ${email}`);
      return;
    } catch (err) {
      console.warn(`[Email Service Warning] SMTP delivery failed: ${err.message}. Falling back to console output.`);
    }
  }

  // Development Fallback: Print reset URL in server console
  console.log('\n' + '='.repeat(68));
  console.log('📬 [DEVELOPMENT FALLBACK] PASSWORD RESET LINK');
  console.log(`   To: ${email}`);
  console.log(`   Subject: ${subject}`);
  console.log(`   Reset URL: ${resetUrl}`);
  console.log(`   Expiry: 15 minutes`);
  console.log('='.repeat(68) + '\n');
};

module.exports = sendEmail;
