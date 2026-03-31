// @ts-nocheck
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { Expo } from 'npm:expo-server-sdk';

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
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { userId, type, data } = await req.json();

    // Get user's push token
    const { data: userSettings } = await supabaseClient
      .from('user_settings')
      .select('push_token, notifications_enabled')
      .eq('user_id', userId)
      .single();

    if (!userSettings?.push_token || !userSettings.notifications_enabled) {
      return new Response(JSON.stringify({ success: false, message: 'No token or notifications disabled' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    // Create notification payload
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

    // Send notification via Expo
    const receipt = await expo.sendPushNotificationsAsync([notification]);

    // Log notification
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
