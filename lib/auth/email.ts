import { Resend } from 'resend'

// Lazy initialization to avoid build-time errors when API key is not set
let resendClient: Resend | null = null

function getResendClient(): Resend {
  if (!resendClient) {
    if (!process.env.RESEND_API_KEY) {
      throw new Error('RESEND_API_KEY environment variable is not set')
    }
    resendClient = new Resend(process.env.RESEND_API_KEY)
  }
  return resendClient
}

const FROM_EMAIL = process.env.FROM_EMAIL || 'noreply@forefront.consulting'
const APP_URL = process.env.NEXTAUTH_URL || 'http://localhost:3000'

/**
 * Send email verification link
 */
export async function sendVerificationEmail(email: string, token: string, name?: string) {
  const verifyUrl = `${APP_URL}/verify-email?token=${token}`

  try {
    await getResendClient().emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: 'Verify your email - FFNT Strategy Copilot',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1e40af;">Welcome to Forefront Strategy Copilot</h2>
          <p>Hi ${name || 'there'},</p>
          <p>Thank you for registering. Please verify your email address by clicking the button below:</p>
          <p style="text-align: center; margin: 30px 0;">
            <a href="${verifyUrl}"
               style="background-color: #1e40af; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
              Verify Email
            </a>
          </p>
          <p>Or copy and paste this link into your browser:</p>
          <p style="color: #6b7280; word-break: break-all;">${verifyUrl}</p>
          <p>This link will expire in 24 hours.</p>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
          <p style="color: #9ca3af; font-size: 12px;">
            If you didn't create an account, you can safely ignore this email.
          </p>
        </div>
      `,
    })
    return { success: true }
  } catch (error) {
    console.error('Failed to send verification email:', error)
    return { success: false, error }
  }
}

/**
 * Send approval notification email
 */
export async function sendApprovalEmail(email: string, name?: string) {
  const loginUrl = `${APP_URL}/login`

  try {
    await getResendClient().emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: 'Account Approved - FFNT Strategy Copilot',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #059669;">Your Account Has Been Approved!</h2>
          <p>Hi ${name || 'there'},</p>
          <p>Great news! Your account has been approved by an administrator.</p>
          <p>You can now log in and start using Forefront Strategy Copilot.</p>
          <p style="text-align: center; margin: 30px 0;">
            <a href="${loginUrl}"
               style="background-color: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
              Log In Now
            </a>
          </p>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
          <p style="color: #9ca3af; font-size: 12px;">
            Welcome to Forefront Consulting's strategic planning platform.
          </p>
        </div>
      `,
    })
    return { success: true }
  } catch (error) {
    console.error('Failed to send approval email:', error)
    return { success: false, error }
  }
}

/**
 * Send rejection notification email
 */
export async function sendRejectionEmail(email: string, name?: string, reason?: string) {
  try {
    await getResendClient().emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: 'Account Registration Update - FFNT Strategy Copilot',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #dc2626;">Registration Not Approved</h2>
          <p>Hi ${name || 'there'},</p>
          <p>Unfortunately, your account registration was not approved at this time.</p>
          ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
          <p>If you believe this is an error or have questions, please contact our support team.</p>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
          <p style="color: #9ca3af; font-size: 12px;">
            Forefront Consulting
          </p>
        </div>
      `,
    })
    return { success: true }
  } catch (error) {
    console.error('Failed to send rejection email:', error)
    return { success: false, error }
  }
}

/**
 * Send project invitation email
 */
export async function sendInvitationEmail(
  email: string,
  inviterName: string,
  projectName: string,
  invitationToken: string
) {
  const inviteUrl = `${APP_URL}/invite/${invitationToken}`

  try {
    await getResendClient().emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: `You've been invited to collaborate - FFNT Strategy Copilot`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1e40af;">Project Invitation</h2>
          <p>Hi there,</p>
          <p><strong>${inviterName}</strong> has invited you to collaborate on the project:</p>
          <p style="font-size: 18px; color: #1e40af; margin: 20px 0;"><strong>${projectName}</strong></p>
          <p>Click the button below to accept the invitation:</p>
          <p style="text-align: center; margin: 30px 0;">
            <a href="${inviteUrl}"
               style="background-color: #1e40af; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
              Accept Invitation
            </a>
          </p>
          <p>Or copy and paste this link into your browser:</p>
          <p style="color: #6b7280; word-break: break-all;">${inviteUrl}</p>
          <p>This invitation will expire in 7 days.</p>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
          <p style="color: #9ca3af; font-size: 12px;">
            If you weren't expecting this invitation, you can safely ignore this email.
          </p>
        </div>
      `,
    })
    return { success: true }
  } catch (error) {
    console.error('Failed to send invitation email:', error)
    return { success: false, error }
  }
}

/**
 * Send password reset email
 */
export async function sendPasswordResetEmail(email: string, token: string, name?: string) {
  const resetUrl = `${APP_URL}/reset-password?token=${token}`

  try {
    await getResendClient().emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: 'Reset Your Password - FFNT Strategy Copilot',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1e40af;">Password Reset Request</h2>
          <p>Hi ${name || 'there'},</p>
          <p>We received a request to reset your password. Click the button below to create a new password:</p>
          <p style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}"
               style="background-color: #1e40af; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
              Reset Password
            </a>
          </p>
          <p>Or copy and paste this link into your browser:</p>
          <p style="color: #6b7280; word-break: break-all;">${resetUrl}</p>
          <p>This link will expire in 1 hour.</p>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
          <p style="color: #9ca3af; font-size: 12px;">
            If you didn't request a password reset, you can safely ignore this email.
          </p>
        </div>
      `,
    })
    return { success: true }
  } catch (error) {
    console.error('Failed to send password reset email:', error)
    return { success: false, error }
  }
}

