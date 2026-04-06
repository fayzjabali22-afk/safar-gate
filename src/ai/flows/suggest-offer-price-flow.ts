'use server';
/**
 * @fileOverview An AI flow to suggest a competitive price for a trip offer.
 * 
 * - suggestOfferPrice - A function that suggests a price based on market sentiment.
 * - [SCR-011]: Purged Distance/Map hallucinations. Re-aligned with Manual Pricing.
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
  suggestedPrice: z.number().describe('The suggested price in JOD. This is strictly an advisory value.'),
  justification: z.string().describe('A brief encouraging note for the carrier.'),
});
export type SuggestOfferPriceOutput = z.infer<typeof SuggestOfferPriceOutputSchema>;

export async function suggestOfferPrice(input: SuggestOfferPriceInput): Promise<SuggestOfferPriceOutput> {
  return suggestOfferPriceFlow(input);
}

const suggestOfferPricePrompt = ai.definePrompt({
    name: 'suggestOfferPricePrompt',
    input: { schema: SuggestOfferPriceInputSchema },
    output: { schema: SuggestOfferPriceOutputSchema },
    prompt: `You are a logistics assistant for "Safaryat". 
Your task is to suggest a competitive price in JOD for a carrier.

Trip Details:
- Route: {{{origin}}} to {{{destination}}}
- Passengers: {{{passengers}}}
- Date: {{{departureDate}}}

Constitution:
1. You DO NOT have map access. Do not calculate distances or fuel.
2. Prices are manually set by carriers. Your suggestion is just a starting point.
3. Suggest a price that feels fair for the market (e.g., between 15-60 JOD per seat depending on international borders).

Provide a single numeric value and a short justification.`,
});

const suggestOfferPriceFlow = ai.defineFlow(
  {
    name: 'suggestOfferPriceFlow',
    inputSchema: SuggestOfferPriceInputSchema,
    outputSchema: SuggestOfferPriceOutputSchema,
  },
  async (input) => {
    const { output } = await suggestOfferPricePrompt(input);
    if (!output) {
      throw new Error('The AI model did not return a valid output.');
    }
    return output;
  }
);
