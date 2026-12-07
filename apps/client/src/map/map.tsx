import { useEffect, useRef, useState } from "react"
import "maplibre-gl/dist/maplibre-gl.css"
import "./maplibre"
import "./map.css"
import Map, { Layer, Source, useMap, type MapRef } from "react-map-gl/maplibre"
import type { FeatureIdentifier } from "maplibre-gl"
import { DEFAULT_COLOURMAP } from "../game/question"
import type { Result, Area, Question, PlacedPin } from "../game/types"

// credit statements for the various data
const CREDITS = `ONS, NRS, NISRA (OGL) · Imago UKRI · <a href="${import.meta.env.BASE_URL}credits.html" target="_blank" rel="noopener noreferrer">Credits</a>`

// coords for the UK for zooming back out on the questions
const UK_BOUNDS: [number, number, number, number] = [-8.7, 49.8, 1.8, 60.9]

// the map can't show anything outside maxBounds, so on wide screens it zooms in and crops the UK.
// Keep latitudes 48-62, and widen the longitudes with the map's aspect ratio so that whole range fits
function maxBoundsFor(width: number, height: number): [number, number, number, number] {
    const mercatorY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))
    const lonSpan = (mercatorY(62) - mercatorY(48)) * (width / height) * 180 / Math.PI
    const halfSpan = Math.max(8, lonSpan / 2) // never narrower than -12 to 4, so tall phone screens are unchanged
    return [-4 - halfSpan, 48, -4 + halfSpan, 62]
}

// children is a special React property that gets filled in with whatever is between
// the opening and closing tags of this component when it is used

function ColourScale({ areas, variable, variableLabel, units, colourmap }: { areas: Area[], variable: string, variableLabel: string | null, units: string | null, colourmap: string[] }) {
    if (areas.length === 0) return null

    const values = areas.map(a => (a as any)[variable])
    const min = Math.min(...values)
    const max = Math.max(...values)

    return (
        <div className="colour-scale">
            {/* use either the variable label if provided, or the variable name if not */}
            <h3 style={{ textAlign: "center", color: "white", textShadow: "0 1px 3px rgba(0, 0, 0, 0.8)" }}>{variableLabel || variable}{units && ` (${units})`}</h3>
            <div className="colour-scale-bar" style={{ background: `linear-gradient(to right, ${colourmap.join(", ")})` }} />
            <div className="colour-scale-labels">
                <span>{min.toFixed(1)}</span>
                <span>{max.toFixed(1)}</span>
            </div>
        </div>
    )
}

// an area's feature in the boundary tiles, for setting and clearing feature state
function areaFeature(area: Area): FeatureIdentifier {
    return { source: "boundaries", sourceLayer: "msoa", id: area.data_zone_code }
}

// clears one feature state key from each area. Skipped if the map has been removed (e.g. on a hot reload),
// as its feature state went with it and MapLibre throws if asked to clear it
function clearAreaState(map: MapRef, areas: Area[], key: string) {
    if (!map.getMap().style) return
    for (const area of areas) {
        map.removeFeatureState(areaFeature(area), key)
    }
}

function ChoroplethLayer({areas, variable}: {areas: Area[], variable: string}) {
    const { current: map } = useMap()

    // Area[] as this then gives it a length property as it is an array
    useEffect(() => {
        if (!map || areas.length == 0) return
            const values = areas.map(a => (a as any)[variable])
            const min = Math.min(...values)
            const max = Math.max(...values)

            for (const area of areas) { 
                const raw = (area as any)[variable]
                const normalised = (raw - min) / (max - min) * 100 // normalise to 0-100
                map.setFeatureState(areaFeature(area), { value: normalised })
            }
            // Clean-up when we move to the next question
            return () => clearAreaState(map, areas, "value")
            }, [map, areas, variable])
            return null
}

// marks the areas in the question's data file, so questions limited to some areas (e.g. Manchester or London)
// only fill those areas before lock-in
function PlayAreaLayer({areas}: {areas: Area[]}) {
    const { current: map } = useMap()

    useEffect(() => {
        if (!map) return
        for (const area of areas) {
            map.setFeatureState(areaFeature(area), { inPlay: true })
        }
        return () => clearAreaState(map, areas, "inPlay")
    }, [map, areas])
    return null
}


