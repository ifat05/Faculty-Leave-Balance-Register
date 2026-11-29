const nodemailer = require('nodemailer');

/**
 * Validates whether Gmail SMTP credentials are configured
 */
const isEmailConfigured = () => {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  return Boolean(user && user.trim() && pass && pass.trim());
};

/**
 * Creates Nodemailer transporter for Gmail SMTP
 */
const createTransporter = () => {
  if (!isEmailConfigured()) {
    return null;
  }

  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false, // Upgraded via STARTTLS with strict TLS certificate verification
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    tls: {
      rejectUnauthorized: true, // Strict TLS verification enforced
    },
  });
};

/**
 * Dispatches a password reset OTP email using real Gmail SMTP
 * @param {string} toEmail - Recipient email address
 * @param {string} otp - 6-digit plain text OTP
 * @returns {Promise<{ success: boolean, messageId?: string, accepted?: string[], rejected?: string[], response?: string, error?: string, message?: string }>}
 */
const sendPasswordResetOtp = async (toEmail, otp) => {
  if (!isEmailConfigured()) {
    console.warn('⚠️ [Email Service Warning] EMAIL_USER or EMAIL_PASS is missing in backend/.env.');
    return {
      success: false,
      error: 'EMAIL_CONFIG_MISSING',
      message: 'Email delivery is currently not configured on this server. Please contact the administrator.',
    };
  }

  const transporter = createTransporter();

  const mailOptions = {
    from: `"Faculty Leave Register" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    replyTo: process.env.EMAIL_USER,
    subject: 'Faculty Leave Register - Password Reset OTP',
    priority: 'high',
    headers: {
      'X-Priority': '1',
      'X-MSMail-Priority': 'High',
      'Importance': 'high',
      'X-Mailer': 'Faculty Leave Management System',
    },
    text: `Hello,

You have requested to reset your password for the Faculty Leave Balance Register portal.

Your 6-digit verification code is: ${otp}

This code will expire in 5 minutes.

SECURITY NOTICE:
- Do not share this OTP with anyone under any circumstances.
- College administrators will never ask for your verification code.
- If you did not request this password reset, please ignore this email; your account remains secure.

Sincerely,
Faculty Leave Balance Register Administration`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 580px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background-color: #142B4A; padding: 24px; text-align: center;">
          <h1 style="color: #ffffff; margin: 0; font-size: 20px; font-weight: 700;">Faculty Leave Balance Register</h1>
          <p style="color: #94a3b8; margin: 4px 0 0 0; font-size: 13px;">Academic Administration Portal</p>
        </div>
        <div style="padding: 32px 28px; color: #1e293b; line-height: 1.6;">
          <p style="margin-top: 0; font-size: 15px;">Hello,</p>
          <p style="font-size: 14px; color: #475569;">
            We received a request to reset the password for your institutional account associated with this email address.
          </p>
          <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 20px; text-align: center; margin: 24px 0;">
            <span style="font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; color: #64748b; display: block; margin-bottom: 8px;">Your Verification Code (OTP)</span>
            <span style="font-size: 32px; font-weight: 800; font-family: monospace; letter-spacing: 6px; color: #142B4A; display: inline-block;">${otp}</span>
            <p style="font-size: 12px; color: #e11d48; margin: 10px 0 0 0; font-weight: 600;">⏱️ Valid for 5 minutes only</p>
          </div>
          <div style="background-color: #fff1f2; border-left: 4px solid #f43f5e; padding: 12px 16px; border-radius: 4px; margin: 20px 0; font-size: 13px; color: #9f1239;">
            <strong>Security Notice:</strong> Never share this code with anyone. College staff will never request your verification code.
          </div>
          <p style="font-size: 13px; color: #64748b; margin-bottom: 0;">
            If you did not request a password reset, you can safely ignore this email. Your password will not change until you verify this code.
          </p>
        </div>
        <div style="background-color: #f1f5f9; padding: 16px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0;">
          © ${new Date().getFullYear()} College Administration & Faculty Affairs. All rights reserved.
        </div>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    const wasAccepted = Array.isArray(info.accepted) && info.accepted.some(
      (addr) => addr.toLowerCase() === toEmail.toLowerCase()
    );

    if (!wasAccepted) {
      console.error(`\n❌ [SMTP Recipient Rejected] Address ${toEmail} was not accepted by SMTP. Rejected:`, info.rejected);
      return {
        success: false,
        error: 'RECIPIENT_NOT_ACCEPTED',
        message: `SMTP server did not accept recipient address: ${toEmail}`,
        accepted: info.accepted,
        rejected: info.rejected,
        response: info.response,
      };
    }

    console.log(`\n📧 [Email Sent] OTP delivered to: ${toEmail} | Message ID: ${info.messageId} | SMTP Response: ${info.response}`);
    return {
      success: true,
      messageId: info.messageId,
      accepted: info.accepted,
      rejected: info.rejected,
      response: info.response,
    };
  } catch (error) {
    console.error(`\n❌ [SMTP Delivery Error] Failed to send OTP to ${toEmail}:`, error.message);
    return {
      success: false,
      error: 'SMTP_DELIVERY_FAILED',
      message: `Failed to deliver verification email: ${error.message}`,
    };
  }
};

/**
 * Dispatches an automated unapplied absence reminder email using real Gmail SMTP
 * @param {Object} options
 * @param {string} options.toEmail - Recipient faculty email address
 * @param {string} options.facultyName - Name of the faculty member
 * @param {string} options.absenceDateFormatted - Formatted date string (e.g. 15 Jan 2026)
 * @param {number} options.reminderNumber - Sequential reminder number (1, 2, 3...)
 * @param {number} options.attemptNumber - Delivery attempt number for this reminder (1, 2, 3)
 * @returns {Promise<{ success: boolean, messageId?: string, accepted?: string[], rejected?: string[], response?: string, error?: string }>}
 */
const sendAbsenceReminderEmail = async ({
  toEmail,
  facultyName,
  absenceDateFormatted,
  reminderNumber,
  attemptNumber,
}) => {
  if (!isEmailConfigured()) {
    console.warn('⚠️ [Email Service Warning] EMAIL_USER or EMAIL_PASS is missing in backend/.env.');
    return {
      success: false,
      error: 'EMAIL_CONFIG_MISSING',
      message: 'Email delivery is currently not configured on this server.',
    };
  }

  const transporter = createTransporter();

  const mailOptions = {
    from: `"Faculty Leave Register" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    replyTo: process.env.EMAIL_USER,
    subject: `Reminder #${reminderNumber}: Action Required - Unapplied Absence on ${absenceDateFormatted}`,
    priority: 'high',
    headers: {
      'X-Priority': '1',
      'X-MSMail-Priority': 'High',
      'Importance': 'high',
      'X-Mailer': 'Faculty Leave Management System',
    },
    text: `Dear ${facultyName},

This is an automated notification (Reminder #${reminderNumber}) regarding your recorded absence on ${absenceDateFormatted}.

Our records indicate that no formal leave application has been submitted for this date.

Please log in to the Faculty Leave Balance Register portal as soon as possible and submit a regular leave application:
Portal: http://localhost:5173/leave/apply

If you have already submitted an application, this reminder cadence will automatically resolve.

Sincerely,
Office of the Principal & Academic Administration
Faculty Leave Balance Register`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 580px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background-color: #142B4A; padding: 24px; text-align: center;">
          <h1 style="color: #ffffff; margin: 0; font-size: 20px; font-weight: 700;">Faculty Leave Balance Register</h1>
          <p style="color: #94a3b8; margin: 4px 0 0 0; font-size: 13px;">Academic Administration Portal</p>
        </div>
        <div style="padding: 32px 28px; color: #1e293b; line-height: 1.6;">
          <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px 16px; border-radius: 4px; margin-bottom: 20px; font-size: 14px; color: #92400e;">
            <strong>Reminder #${reminderNumber}:</strong> Action required for unapplied absence.
          </div>
          <p style="margin-top: 0; font-size: 15px;">Dear <strong>${facultyName}</strong>,</p>
          <p style="font-size: 14px; color: #475569;">
            Institutional attendance records indicate an unapplied absence recorded for your profile on <strong>${absenceDateFormatted}</strong>.
          </p>
          <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px 20px; margin: 20px 0;">
            <p style="margin: 0; font-size: 13px; color: #64748b;">Recorded Absence Date</p>
            <p style="margin: 4px 0 0 0; font-size: 18px; font-weight: 700; color: #142B4A;">${absenceDateFormatted}</p>
          </div>
          <p style="font-size: 14px; color: #475569;">
            Please log in to submit your formal leave application to regularize this absence:
          </p>
          <div style="text-align: center; margin: 24px 0;">
            <a href="http://localhost:5173/leave/apply" style="background-color: #142B4A; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: 600; font-size: 14px; display: inline-block;">Submit Leave Application</a>
          </div>
          <p style="font-size: 12px; color: #64748b; margin-bottom: 0;">
            Note: Once your application is submitted, reminder notifications will automatically stop. Reminders repeat every 48 hours until regularized.
          </p>
        </div>
        <div style="background-color: #f8fafc; padding: 16px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8;">
          Faculty Leave Balance Register • Academic Administration System
        </div>
      </div>
    `,
  };

  const info = await transporter.sendMail(mailOptions);
  return {
    success: true,
    messageId: info.messageId,
    accepted: info.accepted,
    rejected: info.rejected,
    response: info.response,
  };
};

/**
 * Verifies SMTP connection to Gmail without sending an email
 */
const verifyEmailConfig = async () => {
  if (!isEmailConfigured()) {
    return { configured: false, ready: false, message: 'EMAIL_USER or EMAIL_PASS is missing in .env' };
  }

  try {
    const transporter = createTransporter();
    await transporter.verify();
    return { configured: true, ready: true, message: 'Gmail SMTP server is ready to deliver messages' };
  } catch (error) {
    return { configured: true, ready: false, message: error.message };
  }
};

module.exports = {
  isEmailConfigured,
  verifyEmailConfig,
  sendPasswordResetOtp,
  sendAbsenceReminderEmail,
};
