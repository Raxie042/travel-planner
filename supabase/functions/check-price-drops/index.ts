// @ts-nocheck
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { Cron } from 'https://deno.land/x/croner@6.0.3/dist/croner.js';
import { checkRateLimit, rateLimitHeaders } from '../_shared/rateLimiter.ts';
import { edgeCache } from '../_shared/cache.ts';

const supabaseClient = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

// This runs as a cron job, not an HTTP endpoint
async function checkPriceDrops() {
  console.log('Running price drop check...');
  
  try {
    // ── Cache active alerts list for 10 minutes ───────────────────────────────
    // The full alerts query is expensive at scale — cache it so rapid cron
    // re-runs or manual triggers don't hammer the DB.
    const alerts = await edgeCache.getOrFetch(
      'price_alerts:active',
      async () => {
        const { data } = await supabaseClient
          .from('price_alerts')
          .select(`
            *,
            properties (
              id,
              title,
              price_per_night,
              location,
              images
            ),
            user_settings (
              push_token,
              price_alerts
            )
          `)
          .eq('is_active', true);
        return data ?? [];
      },
      600 // 10 minutes
    );

    if (!alerts || alerts.length === 0) {
      console.log('No active price alerts');
      return;
    }

    for (const alert of alerts) {
      const currentPrice = alert.properties.price_per_night;
      const originalPrice = alert.original_price;
      const targetPrice = alert.target_price;

      if (currentPrice <= targetPrice) {
        const discount = Math.round((1 - currentPrice / originalPrice) * 100);

        // ── Per-user rate limit on price-drop notifications ────────────────────
        // Max 5 price-drop notifications per user per hour to avoid alert fatigue.
        const limit = await checkRateLimit(`price_drop:${alert.user_id}`, 5, 3600);
        if (!limit.allowed) {
          console.log(`Rate limit hit for user ${alert.user_id}, skipping`);
          continue;
        }
        
        // Send push notification via edge function
        await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/send-notifications`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId: alert.user_id,
            type: 'price_drop',
            data: {
              propertyId: alert.properties.id,
              propertyTitle: alert.properties.title,
              discount,
              currentPrice,
              originalPrice,
            },
          }),
        });

        // Deactivate alert
        await supabaseClient
          .from('price_alerts')
          .update({ is_active: false })
          .eq('id', alert.id);

        // Bust the active alerts cache so next run sees fresh data
        await edgeCache.invalidate('price_alerts:active');

        console.log(`Price drop alert sent for ${alert.properties.title}`);
      }
    }
  } catch (error) {
    console.error('Error checking price drops:', error);
  }
}

// Run every hour
const cron = new Cron('0 * * * *', async () => {
  await checkPriceDrops();
});

serve(async (req) => {
  // Manual trigger endpoint
  if (req.method === 'POST') {
    // Rate-limit manual triggers: max 10 per hour (prevents abuse)
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const limit = await checkRateLimit(`manual_trigger:${ip}`, 10, 3600);
    if (!limit.allowed) {
      return new Response(JSON.stringify({ success: false, message: 'Too many manual triggers' }), {
        headers: { 'Content-Type': 'application/json', ...rateLimitHeaders(limit) },
        status: 429,
      });
    }

    await checkPriceDrops();
    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({
    message: 'Price drop check service is running',
    nextRun: cron.nextRun()?.toISOString(),
  }), {
    headers: { 'Content-Type': 'application/json' },
  });
});