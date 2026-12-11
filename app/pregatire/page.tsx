"use client"

import { useMemo, useState } from "react"
import { Search } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { filterPreparationSections } from "@/lib/preparation-subjects"

export default function PregatirePage() {
  const [query, setQuery] = useState("")
  const { subjects, modernLanguages } = useMemo(
    () => filterPreparationSections(query),
    [query],
  )
  const hasResults = subjects.length > 0 || modernLanguages !== null

  return (
    <section className="mx-auto max-w-5xl space-y-8 py-2">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Pregătire</h1>
        <p className="text-muted-foreground">
          Alege materia pentru care vrei să găsești resurse de pregătire.
        </p>
      </div>

      <div className="relative max-w-xl">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          aria-label="Caută o materie"
          className="pl-9"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Caută o materie..."
          type="search"
          value={query}
        />
      </div>

      {hasResults ? (
        <>
          {subjects.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {subjects.map((subject) => (
                <section key={subject.id} aria-labelledby={`${subject.id}-title`}>
                  <Card className="h-full">
                    <CardHeader>
                      <CardTitle id={`${subject.id}-title`} className="text-lg">
                        {subject.title}
                      </CardTitle>
                    </CardHeader>
                  </Card>
                </section>
              ))}
            </div>
          )}

          {modernLanguages && (
            <section aria-labelledby={`${modernLanguages.id}-title`}>
              <Card>
                <CardHeader>
                  <CardTitle id={`${modernLanguages.id}-title`}>{modernLanguages.title}</CardTitle>
                  <CardDescription>Alege limba modernă pentru care cauți resurse.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {modernLanguages.subjects.map((subject) => (
                      <li key={subject.id} className="rounded-md border bg-muted/40 px-4 py-3 text-sm font-medium">
                        {subject.title}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </section>
          )}
        </>
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Nu am găsit nicio materie pentru „{query}”.
          </CardContent>
        </Card>
      )}
    </section>
  )
}
