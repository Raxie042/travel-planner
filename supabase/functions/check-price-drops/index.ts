// @ts-nocheck
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { Cron } from 'https://deno.land/x/croner@6.0.3/dist/croner.js';

const supabaseClient = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

// This runs as a cron job, not an HTTP endpoint
async function checkPriceDrops() {
  console.log('Running price drop check...');
  
  try {
    // Get all active price alerts
    const { data: alerts } = await supabaseClient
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

    if (!alerts || alerts.length === 0) {
      console.log('No active price alerts');
      return;
    }

    for (const alert of alerts) {
      // Simulate price check (in real app, fetch from external API)
      const currentPrice = alert.properties.price_per_night;
      const originalPrice = alert.original_price;
      const targetPrice = alert.target_price;

      if (currentPrice <= targetPrice) {
        const discount = Math.round((1 - currentPrice / originalPrice) * 100);
        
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