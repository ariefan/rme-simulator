# Authentication Setup Guide

This guide explains how to set up and use the authentication system in the RME Simulator.

## Prerequisites

1. Node.js and pnpm installed
2. Project dependencies installed (`pnpm install`)

## Setup Steps

### 1. Configure Environment Variables

Copy the example environment file:

```bash
cp .env.example .env.local
```

Edit `.env.local` and set the following variables:

```env
# Generate a secure random secret (you can use: openssl rand -base64 32)
BETTER_AUTH_SECRET=your-secret-key-here-replace-with-random-string
BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_BETTER_AUTH_URL=http://localhost:3000
```

**Important:** For production, use a strong random secret!

### 2. Set Up the Database

Push the database schema to create the required tables:

```bash
pnpm db:push
```

This will create:
- User authentication tables (user, session, account, verification)
- Case management tables (cases, timeline_days, scaffolding_steps, etc.)

### 3. Start the Development Server

```bash
pnpm dev
```

The application will be available at [http://localhost:3000](http://localhost:3000)

## Authentication Flow

### Pages

1. **Landing Page** (`/`)
   - Public homepage with information about RME Simulator
   - "Login" button in header
   - Automatically redirects to `/dashboard` if user is already logged in

2. **Login/Register Page** (`/login`)
   - Tabbed interface for login and registration
   - Login requires: email and password
   - Registration requires: name, email, and password (minimum 8 characters)
   - Automatically redirects to `/dashboard` upon successful authentication

3. **Dashboard** (`/dashboard`)
   - Protected page - requires authentication
   - Displays welcome message with user's name
   - Shows user statistics (cases completed, in progress, average score)
   - User menu in header with:
     - Profile option
     - Settings option
     - Logout option

### User Registration

New users can register with:
- Full name
- Valid email address
- Password (minimum 8 characters)
- Password confirmation

The system validates:
- Email format
- Password length
- Password match

### Login

Existing users can log in with:
- Email address
- Password

### Logout

Users can log out from the dashboard by:
1. Clicking their avatar in the top-right corner
2. Selecting "Log out" from the dropdown menu

## Authentication Architecture

### Technologies Used

- **Better Auth** - Modern authentication library for Next.js
- **Drizzle ORM** - Type-safe database ORM
- **SQLite** - Local database (can be changed to PostgreSQL/MySQL in production)
- **Next.js App Router** - For routing and server components
- **React Hook Form** - For form validation (via Better Auth client)

### Key Files

- `lib/auth.ts` - Server-side auth configuration
- `lib/auth-client.ts` - Client-side auth hooks
- `app/api/auth/[...all]/route.ts` - Auth API endpoints
- `db/schema/auth.ts` - Auth database schema
- `app/(auth)/login/page.tsx` - Login/register page
- `app/dashboard/page.tsx` - Protected dashboard page

### Security Features

- Secure password hashing
- Session management with secure cookies
- CSRF protection
- Email verification ready (disabled by default, can be enabled)
- Environment-based configuration

## Customization

### Email Verification

To enable email verification, update `lib/auth.ts`:

```typescript
export const auth = betterAuth({
  // ...
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true, // Change to true
  },
  // ...
});
```

You'll also need to configure an email provider.

### Adding OAuth Providers

To add OAuth providers (Google, GitHub, etc.), refer to the [Better Auth documentation](https://better-auth.com/docs).

## Troubleshooting

### "BETTER_AUTH_SECRET is not defined"

Make sure you've created `.env.local` with the required environment variables.

### Database errors

Run `pnpm db:push` to ensure all tables are created.

### Session not persisting

Check that cookies are enabled in your browser and that the `BETTER_AUTH_URL` matches your actual URL.

## Next Steps

After setting up authentication:
1. Add case data to the database
2. Implement case viewing and interaction
3. Add progress tracking functionality
4. Implement quiz features
