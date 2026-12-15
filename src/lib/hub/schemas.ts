import { z } from 'zod';

export const meetingSchema = z.object({
  title: z.string().trim().min(1).max(200),
  startsAt: z.string().datetime({ offset: true }),
  durationMin: z.number().int().min(5).max(600).default(60),
  joinUrl: z.string().url().max(1000).nullable().optional().or(z.literal('')),
  location: z.string().trim().max(200).nullable().optional(),
  notes: z.string().max(4000).nullable().optional(),
  projectId: z.string().uuid().nullable().optional(),
  attendeeIds: z.array(z.string().uuid()).max(100).default([]),
});
