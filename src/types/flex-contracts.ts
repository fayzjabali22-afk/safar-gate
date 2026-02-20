/**
 * @file src/types/flex-contracts.ts
 * @description THE FLEX-LANE [SC-423]
 * Allows expanding Sovereign Contracts for UI purposes without mutating the core spinal cord.
 */

import { TripContract } from '@/lib/data';

/**
 * UIFlexTrip: The creative playground for the UI Engineer.
 * Can hold additional visual props without affecting backend logic.
 */
export interface UIFlexTrip extends TripContract {
  uiProps?: {
    cardTheme?: 'dark' | 'light' | 'glass';
    highlightColor?: string;
    isFeatured?: boolean;
    animationDelay?: number;
    [key: string]: any; // Absolute flexibility for visual expression
  };
}
