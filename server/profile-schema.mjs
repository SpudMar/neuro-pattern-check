import { z } from 'zod';

const attentionTheme = z.enum([
  'Getting started',
  'Staying with tasks',
  'Time awareness',
  'Remembering details',
  'Routine admin',
  'Regaining focus',
  'Pressure-driven action',
]);

const sensoryTheme = z.enum([
  'Sensory load',
  'Social recovery',
  'Conversation processing',
  'Reading indirect cues',
  'Unexpected change',
  'Need for routine',
  'Deep focus',
]);

const impactTheme = z.enum([
  'Responsibilities',
  'Practical consequences',
  'Relationships',
  'Workarounds',
  'Depletion',
  'Across settings',
]);

const profileSchema = z.object({
  version: z.literal(1),
  attention: z.number().int().min(0).max(100),
  sensorySocial: z.number().int().min(0).max(100),
  impact: z.number().int().min(0).max(100),
  attentionThemes: z.array(attentionTheme).max(3),
  sensoryThemes: z.array(sensoryTheme).max(3),
  impactThemes: z.array(impactTheme).max(3),
}).strict();

export function parseProfile(input) {
  return profileSchema.parse(input);
}
