/**
 * @file src/ai/guide-engine.ts
 * @description The Logic Engine for the Contextual Guide.
 * This engine provides a fast, zero-cost, non-LLM way to retrieve the
 * correct guide from the knowledge base based on the user's context.
 */

import { knowledgeBase, type Guide } from './knowledge-base';

/**
 * Retrieves the most relevant guide from the knowledge base.
 * In this version, it's a direct lookup based on context. Future versions
 * could use an LLM for more complex query matching.
 *
 * @param context - A string representing the user's current location in the app (e.g., 'carrier_dashboard').
 * @param query - An optional user query. Currently unused, for future enhancement.
 * @returns The most relevant Guide object, or null if no specific guide is found.
 */
export function getRelevantGuide(context: string, query?: string): Guide | null {
  // For now, we perform a simple, direct lookup.
  // We can map multiple page contexts to a single guide.
  const contextMap: { [key: string]: string } = {
    // Carrier contexts
    'carrier_dashboard': 'carrier_dashboard', 
    'opportunities': 'carrier_opportunities',
    'trips': 'carrier_my_trips',
    'bookings': 'carrier_bookings',
    'conditions': 'carrier_conditions',
    'profile': 'carrier_profile',
    'archive': 'carrier_archive',
    
    // Traveler contexts
    'dashboard': 'traveler_dashboard',
    'history': 'traveler_history', 
    
    // Admin contexts
    'admin': 'admin_dashboard',
    'users': 'admin_users',
    'admin_dashboard': 'admin_dashboard',
    'admin_users': 'admin_users',
    'admin_trips': 'admin_dashboard', // Assuming trips fall under general dashboard
  };

  const guideId = contextMap[context];

  if (guideId && knowledgeBase[guideId]) {
    return knowledgeBase[guideId];
  }

  // Fallback for admin pages to the main admin guide if a specific one isn't found
  if (context.startsWith('admin')) {
    return knowledgeBase['admin_dashboard'] || null;
  }

  // If no specific guide matches, we can return a default or null.
  return null;
}
