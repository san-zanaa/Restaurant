# Next.js template

This is a Next.js template with shadcn/ui.

## Admin console

A large-screen admin dashboard lives at `/admin`, with the navigation sidebar on
the left (shadcn `sidebar`, collapsible with `Ctrl/Cmd + B`). It covers every
area of the app: overview, orders, menu management, owner approvals, tables,
staff, users & roles, and settings.

**1. Create the first admin account** (there is no way to self-register as one):

```bash
npm run create-admin -- admin@yourrestaurant.com
```

Existing accounts are promoted to `admin`; new accounts are created and
promoted. A password is generated and printed if you do not pass one.

**2. Sign in** at `/signin` and select **Admin**.

Notes:

- The `admin` role passes every guard in the app (`requireManager`,
  `requireOwner`, `requireWaiter`), so admins can use the manager and staff
  areas too.
- In `next dev` all staff guards are bypassed, so `/admin` opens without a
  sign-in locally — exactly like `/manager` and `/waiter`.
- Role changes are made from **Users & roles** in the dashboard; the account's
  sessions are revoked immediately on any change.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button";
```
