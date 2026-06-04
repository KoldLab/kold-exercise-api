export interface Equipment {
  name: string
}

export interface Exercise {
  /**
   * The id of the exercise
   * @example "Barbell_Bench_Press_-_Medium_Grip"
   */
  exerciseId: string

  /**
   * The name of the exercise.
   * @example "Barbell Bench Press - Medium Grip"
   */
  name: string

  /**
   * The image URL of the exercise (kept as `gifUrl` for API compatibility).
   * @example "https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Barbell_Bench_Press_-_Medium_Grip/0.jpg"
   */
  gifUrl: string

  /**
   * List of equipment required for the exercise.
   * @example ["band"]
   */
  equipments: string[]

  /**
   * The primary muscle group targeted by the exercise.
   * One of: chest, back, legs, shoulders, arms, core, or null for cardio/unmapped.
   * @example "back"
   */
  muscleGroup: string | null

  /**
   * Primary body parts targeted by the exercise.
   * @example ["back"]
   */
  bodyParts: string[]

  /**
   * Primary muscles targeted by the exercise.
   * @example ["traps"]
   */
  targetMuscles: string[]

  /**
   * Secondary muscles engaged during the exercise.
   * @example ["traps", "traps", "triceps"]
   */
  secondaryMuscles: string[]

  /**
   * Step-by-step instructions to perform the exercise.
   * @example ["Step:1 Stand with your feet shoulder-width apart and place the band under your feet, holding the ends with your hands..."]
   */
  instructions: string[]
}

export interface BodyPart {
  name: string
}

export interface Muscle {
  name: string
}
