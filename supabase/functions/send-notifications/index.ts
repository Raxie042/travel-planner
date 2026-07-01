// @ts-nocheck
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { Expo } from 'npm:expo-server-sdk';
import { checkRateLimit, getClientIp, rateLimitHeaders } from '../_shared/rateLimiter.ts';
import { edgeCache } from '../_shared/cache.ts';

const expo = new Expo();
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // ── Rate limiting ──────────────────────────────────────────────────────────
    // Parse userId early so we can limit per-user, not per-IP
    const bodyText = await req.text();
    let userId: string, type: string, data: Record<string, unknown>;
    try {
      ({ userId, type, data } = JSON.parse(bodyText));
    } catch {
      return new Response(JSON.stringify({ success: false, message: 'Invalid JSON body' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    // Per-user: max 20 notifications per minute (prevents notification spam)
    const userLimit = await checkRateLimit(`notify:user:${userId}`, 20, 60);
    if (!userLimit.allowed) {
      return new Response(JSON.stringify({ success: false, message: 'Too many notifications' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json', ...rateLimitHeaders(userLimit) },
        status: 429,
      });
    }

    // Per-IP: max 200 notification requests per minute (prevents abuse)
    const ip = getClientIp(req);
    const ipLimit = await checkRateLimit(`notify:ip:${ip}`, 200, 60);
    if (!ipLimit.allowed) {
      return new Response(JSON.stringify({ success: false, message: 'Rate limit exceeded' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json', ...rateLimitHeaders(ipLimit) },
        status: 429,
      });
    }

    // ── DB client ──────────────────────────────────────────────────────────────
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // ── Cache user settings (5-min TTL) ────────────────────────────────────────
    // User settings rarely change — caching prevents a DB hit on every notification.
    const userSettings = await edgeCache.getOrFetch(
      `user_settings:${userId}`,
      async () => {
        const { data: settings } = await supabaseClient
          .from('user_settings')
          .select('push_token, notifications_enabled')
          .eq('user_id', userId)
          .single();
        return settings;
      },
      300 // 5 minutes
    );

    if (!userSettings?.push_token || !userSettings.notifications_enabled) {
      return new Response(JSON.stringify({ success: false, message: 'No token or notifications disabled' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    // ── Build notification payload ─────────────────────────────────────────────
    let notification;
    switch (type) {
      case 'price_drop':
        notification = {
          to: userSettings.push_token,
          title: '🔥 Price Drop!',
          body: `${data.propertyTitle} is now ${data.discount}% off`,
          data: { ...data, type: 'price_drop' },
          sound: 'default',
        };
        break;

      case 'trip_reminder':
        notification = {
          to: userSettings.push_token,
          title: '✈️ Trip Reminder',
          body: `Your trip to ${data.destination} starts ${data.daysUntil === 0 ? 'today' : `in ${data.daysUntil} days`}!`,
          data: { ...data, type: 'trip_reminder' },
          sound: 'default',
        };
        break;

      default:
        return new Response(JSON.stringify({ success: false, message: 'Invalid notification type' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400,
        });
    }

    // ── Send + log ─────────────────────────────────────────────────────────────
    const receipt = await expo.sendPushNotificationsAsync([notification]);

    await supabaseClient.from('notification_logs').insert({
      user_id: userId,
      type,
      title: notification.title,
      body: notification.body,
      data: notification.data,
      sent_at: new Date().toISOString(),
    });

    return new Response(JSON.stringify({ success: true, receipt }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});

