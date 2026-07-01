# TravelGenius - Expo App

A production-ready React Native + Expo travel planning application with AI-driven recommendations, booking utilities, real-time notifications, compliance, and personalization.

## Features

### AI-Powered
- **AI Recommendations** - Personalized travel suggestions based on destination, dates, and interests
- **Sentiment Analysis** - Emotion detection from user feedback
- **Smart Pricing** - Predictive price forecasting with booking recommendations
- **Intelligent Notifications** - Context-aware, personalized alerts respecting user preferences

### Experience Modules
- 40+ dedicated travel screens (flights, lounges, insurance, visa info, phrasebook, eSIM, journaling, and more)
- Enhanced onboarding and profile flows
- Trip planning, checklists, history, and booking checkout experiences
- Reusable animated UI components and richer theming utilities

### Booking Management
- Create and manage multiple trips
- Track flight, hotel, and activity bookings
- Automatic deadline reminders (check-in, payment deadlines)
- Multi-currency support

### Payment Processing
- Stripe integration for secure payments
- Support for credit cards and digital wallets
- Payment refunds and invoice tracking

### Smart Notifications
- Real-time push notifications
- Quiet hours configuration (default 22:00-08:00)
- Per-notification-type toggle
- Email and SMS support ready

### Security & Compliance
- Custom JWT authentication (15-min access token + 365-day rotating refresh token)
- Persistent login sessions — users stay signed in until they manually log out
- bcryptjs password hashing (cost factor 12)
- Account lockout after repeated failed login attempts
- Email verification on sign-up
- Secure password reset via SHA-256 single-use tokens
- GDPR right-to-erasure (delete account with full data wipe)
- UK GDPR compliant legal docs: Privacy Policy, Terms of Service, Cookie Policy, AUP, DPA
- Cookie consent banner with granular accept/decline
- express-rate-limit (global + per-route)
- Helmet.js (HSTS, CSP, referrer policy)
- Input validation on all auth routes (express-validator)
- Row-level security (RLS) Supabase policies
- Environment-based configuration — no secrets in code

---

## Architecture

```
Frontend (React Native + Expo)
   ↓
Service Layer (API + AI + Notifications)
   ↓
Supabase
    ├── Auth
    ├── Profiles
    ├── Trips
    ├── Bookings
    └── Notification Settings
    ↓
External APIs
├── OpenAI
├── Stripe SDKs
└── Travel / utility providers (configured per feature)
```

---

## Quick Start

### Prerequisites
- Node.js 16+
- npm or yarn
- Supabase account
- Stripe account
- OpenAI API key

### Installation

1. **Clone and install dependencies**
   ```bash
   cd travel-planner
   npm install
   ```

2. **Create environment file**
   ```bash
   cp .env.example .env
   ```

3. **Get credentials**
   - Supabase: https://app.supabase.com
   - OpenAI: https://platform.openai.com
   - Stripe: https://stripe.com

4. **Deploy database schema (if needed)**
   - Go to Supabase SQL Editor
   - Copy entire `supabase/schema.sql`
   - Paste and execute

5. **Update .env file**
   - Add Supabase URL and keys
   - Add OpenAI API key
   - Add Stripe keys

6. **Start the app**
   ```bash
   npm start
   # Scan QR code with Expo Go
   ```

---

## Documentation

- [Installation Guide](./INSTALLATION_GUIDE.md) - Detailed setup instructions
- [Real Implementation Summary](./REAL_IMPLEMENTATION_SUMMARY.md) - What's been upgraded
- [Supabase Schema](./supabase/schema.sql) - Database structure
- [Architecture](./ARCHITECTURE.md) - Frontend and services design notes

---

## Environment Variables

### Frontend (`.env`)
```env
EXPO_PUBLIC_SUPABASE_URL=your_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_key
EXPO_PUBLIC_OPENAI_API_KEY=sk_...
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

---

## API Endpoints

### Trips
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/trips` | List user's trips |
| POST | `/api/trips` | Create new trip |
| GET | `/api/trips/:id` | Get trip details |
| PUT | `/api/trips/:id` | Update trip |
| DELETE | `/api/trips/:id` | Delete trip |
| GET | `/api/trips/upcoming` | Upcoming trips |
| GET | `/api/trips/active` | Active trips |

### Bookings
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/bookings` | List bookings |
| POST | `/api/bookings` | Create booking |
| GET | `/api/bookings/:id` | Get booking |
| PUT | `/api/bookings/:id` | Update booking |
| DELETE | `/api/bookings/:id` | Cancel booking |
| GET | `/api/bookings/trip/:tripId` | Trip bookings |

### Profile
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/profile` | Get user profile |
| PUT | `/api/profile` | Update profile |

---

## Usage Examples

### Create a Trip
```typescript
// Frontend
const response = await fetch('http://localhost:3001/api/trips', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    name: 'Europe Summer Vacation',
    destination: 'Paris',
    start_date: '2024-07-01',
    end_date: '2024-07-15',
    budget: 5000,
    travelers: 2
  })
});
```

