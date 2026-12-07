import { getAllLessons } from '../src/content/registry';
import { validateLessonIntegrity } from '../src/engine/schema';

const lessons = getAllLessons();
let hasError = false;

for (const lesson of lessons) {
  const errors = validateLessonIntegrity(lesson);
  if (errors.length > 0) {
    hasError = true;
    console.error(`\n[INVALID] Lesson "${lesson.id}":`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
  } else {
    console.log(
      `[OK] Lesson "${lesson.id}" — ${lesson.steps.length} steps, ${Object.keys(lesson.nodes).length} nodes, ${Object.keys(lesson.links).length} links, ${lesson.quiz.length} quiz questions`,
    );
  }
}

if (hasError) {
  process.exit(1);
}
console.log(`\nValidated ${lessons.length} lesson(s) successfully.`);
