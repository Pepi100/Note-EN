import { createClient } from "@/lib/supabase/server"
import type { Exercise } from "@/lib/exercise-utils"

const exerciseColumns =
  "id, exercise_number, topic, domain, chapter, grade, origin, prompt_text, additional_text, image_url, answer_type, options"
const exerciseListColumns =
  "id, exercise_number, topic, domain, chapter, grade, origin, prompt_text, answer_type"
const exercisePageSize = 500

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function parseExercise(value: unknown): Exercise | null {
  if (!isRecord(value)) return null

  const {
    id,
    exercise_number,
    topic,
    domain,
    chapter,
    grade,
    origin,
    prompt_text,
    additional_text,
    image_url,
    answer_type,
    options,
  } = value

  if (
    typeof id !== "string"
    || typeof exercise_number !== "number"
    || !Number.isSafeInteger(exercise_number)
    || exercise_number < 1
    || typeof topic !== "string"
    || typeof domain !== "string"
    || typeof chapter !== "string"
    || typeof grade !== "number"
    || !Number.isInteger(grade)
    || typeof origin !== "string"
    || typeof prompt_text !== "string"
    || (additional_text != null && typeof additional_text !== "string")
    || (image_url != null && typeof image_url !== "string")
    || typeof answer_type !== "string"
  ) {
    return null
  }

  return {
    id,
    exercise_number,
    topic,
    domain,
    chapter,
    grade,
    origin,
    prompt_text,
    additional_text: additional_text ?? null,
    image_url: image_url ?? null,
    answer_type,
    options: options ?? null,
  }
}

async function getCurrentUserId(supabase: ReturnType<typeof createClient>) {
  const { data, error } = await supabase.auth.getClaims()

  if (error && error.name !== "AuthSessionMissingError") {
    console.error("Unable to verify the user for exercise progress:", error)
    return { error: "Sesiunea nu a putut fi verificată.", userId: null }
  }

  return { error: null, userId: data?.claims?.sub ?? null }
}

async function getSolvedExerciseIds(userId: string | null, exerciseIds: string[]) {
  if (!userId || exerciseIds.length === 0) {
    return { error: null, solvedIds: new Set<string>() }
  }

  const supabase = createClient()
  const solvedIds = new Set<string>()
  const queryStart = performance.now()

  for (let offset = 0; offset < exerciseIds.length; offset += exercisePageSize) {
    const { data, error } = await supabase
      .from("user_exercise_progress")
      .select("exercise_id")
      .eq("user_id", userId)
      .eq("status", "solved")
      .in("exercise_id", exerciseIds.slice(offset, offset + exercisePageSize))

    if (error) {
      console.info(
        `[exercise timings] Supabase progress query failed after ${(performance.now() - queryStart).toFixed(2)} ms`,
      )
      console.error("Unable to load the user's exercise progress:", error)
      return { error: "Starea exercițiilor nu a putut fi încărcată.", solvedIds: new Set<string>() }
    }

    for (const row of data) {
      if (typeof row.exercise_id === "string") solvedIds.add(row.exercise_id)
    }
  }

  console.info(
    `[exercise timings] Supabase progress query: ${(performance.now() - queryStart).toFixed(2)} ms`,
  )
  return { error: null, solvedIds }
}

export async function getExercises() {
  const supabase = createClient()
  const [authResult, rowsResult] = await Promise.all([
    getCurrentUserId(supabase),
    (async () => {
      const rows: unknown[] = []
      const queryStart = performance.now()
      for (let offset = 0; ; offset += exercisePageSize) {
        const { data, error } = await supabase
          .from("exercises")
          .select(exerciseListColumns)
          .order("created_at", { ascending: false })
          .range(offset, offset + exercisePageSize - 1)

        if (error) {
          console.info(
            `[exercise timings] Supabase exercises query failed after ${(performance.now() - queryStart).toFixed(2)} ms`,
          )
          return { rows: null, error }
        }
        rows.push(...data)
        if (data.length < exercisePageSize) break
      }

      console.info(
        `[exercise timings] Supabase exercises query: ${(performance.now() - queryStart).toFixed(2)} ms (${rows.length} rows)`,
      )
      return { rows, error: null }
    })(),
  ])
  if (authResult.error) {
    return { error: authResult.error, exercises: [], solvedIds: new Set<string>() }
  }
  if (rowsResult.error || !rowsResult.rows) {
    console.error("Unable to load exercises:", rowsResult.error)
    return {
      error: "Exercițiile nu au putut fi încărcate.",
      exercises: [],
      solvedIds: new Set<string>(),
    }
  }

  const processingStart = performance.now()
  const parsedExercises = rowsResult.rows.map(parseExercise)
  if (parsedExercises.some((exercise) => exercise === null)) {
    console.error("The exercises table contains rows with an invalid shape.")
    return {
      error: "Datele exercițiilor sunt invalide.",
      exercises: [],
      solvedIds: new Set<string>(),
    }
  }

  const validExercises = parsedExercises.filter((exercise): exercise is Exercise => exercise !== null)
  console.info(
    `[exercise timings] Exercise data processing: ${(performance.now() - processingStart).toFixed(2)} ms`,
  )
  const progress = await getSolvedExerciseIds(
    authResult.userId,
    validExercises.map(({ id }) => id),
  )
  if (progress.error) {
    return { error: progress.error, exercises: [], solvedIds: new Set<string>() }
  }

  return { error: null, exercises: validExercises, solvedIds: progress.solvedIds }
}

export async function getExercise(id: string) {
  const supabase = createClient()
  const { error: authError, userId } = await getCurrentUserId(supabase)
  if (authError) return { error: authError, exercise: null, solved: false, userId: null }

  const { data, error } = await supabase
    .from("exercises")
    .select(exerciseColumns)
    .eq("id", id)
    .maybeSingle()

  if (error) {
    console.error("Unable to load exercise details:", error)
    return { error: "Exercițiul nu a putut fi încărcat.", exercise: null, solved: false, userId }
  }

  if (!data) return { error: null, exercise: null, solved: false, userId }

  const exercise = parseExercise(data)
  if (!exercise) {
    console.error("The exercise detail row has an invalid shape.")
    return { error: "Datele exercițiului sunt invalide.", exercise: null, solved: false, userId }
  }

  const progress = await getSolvedExerciseIds(userId, [exercise.id])
  if (progress.error) {
    return { error: progress.error, exercise: null, solved: false, userId }
  }

  return { error: null, exercise, solved: progress.solvedIds.has(exercise.id), userId }
}