/**
 * Generic email sender for custom emails
 */
export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string
  subject: string
  html: string
}) {
  try {
    await getResendClient().emails.send({
      from: FROM_EMAIL,
      to,
      subject,
      html,
    })
    return { success: true }
  } catch (error) {
    console.error('Failed to send email:', error)
    return { success: false, error }
  }
}

/**
 * Send admin notification for new user registration
 */
export async function sendAdminNewUserNotification(
  adminEmail: string,
  newUserName: string,
  newUserEmail: string,
  newUserCompany?: string
) {
  const adminUrl = `${APP_URL}/admin/users`

  try {
    await getResendClient().emails.send({
      from: FROM_EMAIL,
      to: adminEmail,
      subject: 'New User Registration - FFNT Strategy Copilot',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #f59e0b;">New User Awaiting Approval</h2>
          <p>A new user has registered and is awaiting your approval:</p>
          <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Name:</strong> ${newUserName}</p>
            <p><strong>Email:</strong> ${newUserEmail}</p>
            ${newUserCompany ? `<p><strong>Company:</strong> ${newUserCompany}</p>` : ''}
          </div>
          <p style="text-align: center; margin: 30px 0;">
            <a href="${adminUrl}"
               style="background-color: #f59e0b; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
              Review in Admin Dashboard
            </a>
          </p>
        </div>
      `,
    })
    return { success: true }
  } catch (error) {
    console.error('Failed to send admin notification:', error)
    return { success: false, error }
  }
}

/**
 * Send error report notification to platform admins
 */
export async function sendErrorReportNotification(
  adminEmail: string,
  errorDetails: {
    errorCode: string
    errorMessage: string
    userEmail?: string
    page: string
    action: string
    timestamp: string
    userDescription?: string
  }
) {
  try {
    await getResendClient().emails.send({
      from: FROM_EMAIL,
      to: adminEmail,
      subject: `Error Report [${errorDetails.errorCode}] - FFNT Strategy Copilot`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #dc2626;">User Error Report</h2>
          <p>A user has reported an issue on the platform:</p>
          <div style="background-color: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
            <p><strong>Error Code:</strong> ${errorDetails.errorCode}</p>
            <p><strong>Error Message:</strong> ${errorDetails.errorMessage}</p>
          </div>
          <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Page:</strong> ${errorDetails.page}</p>
            <p><strong>Action:</strong> ${errorDetails.action}</p>
            ${errorDetails.userEmail ? `<p><strong>User Email:</strong> ${errorDetails.userEmail}</p>` : '<p><strong>User Email:</strong> Not provided</p>'}
            <p><strong>Timestamp:</strong> ${errorDetails.timestamp}</p>
            ${errorDetails.userDescription ? `<p><strong>User Description:</strong> ${errorDetails.userDescription}</p>` : ''}
          </div>
          <p style="color: #6b7280; font-size: 14px;">
            Please investigate this issue and take appropriate action.
          </p>
        </div>
      `,
    })
    return { success: true }
  } catch (error) {
    console.error('Failed to send error report notification:', error)
    return { success: false, error }
  }
}
