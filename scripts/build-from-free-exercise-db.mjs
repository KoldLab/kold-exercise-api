/**
 * Rebuild src/data/exercises.json from the public-domain free-exercise-db dataset
 * (https://github.com/yuhonas/free-exercise-db, Unlicense). Replaces the previous
 * ExerciseDB-sourced data, which was removed following a DMCA takedown.
 *
 * Usage:  node scripts/build-from-free-exercise-db.mjs <path-to-free-exercise-db/dist/exercises.json>
 *
 * Output record shape is kept identical to the API's existing contract so the
 * koldworkout app needs no changes:
 *   { exerciseId, name, gifUrl, targetMuscles[], bodyParts[], equipments[],
 *     muscleGroup, secondaryMuscles[], instructions[] }
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const srcPath = process.argv[2]
if (!srcPath) {
  console.error('Usage: node scripts/build-from-free-exercise-db.mjs <free-exercise-db/dist/exercises.json>')
  process.exit(1)
}

// free-exercise-db primaryMuscle -> koldworkout muscle group (chest/back/legs/shoulders/arms/core)
const MUSCLE_GROUP = {
  abdominals: 'core',
  abductors: 'legs',
  adductors: 'legs',
  biceps: 'arms',
  calves: 'legs',
  chest: 'chest',
  forearms: 'arms',
  glutes: 'legs',
  hamstrings: 'legs',
  lats: 'back',
  'lower back': 'back',
  'middle back': 'back',
  neck: 'back',
  quadriceps: 'legs',
  shoulders: 'shoulders',
  traps: 'back',
  triceps: 'arms',
}

// Normalise a few equipment labels for nicer display / icon matching.
const EQUIP = { 'body only': 'body weight', 'e-z curl bar': 'ez barbell' }

const IMG_BASE = 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/'

const fed = JSON.parse(readFileSync(srcPath, 'utf8'))

const out = fed.map((x) => {
  const primary = x.primaryMuscles?.[0] ?? null
  const muscleGroup = primary ? (MUSCLE_GROUP[primary] ?? null) : null
  const equipment = x.equipment ? (EQUIP[x.equipment] ?? x.equipment) : 'body weight'
  return {
    exerciseId: x.id,
    name: x.name,
    gifUrl: x.images?.length ? IMG_BASE + x.images[0] : '',
    targetMuscles: x.primaryMuscles ?? [],
    bodyParts: muscleGroup ? [muscleGroup] : [],
    equipments: [equipment],
    muscleGroup,
    secondaryMuscles: x.secondaryMuscles ?? [],
    instructions: x.instructions ?? [],
  }
})

const outPath = fileURLToPath(new URL('../src/data/exercises.json', import.meta.url))
writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n')

const dist = {}
for (const r of out) dist[r.muscleGroup ?? 'null'] = (dist[r.muscleGroup ?? 'null'] ?? 0) + 1
console.log(`Wrote ${out.length} exercises to ${outPath}`)
console.log('muscleGroup distribution:', dist)
