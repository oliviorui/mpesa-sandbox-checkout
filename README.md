# M-Pesa Sandbox Checkout

A Next.js application demonstrating simulated M-Pesa payment flows using the open-source [`@oliviorui/mpesa-node-sdk`](https://github.com/oliviorui/mpesa-node-sdk).

Built as an educational and development sandbox focused on Mozambique.

## Features

- Simulated M-Pesa checkout
- Mozambique phone number validation
- Payment status transitions (`pending`, `success`, `failed`)
- Transaction lookup
- Mock transaction history
- Automated browser and API tests with Playwright
- Responsive interface built with Next.js and Tailwind CSS

## Important notice

**This application is a payment simulator.**

It does not connect to the live M-Pesa gateway, process real financial transactions, or transfer money.

The application uses the SDK's in-memory mock payment service. Transaction history is temporary and is not intended for production financial records.

## Tech stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- Playwright
- `@oliviorui/mpesa-node-sdk`

## Getting started

**Requirements:** Node.js 22 or later and npm.

Clone the repository and install dependencies:

```bash
npm ci
```

Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Testing

Install the Chromium browser used by Playwright:

```bash
npx playwright install chromium
```

Run the complete test suite:

```bash
npx playwright test
```

Run tests with a visible browser:

```bash
npx playwright test --headed
```

Create a production build:

```bash
npm run build
```

## API endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/checkout` | Create a simulated payment |
| GET | `/api/checkout/:id` | Retrieve a mock transaction (development only) |
| PATCH | `/api/checkout/:id` | Simulate a transaction status change (development only) |
| GET | `/api/checkout/history` | List mock transactions (development only) |

The current payment creation endpoint is also a mock operation. The application is not ready to be deployed as a public multi-user payment service.

## SDK dependency

Until the SDK is published to the npm registry, this project installs a packaged SDK release from the `vendor/` directory.

## License

See the repository's license file, if provided.
