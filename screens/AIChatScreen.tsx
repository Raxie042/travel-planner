import React, { useState, useRef, useMemo, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}

const QUICK_PROMPTS = [
  '7 days in Tokyo, $3,000 budget, love food & culture',
  '10 days in Europe, backpacker style, under $2,000',
  'Romantic 5-night Maldives honeymoon, luxury',
  'Family trip to Disney + beaches in Florida, 2 adults 2 kids',
];

const SYSTEM_PROMPT = `You are TravelGenius AI, an expert travel planner. When a user describes their trip, provide:
1. A brief destination overview
2. Day-by-day itinerary with morning/afternoon/evening activities
3. Accommodation recommendations with price range
4. Flight suggestions (best airlines, rough prices)
5. Total estimated budget breakdown
6. Pro tips specific to the destination
Format with clear sections using emoji headers. Be specific, practical and inspiring.`;

export default function AIChatScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const scrollRef = useRef<ScrollView>(null);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      role: 'assistant',
      text: "Hi! I'm your AI Travel Planner. ✈️\n\nDescribe your dream trip in plain English — destination, budget, travel style, dates — and I'll create a full itinerary with flights, hotels, activities and a cost breakdown.\n\nOr tap one of the quick ideas below to get started!",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const send = useCallback(async (text: string) => {
    if (!text.trim() || loading) return;
    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: text.trim(), timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      const apiKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY;
      const history = messages.map(m => ({ role: m.role, content: m.text }));

      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            ...history,
            { role: 'user', content: text.trim() },
          ],
          max_tokens: 1200,
          temperature: 0.7,
        }),
      });

      const data = await res.json();
      const reply = data.choices?.[0]?.message?.content || "Sorry, I couldn't generate a plan right now. Please try again.";
      const aiMsg: Message = { id: (Date.now() + 1).toString(), role: 'assistant', text: reply, timestamp: new Date() };
      setMessages(prev => [...prev, aiMsg]);
    } catch {
      const errMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: "I'm having trouble connecting right now. Please check your internet connection and try again.",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 200);
    }
  }, [messages, loading]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <MaterialIcons name="auto-awesome" size={18} color="#7C3AED" />
          <Text style={styles.headerTitle}>AI Trip Planner</Text>
        </View>
        <TouchableOpacity style={styles.clearBtn} onPress={() => setMessages([{
          id: '0', role: 'assistant',
          text: "Chat cleared! Describe your next dream trip and I'll plan it for you. ✈️",
          timestamp: new Date(),
        }])}>
          <Ionicons name="refresh-outline" size={20} color={theme.textSub} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={0}>
        <ScrollView
          ref={scrollRef}
          style={styles.msgList}
          contentContainerStyle={styles.msgContent}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.map(msg => (
            <View key={msg.id} style={[styles.bubble, msg.role === 'user' ? styles.userBubble : styles.aiBubble]}>
              {msg.role === 'assistant' && (
                <View style={styles.aiAvatar}>
                  <MaterialIcons name="auto-awesome" size={14} color="white" />
                </View>
              )}
              <View style={[styles.bubbleInner, msg.role === 'user' ? styles.userBubbleInner : styles.aiBubbleInner]}>
                <Text style={msg.role === 'user' ? styles.userText : styles.aiText}>{msg.text}</Text>
                <Text style={styles.timeText}>
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
            </View>
          ))}

          {loading && (
            <View style={[styles.bubble, styles.aiBubble]}>
              <View style={styles.aiAvatar}>
                <MaterialIcons name="auto-awesome" size={14} color="white" />
              </View>
              <View style={styles.typingBubble}>
                <ActivityIndicator size="small" color="#7C3AED" />
                <Text style={styles.typingText}>Planning your trip…</Text>
              </View>
            </View>
          )}

          {messages.length === 1 && (
            <View style={styles.quickSection}>
              <Text style={styles.quickLabel}>Quick ideas</Text>
              {QUICK_PROMPTS.map(p => (
                <TouchableOpacity key={p} style={styles.quickChip} onPress={() => send(p)} activeOpacity={0.7}>
                  <Ionicons name="sparkles-outline" size={14} color="#7C3AED" />
                  <Text style={styles.quickText}>{p}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Describe your dream trip…"
            placeholderTextColor={theme.placeholder}
            multiline
            maxLength={500}
            onSubmitEditing={() => send(input)}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
            onPress={() => send(input)}
            disabled={!input.trim() || loading}
          >
            <Ionicons name="send" size={18} color="white" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function createStyles(t: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: t.background },
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: t.border,
    },
    backBtn: { width: 36, height: 36, justifyContent: 'center' },
    headerCenter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    headerTitle: { fontSize: 16, fontWeight: '700', color: t.text },
    clearBtn: { width: 36, height: 36, justifyContent: 'center', alignItems: 'flex-end' },
    msgList: { flex: 1 },
    msgContent: { padding: 16, gap: 12 },
    bubble: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
    userBubble: { flexDirection: 'row-reverse' },
    aiBubble: {},
    aiAvatar: {
      width: 28, height: 28, borderRadius: 14,
      backgroundColor: '#7C3AED', justifyContent: 'center', alignItems: 'center', marginBottom: 4,
    },
    bubbleInner: { maxWidth: '78%', borderRadius: 16, padding: 12 },
    userBubbleInner: { backgroundColor: '#0066CC', borderBottomRightRadius: 4 },
    aiBubbleInner: { backgroundColor: t.card, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: t.border },
    userText: { fontSize: 14, color: 'white', lineHeight: 20 },
    aiText: { fontSize: 14, color: t.text, lineHeight: 21 },
    timeText: { fontSize: 10, color: 'rgba(150,150,150,0.8)', marginTop: 4, alignSelf: 'flex-end' },
    typingBubble: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: t.card, borderRadius: 16, borderBottomLeftRadius: 4,
      padding: 12, borderWidth: 1, borderColor: t.border,
    },
    typingText: { fontSize: 13, color: t.textSub },
    quickSection: { marginTop: 8, gap: 8 },
    quickLabel: { fontSize: 12, fontWeight: '600', color: t.textSub, textTransform: 'uppercase', letterSpacing: 0.6 },
    quickChip: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: '#F5F3FF', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#DDD6FE',
    },
    quickText: { fontSize: 13, color: '#5B21B6', flex: 1 },
    inputRow: {
      flexDirection: 'row', alignItems: 'flex-end', gap: 8,
      padding: 12, borderTopWidth: 1, borderTopColor: t.border, backgroundColor: t.surface,
    },
    input: {
      flex: 1, minHeight: 40, maxHeight: 100, backgroundColor: t.card,
      borderRadius: 20, borderWidth: 1, borderColor: t.border,
      paddingHorizontal: 16, paddingVertical: 10, fontSize: 14, color: t.text,
    },
    sendBtn: {
      width: 40, height: 40, borderRadius: 20,
      backgroundColor: '#7C3AED', justifyContent: 'center', alignItems: 'center',
    },
    sendBtnDisabled: { backgroundColor: '#C4B5FD' },
  });
}
