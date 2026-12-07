import type { Area, Question, Result } from "../game/types"

function ResultsPanel({ result, question, timeUp, onClose }: { result: Result | null; question: Question; timeUp: boolean; onClose: () => void }) {
    const formatValue = (area: Area) => `${Number(area[question.variable]).toFixed(1)}${question.units ? ` ${question.units}` : ""}`
    // area name + a rough geographical descriptor (like the city or county)
    const formatPlace = (area: Area) => [area.name || area.data_zone_code, area.broad_area].filter(Boolean).join(", ")
    return (
        <div className="panel panel-results">
          <h3>{timeUp ? "Time's up!" : "Results"}</h3>
          {result && (
            <>
              <p style={{ fontSize: "24px", marginBottom: "16px" }}>Score: <b>{result.score}</b></p>
              {/* generously give points out if the user guessed a vaguely right area even if it wasn't the peak */}
              {result.valueScore > 0 && result.valueScore === result.score && (
                <p className="partial-credit">Partial credit! Your guess is in the best 5%.</p>
              )}
              <div style={{ fontSize: "13px" }}>
                <p style={{ margin: "4px 0" }}>Target coordinates: {result.nearestTarget.centroid_lat.toFixed(3)}, {result.nearestTarget.centroid_lon.toFixed(3)}</p>
                <p style={{ margin: "4px 0" }}>{result.nearestTarget.name ? "Target area" : "Target data zone code"}: {formatPlace(result.nearestTarget)}</p>
                <p style={{ margin: "4px 0" }}>{question.variable_label || question.variable}: {formatValue(result.nearestTarget)}</p>
                {result.distance === null
                  ? <p style={{ margin: "4px 0" }}>No pin placed</p>
                  : <p style={{ margin: "4px 0" }}>Distance from target: {(result.distance.toFixed(2))} km</p>}
                {result.pinArea && (
                  <p style={{ margin: "4px 0" }}>Your area: {formatPlace(result.pinArea)} ({formatValue(result.pinArea)})</p>
                )}
              </div>
              <button className="close-button" onClick={onClose}>×</button>
            </>
          )}
        </div>
    )
}

export default ResultsPanel;
