# Travel Planner - Production Ready App

A full-stack travel planning application with real AI recommendations, smart pricing, booking management, and personalized notifications.

## Features

### AI-Powered
- **GPT-3.5 Recommendations** - Personalized travel suggestions based on destination, dates, and interests
- **Sentiment Analysis** - Emotion detection from user feedback
- **Smart Pricing** - Predictive price forecasting with booking recommendations
- **Intelligent Notifications** - Context-aware, personalized alerts respecting user preferences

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

### Security
- Supabase authentication
- Row-level security (RLS) policies
- JWT token validation
- Environment-based configuration

---

## Architecture

```
Frontend (React Native + Expo)
    ↓
Backend API (Express.js + TypeScript)
    ↓
Supabase PostgreSQL
    ├── Auth
    ├── Profiles
    ├── Trips
    ├── Bookings
    └── Notification Settings
    ↓
External APIs
├── OpenAI GPT-3.5
├── Stripe
├── Amadeus (flights)
└── Twilio (SMS)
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
   cd ../travel-planner-backend
   npm install
   ```

2. **Create environment files**
   ```bash
   cp travel-planner/.env.example travel-planner/.env
   cp travel-planner-backend/.env.example travel-planner-backend/.env
   ```

3. **Get credentials**
   - Supabase: https://app.supabase.com
   - OpenAI: https://platform.openai.com
   - Stripe: https://stripe.com

4. **Deploy database schema**
   - Go to Supabase SQL Editor
   - Copy entire `supabase/schema.sql`
   - Paste and execute

5. **Update .env files**
   - Add Supabase URL and keys
   - Add OpenAI API key
   - Add Stripe keys
   - Add JWT secret

6. **Start the app**
   ```bash
   # Terminal 1 - Backend
   cd travel-planner-backend
   npm run build && npm start
   # Should show: Server running on http://localhost:3000

   # Terminal 2 - Frontend
   cd travel-planner
   npm start
   # Scan QR code with Expo Go
   ```

---

## Documentation

- [Installation Guide](./INSTALLATION_GUIDE.md) - Detailed setup instructions
- [Real Implementation Summary](./REAL_IMPLEMENTATION_SUMMARY.md) - What's been upgraded
- [Supabase Schema](./supabase/schema.sql) - Database structure
- [API Routes](./travel-planner-backend/src/routes/) - Backend endpoints

---

## Environment Variables

### Frontend (`travel-planner/.env`)
```env
EXPO_PUBLIC_SUPABASE_URL=your_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_key
EXPO_PUBLIC_OPENAI_API_KEY=sk_...
EXPO_PUBLIC_API_URL=http://localhost:3000
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

### Backend (`travel-planner-backend/.env`)
```env
PORT=3000
NODE_ENV=development
SUPABASE_URL=your_url
SUPABASE_SERVICE_KEY=your_service_key
JWT_SECRET=your_secret
STRIPE_SECRET_KEY=sk_test_...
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
const response = await fetch('http://localhost:3000/api/trips', {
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

### Backend won't start
```bash
# Check Node version
node --version  # Should be 16+

# Check if port 3000 is in use
lsof -i :3000

# Rebuild
npm run build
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
- Ensure key has access to gpt-3.5-turbo model

---

## Performance Tips

- Use pagination for large result sets (default limit 50)
- Index frequently queried columns
- Cache AI recommendations for 24 hours
- Batch notification sends
- Use CDN for static assets

---

## Roadmap

- [ ] Group trip management
- [ ] Social sharing
- [ ] Expense splitting
- [ ] Offline support
- [ ] Mobile app (iOS/Android native)
- [ ] Web dashboard
- [ ] Real-time collaboration
- [ ] Advanced analytics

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

**v1.0.0 - Full Real Implementation**
- Real OpenAI integration for recommendations
- Supabase PostgreSQL database with RLS
- Stripe payment processing
- Smart price tracking and alerts
- Booking deadline management
- Personalized notifications
- Full REST API backend
- Production-ready security

---

Built with love using React Native, Express.js, and Supabase
