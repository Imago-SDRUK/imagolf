// question schema for the game, stored in a YAML file and loaded at runtime

import { z } from "zod"

export const DEFAULT_COLOURMAP = ["#1877CF", "#03CEA3"] // Imago blue to teal

// each geography has boundaries in data/<geography>.pmtiles, in a layer of the same name
export const GEOGRAPHIES = ["lsoa", "msoa"] as const

export const questionSchema = z.object({
    question: z.string(),
    file: z.string(),
    geography: z.enum(GEOGRAPHIES).default("lsoa"), /* boundaries the areas in the file are keyed on */
    highlight_play_area: z.boolean().default(false), /* outline the areas in the file before lock-in, for questions limited to a few small areas */
    variable: z.string(),
    variable_label: z.string().nullable().default(null), /* optional label for the variable, to be displayed in the UI */
    units: z.string().nullable().default(null), /* optional units for the variable, e.g. "%" */
    colourmap: z.array(z.string()).min(2).default(DEFAULT_COLOURMAP), /* colour map colours */
    statistic: z.enum(["max", "min"]),
    top_n: z.number().int().positive(), /* top N areas to reward, for e.g. if we have a dipole pattern with two large peaks, this should give a decent score */
    story: z.string().nullable().default(null), /* info about the question for educational purposes shown after answering, or null to skip the info panel */
    time_limit: z.number().int().positive().nullable().default(null) /* time limit in seconds, or null if no time limit */
})