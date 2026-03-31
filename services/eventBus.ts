/**
 * Event Bus
 * 
 * Central hub for event emission and subscription.
 * This is the nervous system of the application.
 * 
 * Key Rules:
 * 1. Every significant action emits an event
 * 2. No event subscribers can mutate or block other subscribers
 * 3. Events are processed sequentially, not in parallel
 * 4. All event processing is logged for auditing
 */

import { AppEvent, EventSource } from './events';
import AsyncStorage from '@react-native-async-storage/async-storage';

type EventHandler = (event: AppEvent) => void | Promise<void>;

interface EventSubscription {
  id: string;
  eventType: string | string[]; // Listen to specific type(s) or '*' for all
  handler: EventHandler;
  once?: boolean;
}

interface EventLog {
  id: string;
  type: string;
  source: EventSource;
  timestamp: string;
  payload: Record<string, any>;
  processingTime: number;
  handlerCount: number;
  errors: string[];
}

class EventBus {
  private subscriptions: EventSubscription[] = [];
  private eventLogs: EventLog[] = [];
  private subscriptionIdCounter = 0;
  private isProcessing = false;
  private eventQueue: AppEvent[] = [];

  /**
   * Subscribe to event(s)
   */
  subscribe(
    eventType: string | string[],
    handler: EventHandler,
    options?: { once?: boolean }
  ): () => void {
    const subscription: EventSubscription = {
      id: `sub_${++this.subscriptionIdCounter}`,
      eventType,
      handler,
      once: options?.once,
    };

    this.subscriptions.push(subscription);

    // Return unsubscribe function
    return () => {
      this.subscriptions = this.subscriptions.filter(
        (sub) => sub.id !== subscription.id
      );
    };
  }

  /**
   * Subscribe to a single event (auto-unsubscribe after first trigger)
   */
  once(eventType: string | string[], handler: EventHandler): () => void {
    return this.subscribe(eventType, handler, { once: true });
  }

  /**
   * Emit an event
   * This is the primary way to trigger business logic
   */
  async emit(
    event: AppEvent,
    source: EventSource = EventSource.API
  ): Promise<void> {
    // Queue the event if already processing
    if (this.isProcessing) {
      this.eventQueue.push(event);
      return;
    }

    this.isProcessing = true;
    const startTime = Date.now();
    const eventLog: EventLog = {
      id: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: event.type,
      source,
      timestamp: new Date().toISOString(),
      payload: event as any,
      processingTime: 0,
      handlerCount: 0,
      errors: [],
    };

    try {
      // Find matching subscriptions
      const handlers = this.subscriptions.filter((sub) => {
        if (sub.eventType === '*') return true;
        if (Array.isArray(sub.eventType)) {
          return sub.eventType.includes(event.type);
        }
        return sub.eventType === event.type;
      });

      eventLog.handlerCount = handlers.length;

      // Execute handlers sequentially (not parallel)
      for (const subscription of handlers) {
        try {
          await Promise.resolve(subscription.handler(event));

          // Remove subscription if it was a one-time listener
          if (subscription.once) {
            this.subscriptions = this.subscriptions.filter(
              (sub) => sub.id !== subscription.id
            );
          }
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : String(error);
          eventLog.errors.push(`Handler error: ${errorMsg}`);
          console.error(`Error in event handler for ${event.type}:`, error);
        }
      }

      // Log the event
      eventLog.processingTime = Date.now() - startTime;
      this.eventLogs.push(eventLog);

      // Persist event log (up to 1000 most recent)
      if (this.eventLogs.length > 1000) {
        this.eventLogs = this.eventLogs.slice(-1000);
      }

      // Process queued events
      this.isProcessing = false;
      if (this.eventQueue.length > 0) {
        const queuedEvent = this.eventQueue.shift()!;
        await this.emit(queuedEvent, source);
      }
    } catch (error) {
      console.error('Critical error in event bus:', error);
      this.isProcessing = false;
    }
  }

  /**
   * Get event log for debugging
   */
  getEventLog(limit: number = 100): EventLog[] {
    return this.eventLogs.slice(-limit);
  }

  /**
   * Get event statistics
   */
  getEventStats(): {
    totalEvents: number;
    eventsByType: Record<string, number>;
    averageProcessingTime: number;
    subscriptionCount: number;
    errorRate: number;
  } {
    const eventsByType: Record<string, number> = {};
    let totalProcessingTime = 0;
    let errorCount = 0;

    this.eventLogs.forEach((log) => {
      eventsByType[log.type] = (eventsByType[log.type] || 0) + 1;
      totalProcessingTime += log.processingTime;
      errorCount += log.errors.length;
    });

    return {
      totalEvents: this.eventLogs.length,
      eventsByType,
      averageProcessingTime:
        this.eventLogs.length > 0
          ? totalProcessingTime / this.eventLogs.length
          : 0,
      subscriptionCount: this.subscriptions.length,
      errorRate:
        this.eventLogs.length > 0
          ? (errorCount / this.eventLogs.length) * 100
          : 0,
    };
  }

  /**
   * Clear event logs (use carefully)
   */
  clearLogs(): void {
    this.eventLogs = [];
  }

  /**
   * Get subscription count for a specific event type
   */
  getSubscriptionCount(eventType: string): number {
    return this.subscriptions.filter((sub) => {
      if (sub.eventType === '*') return true;
      if (Array.isArray(sub.eventType)) {
        return sub.eventType.includes(eventType);
      }
      return sub.eventType === eventType;
    }).length;
  }

  /**
   * Persist event logs to storage for recovery
   */
  async persistLogs(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        'event_bus_logs',
        JSON.stringify(this.eventLogs)
      );
    } catch (error) {
      console.error('Failed to persist event logs:', error);
    }
  }

  /**
   * Restore event logs from storage
   */
  async restoreLogs(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem('event_bus_logs');
      if (stored) {
        this.eventLogs = JSON.parse(stored);
      }
    } catch (error) {
      console.error('Failed to restore event logs:', error);
    }
  }
}

// Singleton instance
export const eventBus = new EventBus();

/**
 * Helper to emit events with less boilerplate
 */
export async function emitEvent(
  event: AppEvent,
  source: EventSource = EventSource.API
): Promise<void> {
  return eventBus.emit(event, source);
}

/**
 * Convenience subscriptions
 */
export function subscribeToEventType(
  eventType: string,
  handler: EventHandler
): () => void {
  return eventBus.subscribe(eventType, handler);
}

export function subscribeToMultipleEvents(
  eventTypes: string[],
  handler: EventHandler
): () => void {
  return eventBus.subscribe(eventTypes, handler);
}

export function subscribeToAllEvents(handler: EventHandler): () => void {
  return eventBus.subscribe('*', handler);
}
