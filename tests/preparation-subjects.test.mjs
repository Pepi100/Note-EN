import assert from "node:assert/strict"
import test from "node:test"
import {
  MODERN_LANGUAGES_GROUP,
  PREPARATION_SUBJECTS,
  filterPreparationSections,
} from "../lib/preparation-subjects.ts"

test("defines every standalone subject and keeps modern languages in one final group", () => {
  assert.deepEqual(
    PREPARATION_SUBJECTS.map(({ title }) => title),
    [
      "Limba și literatura română",
      "Matematică",
      "Istorie",
      "Geografie",
      "Logică, argumentare și comunicare",
      "Psihologie",
      "Sociologie",
      "Economie",
      "Filosofie",
      "Fizică",
      "Chimie",
      "Biologie",
      "Informatică",
    ],
  )
  assert.equal(MODERN_LANGUAGES_GROUP.title, "F. Limbi moderne")
  assert.deepEqual(
    MODERN_LANGUAGES_GROUP.subjects.map(({ title }) => title),
    [
      "Limba engleză",
      "Limba franceză",
      "Limba germană",
      "Limba italiană",
      "Limba spaniolă",
      "Limba rusă",
      "Limba portugheză",
      "Limba chineză",
    ],
  )
})

test("search narrows standalone subjects and modern languages independently", () => {
  const chemistry = filterPreparationSections("chimie")
  assert.deepEqual(chemistry.subjects.map(({ title }) => title), ["Chimie"])
  assert.equal(chemistry.modernLanguages, null)

  const german = filterPreparationSections("germană")
  assert.deepEqual(german.subjects, [])
  assert.deepEqual(german.modernLanguages?.subjects.map(({ title }) => title), ["Limba germană"])
})

test("searching the modern-language heading retains its complete group", () => {
  const result = filterPreparationSections("limbi moderne")

  assert.deepEqual(result.subjects, [])
  assert.equal(result.modernLanguages?.title, "F. Limbi moderne")
  assert.equal(result.modernLanguages?.subjects.length, 8)
})
