import { z } from 'zod';
import type { LessonSpec } from './types';

const toneSchema = z.enum(['mint', 'rose', 'lilac', 'sky', 'butter', 'peach', 'stone']);
const portSchema = z.enum(['top', 'front', 'left', 'right', 'edge']);
const linkKindSchema = z.enum(['up', 'dn', 'new', 'bun', 'kill', 'ipc', 'io', 'feed']);

const hudMetricSchema = z.object({
  icon: z.enum(['layers', 'eye', 'hand', 'cpu', 'send', 'list']),
  label: z.string(),
  value: z.string(),
  color: z.string(),
});

const legendItemSchema = z.object({
  kind: z.enum(['dot', 'square', 'line', 'dotted']),
  color: z.string(),
  label: z.string(),
});

const flowSchema = z.object({
  linkId: z.string(),
  rev: z.boolean().optional(),
  cls: z.enum(['in', 'fr']),
  rate: z.number().positive(),
  speed: z.number().positive(),
});

const nodeSchema = z.object({
  kind: z.enum(['block', 'slab', 'obj', 'phone']),
  at: z.tuple([z.number(), z.number()]).optional(),
  on: z.string().optional(),
  off: z.tuple([z.number(), z.number()]).optional(),
  a: z.number().positive().optional(),
  b: z.number().positive().optional(),
  h: z.number().positive().optional(),
  color: toneSchema.optional(),
  label: z.string().optional(),
  tag: z.enum(['top', 'bot', 'right']).optional(),
  labelPos: z.enum(['s', 'sw']).optional(),
  memKey: z.object({ key: z.string(), prefix: z.string() }).optional(),
  tooltip: z.tuple([z.string(), z.string()]),
});

const linkSchema = z.object({
  a: z.string(),
  ap: portSchema,
  b: z.string(),
  bp: portSchema,
  bend: z.number(),
  kind: linkKindSchema,
  label: z.string().optional(),
  pillOffset: z.tuple([z.number(), z.number()]).optional(),
});

const stepSchema = z.object({
  id: z.string().min(1),
  shortLabel: z.string().min(1),
  tag: z.tuple([z.string(), z.string()]),
  title: z.string().min(1),
  body: z.array(z.string()).optional(),
  recap: z.array(z.string()).optional(),
  callout: z.object({
    kind: z.enum(['tip', 'warn', 'why', 'nextup']),
    label: z.string(),
    html: z.string(),
  }),
  diff: z
    .array(
      z.object({
        kind: z.enum(['add', 'chg', 'del']),
        text: z.string(),
      }),
    )
    .optional(),
  layout: z.enum(['life', 'int', 'custom']),
  nodes: z.array(z.string()).min(1),
  links: z.array(z.string()),
  initialState: z.string(),
  initialMemory: z.record(z.tuple([z.string(), z.enum(['none', 'new', 'kept', 'lost'])])),
  initialScreen: z.enum(['home', 'splash', 'app', 'dialog', 'camera']).optional(),
  initialHud: z.array(hudMetricSchema).optional(),
  legend: z.array(legendItemSchema).optional(),
  flows: z.array(flowSchema).optional(),
  highlightNodes: z.array(z.string()).optional(),
  actionLine: z.string(),
  sequence: z.array(z.record(z.unknown())),
});

export const lessonSpecSchema = z.object({
  id: z.string().min(1),
  moduleId: z.string().min(1),
  lessonNumber: z.number().int().positive(),
  moduleTotal: z.number().int().positive(),
  moduleTitle: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().min(1),
  durationMin: z.number().int().positive(),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  visualStyle: z.enum(['classic', 'studio']).optional(),
  defaultLogTag: z.string().optional(),
  consolePreset: z.object({ title: z.string(), command: z.string() }).optional(),
  nextLessonId: z.string().optional(),
  nextLessonTitle: z.string().optional(),
  legend: z.array(legendItemSchema).optional(),
  nodes: z.record(nodeSchema),
  links: z.record(linkSchema),
  states: z.record(
    z.object({
      label: z.string(),
      onScreen: z.enum(['Yes', 'No']),
      getsInput: z.enum(['Yes', 'No']),
      process: z.enum(['Foreground', 'Visible', 'Cached', 'Gone']),
      tone: toneSchema,
    }),
  ),
  steps: z.array(stepSchema).min(1),
  goals: z.array(z.object({ text: z.string(), unlockStep: z.number().int().nonnegative() })),
  quiz: z.array(
    z.object({
      id: z.string(),
      question: z.string(),
      options: z.array(z.string()).min(2),
      answerIndex: z.number().int().nonnegative(),
      reviewStep: z.number().int().nonnegative(),
      explanationHtml: z.string(),
    }),
  ),
});

export function validateLessonIntegrity(lesson: LessonSpec): string[] {
  const errors: string[] = [];
  const parsed = lessonSpecSchema.safeParse(lesson);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push(`Schema error at ${issue.path.join('.')}: ${issue.message}`);
    }
  }

  for (const [id, node] of Object.entries(lesson.nodes)) {
    if (node.on && !lesson.nodes[node.on]) {
      errors.push(`Node "${id}" references missing parent slab "${node.on}"`);
    }
  }

  for (const [id, link] of Object.entries(lesson.links)) {
    if (!lesson.nodes[link.a]) errors.push(`Link "${id}" source "${link.a}" not found`);
    if (!lesson.nodes[link.b]) errors.push(`Link "${id}" target "${link.b}" not found`);
  }

  lesson.steps.forEach((step, idx) => {
    if (step.layout === 'life' && !lesson.states[step.initialState]) {
      errors.push(`Step ${idx + 1} (${step.id}) has unknown initialState "${step.initialState}"`);
    }
    for (const nId of step.nodes) {
      if (!lesson.nodes[nId]) errors.push(`Step ${idx + 1} (${step.id}) references unknown node "${nId}"`);
    }
    for (const lId of step.links) {
      if (!lesson.links[lId]) errors.push(`Step ${idx + 1} (${step.id}) references unknown link "${lId}"`);
    }
    for (const item of step.sequence) {
      if (item.link && !lesson.links[item.link]) {
        errors.push(`Step ${idx + 1} (${step.id}) sequence references unknown link "${item.link}"`);
      }
      if (item.packetLink && !lesson.links[item.packetLink]) {
        errors.push(`Step ${idx + 1} (${step.id}) sequence references unknown packetLink "${item.packetLink}"`);
      }
      if (item.hit && !lesson.nodes[item.hit]) {
        errors.push(`Step ${idx + 1} (${step.id}) sequence hit references unknown node "${item.hit}"`);
      }
    }
  });

  for (const goal of lesson.goals) {
    if (goal.unlockStep >= lesson.steps.length) {
      errors.push(`Goal "${goal.text}" unlockStep ${goal.unlockStep} out of range`);
    }
  }

  for (const q of lesson.quiz) {
    if (q.reviewStep >= lesson.steps.length) {
      errors.push(`Quiz "${q.id}" reviewStep ${q.reviewStep} out of range`);
    }
    if (q.answerIndex >= q.options.length) {
      errors.push(`Quiz "${q.id}" answerIndex ${q.answerIndex} out of range`);
    }
  }

  return errors;
}
