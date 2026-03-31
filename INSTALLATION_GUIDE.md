# INSTALLATION & SETUP GUIDE
# ===========================

## Prerequisites
- Node.js 16+ and npm
- Supabase account (https://supabase.com)
- Stripe account for payments (https://stripe.com)
- OpenAI API key for recommendations (https://platform.openai.com)

## Frontend Setup (travel-planner)

### 1. Install dependencies
```bash
cd travel-planner
npm install axios
```

### 2. Create .env file
Copy the frontend section from .env.example to .env:
```bash
cp .env.example .env
# Then edit .env with your actual credentials
```

### 3. Get Supabase credentials
- Visit https://app.supabase.com
- Click on your project
- Go to Settings > API > Copy the Project URL and Anon Key

### 4. Get OpenAI API key
- Visit https://platform.openai.com/api-keys
- Create a new API key
- Add to .env as EXPO_PUBLIC_OPENAI_API_KEY

### 5. Start the app
```bash
npm start
# Scan QR code with Expo Go app or press 'i' for iOS simulator
```

---

## Backend Setup (travel-planner-backend)

### 1. Install dependencies
```bash
cd travel-planner-backend
npm install
```

### 2. Create .env file
```bash
cp .env.example .env
# Edit with your credentials
```

### 3. Get Supabase Service Role Key
- Go to https://app.supabase.com > Your Project
- Settings > API > Service Role Key (copy this)
- Add to .env as SUPABASE_SERVICE_KEY

### 4. Deploy Supabase Schema
This is CRITICAL - the backend needs the database tables:

1. Go to https://app.supabase.com > Your Project
2. Click "SQL Editor"
3. Click "New Query"
4. Copy entire contents of `supabase/schema.sql`
5. Paste into the SQL editor
6. Click "Run"
7. Wait for completion (should take ~10 seconds)

The schema creates:
- profiles table (user info)
- trips table (travel plans)
- notification_settings table (notification preferences)
- bookings table (flight/hotel/activity bookings)
- RLS policies (row-level security)
- Auto-triggers for updated_at timestamps

### 5. Configure Stripe (Optional but recommended)
- Go to https://dashboard.stripe.com/apikeys
- Copy Secret Key and Publishable Key
- Add to both .env files

### 6. Build and start
```bash
npm run build
npm start
# Should output: "Server running on http://localhost:3000"
```

---

## Verifying Everything Works

### Test Backend API
```bash
# In a new terminal:
curl http://localhost:3000/health
# Should return: {"status":"ok","timestamp":"..."}
```

### Test Frontend Connection
1. Make sure backend is running on port 3000
2. In travel-planner/.env, set:
   EXPO_PUBLIC_API_URL=http://localhost:3000
3. Start the app: npm start
4. Try to sign up - it should connect to Supabase

### Test Supabase
1. Go to https://app.supabase.com > Your Project
2. Click "Table Editor"
3. You should see 4 tables:
   - profiles
   - trips
   - notification_settings
   - bookings

---

## Connecting Real Services

### OpenAI Integration (Recommendations)
- AIService now uses GPT-3.5-turbo for real recommendations
- When EXPO_PUBLIC_OPENAI_API_KEY is set, queries will be personalized
- Falls back to mock recommendations if key is missing

### Stripe Integration (Payments)
- PaymentService uses real Stripe API when EXPO_PUBLIC_STRIPE_SECRET_KEY is set
- Handles payment intents, confirmations, and refunds
- Test mode: Use Stripe test keys (starts with `sk_test_`)

### Price Alerts
- PriceAlertService provides flight and hotel price checking
- Can integrate with Amadeus API (flights) and Booking.com API (hotels)
- Currently includes mock data, configure real API keys to enable

---

## Troubleshooting

### Port 3000 already in use
```bash
# Kill the process using port 3000
# On Mac/Linux:
lsof -i :3000 | grep LISTEN | awk '{print $2}' | xargs kill -9
# On Windows:
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### Supabase connection error
- Check SUPABASE_URL and SUPABASE_ANON_KEY in .env
- Ensure .env file is in the correct directory
- Restart the app after changing .env

### Backend not starting
```bash
# Check for TypeScript errors:
npm run build
# Check for missing dependencies:
npm install
```

### RLS policy errors when creating trips
- Means schema.sql wasn't fully executed
- Go back to Supabase SQL Editor and re-run the entire schema.sql
- Verify "Row Level Security" is enabled for all tables

---

## Architecture Overview

```
travel-planner (React Native + Expo)
    ↓
travel-planner-backend (Express.js + TypeScript)
    ↓
Supabase PostgreSQL Database
    ├── Authentication
    ├── Trips/Bookings/Profiles tables
    └── RLS Policies
    ↓
External APIs
├── OpenAI (GPT-3.5 for recommendations)
├── Stripe (Payment processing)
├── Amadeus (Flight prices)
└── Twilio (SMS notifications)
```

---

## Key Files

**Frontend:**
- `lib/supabase.ts` - Supabase client initialization
- `services/aiService.ts` - OpenAI integration for recommendations
- `services/bookingService.ts` - Booking management with Supabase
- `services/paymentService.ts` - Stripe payment integration
- `services/notificationService.ts` - Expo push notifications

**Backend:**
- `src/lib/supabase.ts` - Supabase service client
- `src/models/Trip.ts` - Trip CRUD with Supabase queries
- `src/models/Booking.ts` - Booking management
- `src/models/Profile.ts` - User profile management
- `src/controllers/TripController.ts` - Trip API endpoints
- `src/controllers/BookingController.ts` - Booking API endpoints
- `src/controllers/ProfileController.ts` - Profile API endpoints

**Database:**
- `supabase/schema.sql` - Complete PostgreSQL schema

---

## Next Steps

1. ✅ Install dependencies
2. ✅ Set up environment variables (.env files)
3. ✅ Deploy Supabase schema (SQL)
4. ✅ Start backend: `npm start` in travel-planner-backend
5. ✅ Start frontend: `npm start` in travel-planner
6. ✅ Sign up and test the app
7. 📝 Customize with your own business logic
8. 🚀 Deploy when ready

---

## Getting Help

- Supabase Docs: https://supabase.com/docs
- React Native: https://reactnative.dev
- Expo: https://docs.expo.dev
- OpenAI: https://platform.openai.com/docs
- Stripe: https://stripe.com/docs
