# OAuth Setup Guide

This guide explains how to set up Google and LinkedIn OAuth providers for the Strategic Planning Platform.

## Prerequisites

- Access to Google Cloud Console
- Access to LinkedIn Developer Portal
- Environment variable access on Vercel

## Google OAuth Setup

### 1. Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Navigate to "APIs & Services" > "Credentials"

### 2. Configure OAuth Consent Screen

1. Go to "OAuth consent screen"
2. Choose "External" user type
3. Fill in required fields:
   - App name: "Forefront Strategic Planning"
   - User support email: your email
   - Developer contact: your email
4. Add scopes:
   - `email`
   - `profile`
   - `openid`
5. Add test users if in testing mode

### 3. Create OAuth Credentials

1. Go to "Credentials"
2. Click "Create Credentials" > "OAuth client ID"
3. Application type: "Web application"
4. Name: "Forefront Strategic Planning"
5. Authorized JavaScript origins:
   - `http://localhost:3000` (development)
   - `https://your-domain.com` (production)
6. Authorized redirect URIs:
   - `http://localhost:3000/api/auth/callback/google` (development)
   - `https://your-domain.com/api/auth/callback/google` (production)
7. Save the Client ID and Client Secret

### 4. Add Environment Variables

```env
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
```

## LinkedIn OAuth Setup

### 1. Create a LinkedIn App

1. Go to [LinkedIn Developer Portal](https://www.linkedin.com/developers/)
2. Click "Create App"
3. Fill in:
   - App name: "Forefront Strategic Planning"
   - LinkedIn Page: Create or select one
   - Privacy policy URL: your privacy policy URL
   - App logo: upload logo

### 2. Configure OAuth Settings

1. Go to your app's "Auth" tab
2. Add OAuth 2.0 scopes:
   - `r_liteprofile` (required for Sign In with LinkedIn)
   - `r_emailaddress` (required for email)
3. Add Authorized redirect URLs:
   - `http://localhost:3000/api/auth/callback/linkedin` (development)
   - `https://your-domain.com/api/auth/callback/linkedin` (production)

### 3. Get Credentials

1. Go to "Auth" tab
2. Copy Client ID and Client Secret

### 4. Add Environment Variables

```env
LINKEDIN_CLIENT_ID=your_client_id
LINKEDIN_CLIENT_SECRET=your_client_secret
```

## Update Auth Configuration

After obtaining credentials, update `lib/auth/auth.ts` to add the OAuth providers:

```typescript
import GoogleProvider from 'next-auth/providers/google'
import LinkedInProvider from 'next-auth/providers/linkedin'

// Add to providers array:
providers: [
  // ... existing CredentialsProvider

  GoogleProvider({
    clientId: process.env.GOOGLE_CLIENT_ID!,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
  }),

  LinkedInProvider({
    clientId: process.env.LINKEDIN_CLIENT_ID!,
    clientSecret: process.env.LINKEDIN_CLIENT_SECRET!,
  }),
]
```

## Environment Variables Summary

Add these to your `.env.local` (development) and Vercel (production):

```env
# Auth
NEXTAUTH_URL=https://your-domain.com
NEXTAUTH_SECRET=generate-a-secure-secret

# Google OAuth (optional)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# LinkedIn OAuth (optional)
LINKEDIN_CLIENT_ID=
LINKEDIN_CLIENT_SECRET=

# Email (Resend)
RESEND_API_KEY=
FROM_EMAIL=noreply@your-domain.com
```

## Generating NEXTAUTH_SECRET

Run this command to generate a secure secret:

```bash
openssl rand -base64 32
```

## Testing OAuth

1. Start the development server: `npm run dev`
2. Go to `/login`
3. Click "Continue with Google" or "Continue with LinkedIn"
4. Complete the OAuth flow
5. Verify the user is created in your database

## Notes

- OAuth users still require admin approval before accessing the platform
- OAuth users can later add a password for email/password login
- Existing email/password users can link their OAuth accounts

## Troubleshooting

### "redirect_uri_mismatch" Error
- Verify the redirect URI exactly matches in your OAuth provider settings
- Check for trailing slashes

### "invalid_client" Error
- Verify Client ID and Secret are correct
- Check environment variables are loaded

### User Not Created
- Check database connection
- Verify Prisma client is generated
- Check server logs for errors