// boundary source and layers
function Boundaries({ colourStops, playAreaLoaded, showPlayAreaOutline }: {
    colourStops: (string | number)[],
    playAreaLoaded: boolean,
    showPlayAreaOutline: boolean
  }) {
    return (
        <Source
            id="boundaries"
            type="vector"
            url={"pmtiles://" + window.location.origin + import.meta.env.BASE_URL + "data/msoa.pmtiles"}
            promoteId="data_zone_code"
        >
            {/* Outlines - always visible, faded outside the play area. z-order to make them below place names, town is the lowest place name type */}
            <Layer
                id="boundaries-outline"
                type="line"
                source-layer="msoa"
                beforeId="place_town"
                paint={{
                    "line-color": "#03CEA3", // imago teal
                    "line-width": 0.2,
                    "line-opacity": playAreaLoaded ? ["case", ["boolean", ["feature-state", "inPlay"], false], 1, 0.25] : 1,
                }}
            />
            {/* Highlight area being hovered over */}
            <Layer
                id="boundaries-highlight"
                type="line"
                source-layer="msoa"
                paint={{
                    "line-color": "#FF8F42",
                    "line-width": ["case", ["boolean", ["feature-state", "hover"], false], 2, 0],
                }}
            />
            {/* Fill - intended to make the areas distinct on the map and show the "play area".
                Fills everything blue until the question's areas load, then dims the areas not in play */}
            <Layer
                id="boundaries-solid"
                type="fill"
                beforeId="place_town"
                source-layer="msoa"
                paint={{
                    "fill-color": playAreaLoaded ? ["case", ["boolean", ["feature-state", "inPlay"], false], "#1877CF", "#000000"] : "#1877CF",
                    "fill-opacity": playAreaLoaded ? ["case", ["boolean", ["feature-state", "inPlay"], false], 0.2, 0.4] : 0.2,
                }}
            />
            {/* Outline just the area in play, if a question is limited to a specific area (e.g. London or Manchester) */}
            <Layer
                id="boundaries-play-area"
                type="line"
                source-layer="msoa"
                beforeId="place_town"
                layout={{ visibility: showPlayAreaOutline ? "visible" : "none" }}
                paint={{
                    "line-color": "#03CEA3", // imago teal
                    "line-width": ["interpolate", ["linear"], ["zoom"], 4, 6, 7, 3, 10, 0.5],
                    "line-opacity": ["case", ["boolean", ["feature-state", "inPlay"], false], 0.8, 0],
                }}
            />
            {/* Fill - only visible when the feature state has a value (set in the parent component) */}
            <Layer
                id="boundaries-fill"
                type="fill"
                source-layer="msoa"
                beforeId="place_town"
                paint={{
                "fill-color": [
                    "case",
                    ["!=", ["feature-state", "value"], null],
                    ["interpolate", ["linear"], ["feature-state", "value"], ...colourStops],
                    "transparent"
                    ],

                }}
        />
        </Source>
    )
}


