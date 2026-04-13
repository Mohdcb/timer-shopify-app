# Countdown Timer + Analytics for Shopify

A Shopify app that allows merchants to create countdown timers for promotions with product/collection targeting and analytics tracking.

## Features

- Create countdown timers with fixed end dates or evergreen (per-visitor) durations
- Target timers to specific products or collections using Shopify Resource Picker
- Analytics tracking for impressions and add-to-cart clicks
- Theme app extension with customizable styling in Shopify Theme Editor
- Modern admin dashboard built with Shopify Polaris
- Product/collection targeting - show timer only on selected products or collections
- Demo mode in Theme Editor for easy customization

## Tech Stack

- **Backend**: Node.js, Express, MongoDB, Mongoose
- **Frontend**: React, Shopify Polaris, Shopify App Bridge
- **Theme Extension**: Liquid, JavaScript
- **Authentication**: Shopify OAuth via @shopify/shopify-api
- **Deployment**: Shopify CLI, App Proxy for storefront API

## Prerequisites

- Node.js (v18 or higher)
- MongoDB instance (local or cloud)
- Shopify Partner account
- Development store for testing

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables:
   ```bash
   cp .env.example .env
   ```
4. Configure your MongoDB connection string in `.env`
5. Configure your Shopify API credentials in `.env`

## Development

Start the development server:
```bash
shopify app dev
```

This will:
- Start the Express backend
- Start the Vite frontend dev server
- Bundle the theme extension
- Open the Shopify admin for testing

## Project Structure

```
timer-app/
├── extensions/
│   └── countdown-widget/          # Theme App Extension
│       └── blocks/
│           └── countdown-timer.liquid
├── web/
│   ├── frontend/                   # React admin dashboard
│   │   ├── pages/
│   │   └── components/
│   ├── models/                    # Mongoose schemas
│   │   └── Timer.js
│   ├── routes/                    # Express routes
│   │   └── timerRoutes.js
│   ├── middleware/                # Custom middleware
│   │   └── verifyShop.js
│   └── index.js                   # Backend entry point
└── shopify.app.toml               # Shopify app configuration
```

## API Routes

### Admin Routes (Authenticated)
- `GET /api/timers` - Get all timers for the shop
- `POST /api/timers` - Create a new timer
- `PUT /api/timers/:id` - Update a timer
- `PATCH /api/timers/:id/toggle` - Toggle timer active status
- `DELETE /api/timers/:id` - Delete a timer

### Storefront Routes (Public, via App Proxy)
- `GET /api/timers/storefront/active` - Get active timer for the shop
- `POST /api/timers/storefront/track` - Track analytics events (impression/click)

## Theme Extension Settings

The countdown timer block in the Theme Editor has the following customizable settings:

**Colors:**
- Background color
- Border color
- Title color
- Digit color
- Digit background
- Label color

**Typography:**
- Title font size
- Digit font size

**Container:**
- Corner radius (0-24px)

**Digit Boxes:**
- Corner radius (0-20px)

**Display:**
- Show/hide title

## Deployment

### Environment Variables

Required environment variables:
- `SHOPIFY_API_KEY` - Your Shopify app API key
- `SHOPIFY_API_SECRET` - Your Shopify app API secret
- `SCOPES` - Required OAuth scopes
- `MONGODB_URI` - MongoDB connection string

### Production Deployment

1. Build the frontend:
   ```bash
   cd web/frontend && npm run build
   ```

2. Deploy to your preferred hosting platform (Heroku, Fly.io, Railway, etc.)

3. Set environment variables in production

4. Update app URLs in Shopify Partners dashboard

## License

MIT
