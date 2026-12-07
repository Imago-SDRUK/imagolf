import type { z } from "zod"
import type { questionSchema } from "./question"

export type Area = {
  data_zone_code: string
  centroid_lat: number
  centroid_lon: number
  name?: string // area name, where the data file has one (the MSOA files do)
  broad_area?: string // rough location of the answer, more like "East Norfolk" rather than "Gorleston-on-Sea"
  [variable: string]: string | number | undefined // variable name, e.g. "Cloud probability"
}

export type Result = {
  score: number
  distance: number | null // null if no pin was placed before time ran out
  nearestTarget: Area
  pinArea: Area | null //  area the pin was dropped
  valueScore: number // points based on area value rather than distance
}

// where the player dropped their pin, and the code of the area it landed in (null if it missed every area)
export type PlacedPin = {
  longitude: number
  latitude: number
  areaCode: string | null
}

/* Question type for the game - a string shown to the user that will give them info on what the 
target is. The question itself is a string, but we also need to store information on what variable,
and what the statistic of interest is (maximum/minimum/mean) so that we can check the answer against the target.
 For example, the question might be "Where is the area with the highest cloud probability?"
*/
export type Question = z.infer<typeof questionSchema>

export type Geography = Question["geography"]

export type Coords = {
    lat: number
    lon: number
}