### Get AI Recommendations
```typescript
import { AIService } from './services/aiService';

const recommendations = await AIService.getPersonalizedRecommendations(
  userId,
  'Paris',
  { start: '2024-07-01', end: '2024-07-15' },
  ['museums', 'restaurants', 'architecture'],
  250 // per day budget
);
```

### Check Flight Prices
```typescript
const prices = await PriceAlertService.checkFlightPrices(
  'LAX',
  'CDG',
  '2024-07-01'
);
```

---

##  Security Features

- **RLS Policies** - Users can only access their own data
- **JWT Tokens** - Secure API authentication
- **HTTPS Only** - TLS encryption recommended for production
- **Environment Variables** - No secrets in code
- **Input Validation** - All endpoints validate input
- **CORS Protection** - Configurable CORS origins

---

## Database Schema

### profiles
```
- id (UUID, PK, FK to auth.users)
- full_name (text)
- phone (text)
- bio (text)
- location (text)
- created_at (timestamptz)
- updated_at (timestamptz)
```

### trips
```
- id (UUID, PK)
- user_id (UUID, FK)
- name (text)
- destination (text)
- start_date (date)
- end_date (date)
- budget (decimal)
- status (planning|confirmed|ongoing|completed)
- created_at (timestamptz)
- updated_at (timestamptz)
```

### bookings
```
- id (UUID, PK)
- user_id (UUID, FK)
- trip_id (UUID, FK)
- provider (text)
- reference (text)
- amount (decimal)
- currency (text)
- status (pending|confirmed|cancelled)
- created_at (timestamptz)
- updated_at (timestamptz)
```

### notification_settings
```
- user_id (UUID, PK, FK)
- push_enabled (boolean)
- email_enabled (boolean)
- sms_enabled (boolean)
- price_alerts (boolean)
- booking_reminders (boolean)
- quiet_hours_enabled (boolean)
- quiet_start (time)
- quiet_end (time)
- created_at (timestamptz)
- updated_at (timestamptz)
```

---

## Troubleshooting

### App won't start
```bash
# Check Node version
node --version  # Should be 16+

# Install dependencies
npm install

# Start Expo
npm start
```

### Supabase connection error
- Verify `SUPABASE_URL` and `SUPABASE_ANON_KEY` in .env
- Check Supabase project status
- Ensure schema.sql was executed

### RLS policy errors
- Go back to Supabase SQL Editor
- Re-run `supabase/schema.sql`
- Verify "Row Level Security" is enabled

### OpenAI API errors
- Verify API key is valid
- Check API usage quota
- Ensure the key has access to the configured model

---

## Performance Tips

- Use pagination for large result sets (default limit 50)
- Index frequently queried columns
- Cache AI recommendations for 24 hours
- Batch notification sends
- Use CDN for static assets

---

## Roadmap

- [x] Group trip management
- [x] Expense splitting
- [x] Offline mode
- [x] Web support (Expo web target)
- [x] Social / community feed
- [ ] Social sharing (deep links)
- [ ] Mobile app store release (iOS/Android)
- [ ] Real-time collaboration
- [ ] Advanced analytics dashboard

---

## License

MIT License - See LICENSE file for details

---

## Contributing

Contributions welcome! Please follow:
1. TypeScript strict mode
2. Component composition patterns
3. Test coverage > 80%
4. Conventional commits

---

## Support

- Docs: Check `/docs` folder
- Issues: GitHub Issues
- Email: support@travelplanner.app

---

## What's New

**v2.0 - Security, Compliance & UX polish**
- Persistent login sessions — users stay signed in indefinitely (like Facebook/Instagram), no unexpected logouts
- Fixed silent token refresh failure that caused accounts to reset to default after 15 minutes
- Full authentication backend: email verification, password reset, account lockout, GDPR account deletion
- UK GDPR legal suite: Cookie Policy, Acceptable Use Policy, Data Processing Agreement
- Cookie consent banner with animated slide-in and granular accept/decline
- eSIM providers (Airalo, Holafly, Nomad) now show real branded colour badges instead of emojis
- Browser polish: removed yellow focus ring and blue autofill tint on all input fields
- Winston structured logging with daily rotation and separate audit log
- SendGrid transactional email integration (verification, password reset, deletion confirmation)
- express-rate-limit, Helmet.js HSTS/CSP, enforced HTTPS in production

**v1.0 - Expanded app experience**
- 40+ feature screens across discovery, booking, documents, safety, and utilities
- Reusable animated UI components (AnimatedPressable, AnimatedProgressBar, SkeletonLoader, SwipeableRow)
- Caching, image handling, rate limiting, and typography utilities
- Smart notification orchestration and AI workflows
- Supabase edge function integrations

---

Built with React Native, Expo, and Supabase
