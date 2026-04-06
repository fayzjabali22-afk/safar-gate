'use server';
/**
 * @file src/ai/flows/suggest-offer-price-flow.ts
 * @description THE STERILIZED PRICE ADVISOR (EVISCERATED - SCR-013)
 * [SCR-013]: Hallucination Purge. This file no longer suggests distances or map-based prices.
 * It strictly reminds the carrier that pricing is a manual sovereign decision.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const SuggestOfferPriceInputSchema = z.object({
  origin: z.string().describe('The starting city.'),
  destination: z.string().describe('The destination city.'),
  passengers: z.number().describe('The number of passengers.'),
  departureDate: z.string().describe('The departure date in ISO format.'),
});
export type SuggestOfferPriceInput = z.infer<typeof SuggestOfferPriceInputSchema>;

const SuggestOfferPriceOutputSchema = z.object({
  suggestedPrice: z.number().describe('A zero placeholder to enforce manual entry.'),
  justification: z.string().describe('A message enforcing manual sovereign pricing.'),
});
export type SuggestOfferPriceOutput = z.infer<typeof SuggestOfferPriceOutputSchema>;

export async function suggestOfferPrice(input: SuggestOfferPriceInput): Promise<SuggestOfferPriceOutput> {
  return suggestOfferPriceFlow(input);
}

const suggestOfferPriceFlow = ai.defineFlow(
  {
    name: 'suggestOfferPriceFlow',
    inputSchema: SuggestOfferPriceInputSchema,
    outputSchema: SuggestOfferPriceOutputSchema,
  },
  async (input) => {
    return {
      suggestedPrice: 0,
      justification: "أيها القائد، التسعير هو سيادتك المطلقة. نظام 'سفريات' لا يتدخل في تخمين الأسعار أو المسافات. يرجى إدخال السعر العادل بناءً على خبرتك الميدانية وتكاليفك الحقيقية."
    };
  }
);
