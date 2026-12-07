import { useEffect, useRef, useState } from "react"
import "maplibre-gl/dist/maplibre-gl.css"
import "./maplibre"
import "./map.css"
import Map, { Layer, Source, useMap, type MapRef } from "react-map-gl/maplibre"
import type { FeatureIdentifier } from "maplibre-gl"
import { DEFAULT_COLOURMAP, GEOGRAPHIES } from "../game/question"
import type { Result, Area, Geography, Question, PlacedPin } from "../game/types"

// credit statements for the various data
const CREDITS = `ONS, NRS, NISRA (OGL) · Imago UKRI · <a href="${import.meta.env.BASE_URL}credits.html" target="_blank" rel="noopener noreferrer">Credits</a>`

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

// an area's feature in its geography's boundary tiles, for setting and clearing feature state
function areaFeature(geography: Geography, area: Area): FeatureIdentifier {
    return { source: `${geography}-boundaries`, sourceLayer: geography, id: area.data_zone_code }
}

// clears one feature state key from each area. Skipped if the map has been removed (e.g. on a hot reload),
// as its feature state went with it and MapLibre throws if asked to clear it
function clearAreaState(map: MapRef, areas: Area[], geography: Geography, key: string) {
    if (!map.getMap().style) return
    for (const area of areas) {
        map.removeFeatureState(areaFeature(geography, area), key)
    }
}

function ChoroplethLayer({areas, variable, geography}: {areas: Area[], variable: string, geography: Geography}) {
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
                map.setFeatureState(areaFeature(geography, area), { value: normalised })
            }
            // Clean-up when we move to the next question
            return () => clearAreaState(map, areas, geography, "value")
            }, [map, areas, variable, geography])
            return null
}

// marks the areas in the question's data file, so questions limited to some areas (e.g. Manchester or London)
// only fill those areas before lock-in
function PlayAreaLayer({areas, geography}: {areas: Area[], geography: Geography}) {
    const { current: map } = useMap()

    useEffect(() => {
        if (!map) return
        for (const area of areas) {
            map.setFeatureState(areaFeature(geography, area), { inPlay: true })
        }
        return () => clearAreaState(map, areas, geography, "inPlay")
    }, [map, areas, geography])
    return null
}


// boundary source and layers for one geography. Every geography stays mounted and only the current one is
// visible, so switching question doesn't remove a source while its feature states are being cleaned up
function Boundaries({ geography, visible, colourStops, playAreaLoaded, showPlayAreaOutline }: {
    geography: Geography,
    visible: boolean,
    colourStops: (string | number)[],
    playAreaLoaded: boolean,
    showPlayAreaOutline: boolean
  }) {
    const layout = { visibility: visible ? "visible" : "none" } as const
    return (
        <Source
            id={`${geography}-boundaries`}
            type="vector"
            url={"pmtiles://" + window.location.origin + import.meta.env.BASE_URL + `data/${geography}.pmtiles`}
            promoteId="data_zone_code"
        >
            {/* Outlines - always visible, faded outside the play area. z-order to make them below place names, town is the lowest place name type */}
            <Layer
                id={`${geography}-outline`}
                type="line"
                source-layer={geography}
                beforeId="place_town"
                layout={layout}
                paint={{
                    "line-color": "#03CEA3", // imago teal
                    "line-width": 0.2,
                    "line-opacity": playAreaLoaded ? ["case", ["boolean", ["feature-state", "inPlay"], false], 1, 0.25] : 1,
                }}
            />
            {/* Highlight area being hovered over */}
            <Layer
                id={`${geography}-highlight`}
                type="line"
                source-layer={geography}
                layout={layout}
                paint={{
                    "line-color": "#FF8F42",
                    "line-width": ["case", ["boolean", ["feature-state", "hover"], false], 2, 0],
                }}
            />
            {/* Fill - intended to make the areas distinct on the map and show the "play area".
                Fills everything blue until the question's areas load, then dims the areas not in play */}
            <Layer
                id={`${geography}-solid`}
                type="fill"
                beforeId="place_town"
                source-layer={geography}
                layout={layout}
                paint={{
                    "fill-color": playAreaLoaded ? ["case", ["boolean", ["feature-state", "inPlay"], false], "#1877CF", "#000000"] : "#1877CF",
                    "fill-opacity": playAreaLoaded ? ["case", ["boolean", ["feature-state", "inPlay"], false], 0.2, 0.4] : 0.2,
                }}
            />
            {/* Outline just the area in play, if a question is limited to a specific area (e.g. London or Manchester) */}
            <Layer
                id={`${geography}-play-area`}
                type="line"
                source-layer={geography}
                beforeId="place_town"
                layout={{ visibility: visible && showPlayAreaOutline ? "visible" : "none" }}
                paint={{
                    "line-color": "#03CEA3", // imago teal
                    "line-width": ["interpolate", ["linear"], ["zoom"], 4, 6, 7, 3, 10, 0.5],
                    "line-opacity": ["case", ["boolean", ["feature-state", "inPlay"], false], 0.8, 0],
                }}
            />
            {/* Fill - only visible when the feature state has a value (set in the parent component) */}
            <Layer
                id={`${geography}-fill`}
                type="fill"
                source-layer={geography}
                beforeId="place_town"
                layout={layout}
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
    const geography = question?.geography || "lsoa"
    const colourmap = question?.colourmap || DEFAULT_COLOURMAP
    // flat colour distribution in [0, 100]
    const colourStops = colourmap.flatMap((colour, i) => [i / (colourmap.length - 1) * 100, colour])

    const [hoveredCode, setHoveredCode] = useState<string | null>(null)
    const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null)
    // keep the source with the code, as the geography can change between hovering and leaving an area
    const hoveredRef = useRef<FeatureIdentifier | null>(null)
    // sized from the window at first, then from the map itself whenever it resizes
    const [maxBounds, setMaxBounds] = useState(() => maxBoundsFor(window.innerWidth, window.innerHeight))
    return (
    <>
    <Map
        initialViewState={{ bounds: [-8.7, 49.8, 1.8, 60.9] }}
        maxBounds={maxBounds}
        onResize={(e) => {
            const container = e.target.getContainer()
            setMaxBounds(maxBoundsFor(container.clientWidth, container.clientHeight))
        }}
        style={{ width: "100%", height: "100%", flex: 1, minHeight: 0 }}
        mapStyle="https://tiles.openfreemap.org/styles/fiord"
        attributionControl={{ customAttribution: CREDITS }}
        interactiveLayerIds={[`${geography}-solid`, `${geography}-highlight`]}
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
            const feature = e.target.queryRenderedFeatures(e.point, { layers: [`${geography}-solid`] })[0]
            setPin({ longitude: e.lngLat.lng, latitude: e.lngLat.lat, areaCode: feature?.properties.data_zone_code ?? null })
        }}
    >
        {children}
        {GEOGRAPHIES.map(g => (
            <Boundaries
                key={g}
                geography={g}
                visible={g === geography}
                colourStops={colourStops}
                playAreaLoaded={areas.length > 0}
                showPlayAreaOutline={!locked && (question?.highlight_play_area || false)}
            />
        ))}
        <PlayAreaLayer areas={areas} geography={geography} />
        {/* Render the choropleth map once the answer is locked in */}
        <ChoroplethLayer areas={locked ? areas : []} variable={variable} geography={geography} />
        </Map>
        {/* Colour scale - only renders after the answer is locked in */}
        <ColourScale areas={locked ? areas : []} variable={variable} variableLabel={question?.variable_label || null} units={question?.units || null} colourmap={colourmap} />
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

