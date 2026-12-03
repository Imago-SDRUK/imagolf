import type { Question, Result } from "../game/types"

function ResultsPanel({ result, question, timeUp, onClose }: { result: Result | null; question: Question; timeUp: boolean; onClose: () => void }) {
    const value = result ? Number(result.nearestTarget[question.variable]) : null
    return (
        <div className="panel panel-results">
          <h3>{timeUp ? "Time's up!" : "Results"}</h3>
          {result && (
            <>
              <p style={{ fontSize: "24px", marginBottom: "16px" }}>Score: <b>{result.score}</b></p>
              <div style={{ fontSize: "13px" }}>
                <p style={{ margin: "4px 0" }}>Target coordinates: {result.nearestTarget.centroid_lat.toFixed(3)}, {result.nearestTarget.centroid_lon.toFixed(3)}</p>
                {result.nearestTarget.name
                  ? <p style={{ margin: "4px 0" }}>Target area: {result.nearestTarget.name}</p>
                  : <p style={{ margin: "4px 0" }}>Target data zone code: {result.nearestTarget.data_zone_code}</p>}
                <p style={{ margin: "4px 0" }}>{question.variable_label || question.variable}: {value?.toFixed(1)}{question.units && ` ${question.units}`}</p>
                {result.distance === null
                  ? <p style={{ margin: "4px 0" }}>No pin placed</p>
                  : <p style={{ margin: "4px 0" }}>Distance from target: {(result.distance.toFixed(2))} km</p>}
              </div>
              <button className="close-button" onClick={onClose}>×</button>
            </>
          )}
        </div>
    )
}

export default ResultsPanel;
