// @ts-check
/**
 * add-muscle-group.mjs
 *
 * Reusable script that tags every exercise in src/data/exercises.json with a
 * primary `muscleGroup` (one of: chest, back, legs, shoulders, arms, core, or null).
 *
 * Derivation (case-insensitive): for each record we test its `targetMuscles`
 * strings IN ORDER, first match wins; if none match we test its `bodyParts`
 * strings in order; if still nothing matches, the group is `null`.
 *
 * Run with:  node scripts/add-muscle-group.mjs
 */
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_PATH = path.resolve(__dirname, '..', 'src', 'data', 'exercises.json')

/**
 * Ordered keyword -> muscleGroup rules. Each rule's keywords are tested as
 * case-insensitive substrings. Rule order matters within a single value scan;
 * the first rule whose keyword is found wins for that value.
 *
 * `null` group keywords (cardio) are matched explicitly so a cardiovascular
 * value short-circuits to null rather than falling through to bodyParts.
 * @type {{ group: string | null, keywords: string[] }[]}
 */
const RULES = [
  { group: 'chest', keywords: ['chest', 'pectoral', 'pec'] },
  { group: 'back', keywords: ['back', 'lat', 'trap', 'spine', 'erector', 'rhomboid', 'upper back', 'levator', 'neck'] },
  {
    group: 'legs',
    keywords: ['leg', 'quad', 'hamstring', 'glute', 'calf', 'calves', 'adductor', 'abductor', 'hip']
  },
  { group: 'shoulders', keywords: ['shoulder', 'delt'] },
  { group: 'arms', keywords: ['arm', 'bicep', 'tricep', 'forearm'] },
  { group: 'core', keywords: ['waist', 'abs', 'abdominal', 'oblique', 'serratus', 'core'] },
  { group: null, keywords: ['cardio', 'cardiovascular'] }
]

/**
 * Resolve a single value (a targetMuscle or bodyPart string) to a group.
 * Returns the matched group (which may be null for cardio) when a rule hits,
 * or `undefined` when no rule matches so the caller can keep scanning.
 * @param {string} value
 * @returns {string | null | undefined}
 */
function matchValue(value) {
  const lower = String(value).toLowerCase()
  for (const rule of RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      return rule.group
    }
  }
  return undefined
}

/**
 * Compute the muscleGroup for an exercise record.
 * @param {{ targetMuscles?: string[], bodyParts?: string[] }} exercise
 * @returns {string | null}
 */
function computeMuscleGroup(exercise) {
  for (const value of exercise.targetMuscles ?? []) {
    const match = matchValue(value)
    if (match !== undefined) return match
  }
  for (const value of exercise.bodyParts ?? []) {
    const match = matchValue(value)
    if (match !== undefined) return match
  }
  return null
}

async function main() {
  const raw = await readFile(DATA_PATH, 'utf-8')
  /** @type {Record<string, any>[]} */
  const exercises = JSON.parse(raw)

  /** @type {Record<string, number>} */
  const distribution = { chest: 0, back: 0, legs: 0, shoulders: 0, arms: 0, core: 0 }
  let nullCount = 0

  const updated = exercises.map((exercise) => {
    const muscleGroup = computeMuscleGroup(exercise)

    if (muscleGroup === null) {
      nullCount++
    } else {
      distribution[muscleGroup] = (distribution[muscleGroup] ?? 0) + 1
    }

    // Rebuild the object inserting muscleGroup right after equipments.
    /** @type {Record<string, any>} */
    const next = {}
    for (const [key, val] of Object.entries(exercise)) {
      if (key === 'muscleGroup') continue // avoid duplicating on re-runs
      next[key] = val
      if (key === 'equipments') next.muscleGroup = muscleGroup
    }
    // If equipments wasn't present for some record, append at the end.
    if (!('muscleGroup' in next)) next.muscleGroup = muscleGroup

    return next
  })

  await writeFile(DATA_PATH, JSON.stringify(updated, null, 2) + '\n', 'utf-8')

  const total = updated.length
  console.log('muscleGroup distribution:')
  for (const group of ['chest', 'back', 'legs', 'shoulders', 'arms', 'core']) {
    console.log(`  ${group.padEnd(10)} ${distribution[group]}`)
  }
  console.log(`  ${'null'.padEnd(10)} ${nullCount}`)
  console.log(`  ${'total'.padEnd(10)} ${total}`)

  if (nullCount > 40) {
    console.warn(
      `\n⚠️  WARNING: ${nullCount} records are null (> 40 expected). ` +
        `Only cardio/unmappable exercises should be null — investigate.`
    )
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
