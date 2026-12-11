export interface PreparationSubject {
  id: string
  title: string
}

export interface PreparationSubjectGroup {
  id: string
  title: string
  subjects: PreparationSubject[]
}

export const PREPARATION_SUBJECTS: PreparationSubject[] = [
  { id: "limba-si-literatura-romana", title: "Limba și literatura română" },
  { id: "matematica", title: "Matematică" },
  { id: "istorie", title: "Istorie" },
  { id: "geografie", title: "Geografie" },
  { id: "logica-argumentare-si-comunicare", title: "Logică, argumentare și comunicare" },
  { id: "psihologie", title: "Psihologie" },
  { id: "sociologie", title: "Sociologie" },
  { id: "economie", title: "Economie" },
  { id: "filosofie", title: "Filosofie" },
  { id: "fizica", title: "Fizică" },
  { id: "chimie", title: "Chimie" },
  { id: "biologie", title: "Biologie" },
  { id: "informatica", title: "Informatică" },
]

export const MODERN_LANGUAGES_GROUP: PreparationSubjectGroup = {
  id: "limbi-moderne",
  title: "F. Limbi moderne",
  subjects: [
    { id: "limba-engleza", title: "Limba engleză" },
    { id: "limba-franceza", title: "Limba franceză" },
    { id: "limba-germana", title: "Limba germană" },
    { id: "limba-italiana", title: "Limba italiană" },
    { id: "limba-spaniola", title: "Limba spaniolă" },
    { id: "limba-rusa", title: "Limba rusă" },
    { id: "limba-portugheza", title: "Limba portugheză" },
    { id: "limba-chineza", title: "Limba chineză" },
  ],
}

function normalizeForSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("ro-RO")
    .trim()
}

export function filterPreparationSections(query: string) {
  const normalizedQuery = normalizeForSearch(query)
  if (!normalizedQuery) {
    return { subjects: PREPARATION_SUBJECTS, modernLanguages: MODERN_LANGUAGES_GROUP }
  }

  const subjects = PREPARATION_SUBJECTS.filter(({ title }) => (
    normalizeForSearch(title).includes(normalizedQuery)
  ))
  const groupTitleMatches = normalizeForSearch(MODERN_LANGUAGES_GROUP.title).includes(normalizedQuery)
  const matchingModernLanguages = MODERN_LANGUAGES_GROUP.subjects.filter(({ title }) => (
    normalizeForSearch(title).includes(normalizedQuery)
  ))

  return {
    subjects,
    modernLanguages: groupTitleMatches || matchingModernLanguages.length > 0
      ? {
          ...MODERN_LANGUAGES_GROUP,
          subjects: groupTitleMatches ? MODERN_LANGUAGES_GROUP.subjects : matchingModernLanguages,
        }
      : null,
  }
}