// main map component, restricted to the UK, with a click handler that sets the pin location if the map is not locked
export function UKMap({locked, setPin, areas, question, children}: {
    locked: boolean,
    setPin: (pin: PlacedPin) => void,
    areas: Area[],
    question: Question | null, // null before the game starts
    children: React.ReactNode
  }) {
    const variable = question?.variable || ""
    const colourmap = question?.colourmap || DEFAULT_COLOURMAP
    // flat colour distribution in [0, 100]
    const colourStops = colourmap.flatMap((colour, i) => [i / (colourmap.length - 1) * 100, colour])

    const [hoveredCode, setHoveredCode] = useState<string | null>(null)
    const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null)
    // keep the source with the code
    const hoveredRef = useRef<FeatureIdentifier | null>(null)
    // sized from the window at first, then from the map itself whenever it resizes
    const [maxBounds, setMaxBounds] = useState(() => maxBoundsFor(window.innerWidth, window.innerHeight))
    return (
    <>
    <Map
        initialViewState={{ bounds: UK_BOUNDS }}
        maxBounds={maxBounds}
        onResize={(e) => {
            const container = e.target.getContainer()
            setMaxBounds(maxBoundsFor(container.clientWidth, container.clientHeight))
        }}
        style={{ width: "100%", height: "100%", flex: 1, minHeight: 0 }}
        mapStyle="https://tiles.openfreemap.org/styles/fiord"
        attributionControl={{ customAttribution: CREDITS }}
        interactiveLayerIds={["boundaries-solid", "boundaries-highlight"]}
        // highlight areas under the cursor, and show a tooltip with the data zone code
        onMouseMove={(e) => {
            const feature = e.features?.[0]
            const map = e.target
            if (hoveredRef.current) {
                map.setFeatureState(hoveredRef.current, { hover: false })
            }
            if (feature) {
                const code = feature.properties.data_zone_code
                hoveredRef.current = { source: feature.source, sourceLayer: feature.sourceLayer, id: code }
                map.setFeatureState(hoveredRef.current, { hover: true })
                setHoveredCode(code)
                setCursorPos(e.point)
            } else {
                hoveredRef.current = null
                setHoveredCode(null)
                setCursorPos(null)
            }
        }}
        onMouseLeave={(e) => {
            if (hoveredRef.current) {
                e.target.setFeatureState(hoveredRef.current, { hover: false })
                hoveredRef.current = null
            }
            setHoveredCode(null)
            setCursorPos(null)
        }}
        onClick={(e) => {
            if (locked) return
            // query where was clicked and get the data_zone_code of the area under the cursor (if any)
            const feature = e.target.queryRenderedFeatures(e.point, { layers: ["boundaries-solid"] })[0]
            setPin({ longitude: e.lngLat.lng, latitude: e.lngLat.lat, areaCode: feature?.properties.data_zone_code ?? null })
        }}
    >
        {children}
        <Boundaries
            colourStops={colourStops}
            playAreaLoaded={areas.length > 0}
            showPlayAreaOutline={!locked && (question?.highlight_play_area || false)}
        />
        <PlayAreaLayer areas={areas} />
        {/* Render the choropleth map once the answer is locked in */}
        <ChoroplethLayer areas={locked ? areas : []} variable={variable} />
        {/* Colour scale - only renders after the answer is locked in */}
        <ColourScale areas={locked ? areas : []} variable={variable} variableLabel={question?.variable_label || null} units={question?.units || null} colourmap={colourmap} />
        </Map>
        {hoveredCode && cursorPos && (
            <div className="tooltip" style={{ left: cursorPos.x + 10, top: cursorPos.y + 10
            }}>
            {hoveredCode}
        </div>
    )}
    </>
    )   
    }

// Draws a line between the pin and the target, to quickly visualise how far away the guess was
export function LineBetweenPins({pin, result}: {pin: { longitude: number, latitude: number }, result: Result}) {
    const { current: map } = useMap()

    useEffect(() => {
        if (!map) return
        // zoom to show the pin and the target a bit closer, pad so the colour scale and results panel don't get in the way
        const { clientWidth, clientHeight } = map.getContainer()
        const padding = clientWidth <= 600
            ? { top: clientHeight / 2 + 24, bottom: 140, left: 48, right: 48 }
            : { top: 48, bottom: 48, left: 48, right: 400 + 48 }
        const lons = [pin.longitude, result.nearestTarget.centroid_lon]
        const lats = [pin.latitude, result.nearestTarget.centroid_lat]
        map.fitBounds([Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)], { padding, maxZoom: 8 })
        // zoom back out to the UK when starting the next question
        return () => {
            if (map.getMap().style) map.fitBounds(UK_BOUNDS)
        }
    }, [map, pin, result])

    return (
        <Source 
        type="geojson"
        data={{
          type: "Feature",
          geometry: {
            type: "LineString",
            coordinates: [
              [pin.longitude, pin.latitude],
              [result.nearestTarget.centroid_lon,
              result.nearestTarget.centroid_lat]
            ]   
          }
        }}
        >
          {/* dash the colour scale as navy and orange so it always shows up regardless of colour scale */}
          <Layer
          type="line"
          layout={{ "line-cap": "round" }}
          paint={{
            "line-color": "#24226F", // imago navy
            "line-width": 6,
          }}
          />
          <Layer 
          type="line"
          paint={{
            "line-color": "#FF8F42",  // imago orange
            "line-width": 2,
            "line-dasharray": [4, 4],
          }}
          />
        </Source>   
    )
}

