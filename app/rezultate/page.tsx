import { readFile } from "node:fs/promises"
import path from "node:path"
import { ResultsOverview } from "@/components/results-overview"
import type { GeneratedOverviewData } from "@/lib/generated-data"

export default async function OverviewPage() {
  const filePath = path.join(process.cwd(), "public", "generated", "overview.json")
  const fileContents = await readFile(filePath, "utf8")
  const data = JSON.parse(fileContents) as GeneratedOverviewData

  return <ResultsOverview data={data} />
}
