
// components/help.tsx
import "./menu-content.css"

export function HelpOverlay({ show, onClose }: { show: boolean; onClose: () => void }) {
  return show ? (
    <div className="overlay-backdrop">
      <div className="panel panel-menu-popup">
        <h2>How to play</h2>
        <p>Imagolf is a map guessing game. You will be prompted with a question, and you need to place a pin on the map to indicate your answer.</p>
        <p>Once you have placed a pin, you can move it around freely until either:</p>
        <ul>
            <li>you lock in your answer (with the <i>Lock in</i> button), or</li>
            <li>the timer runs out</li>
        </ul>
        <p>Once either of these things happen, your answer will be locked in and points calculated.</p>
        <p><i>Hint: be sure to place a pin before the timer runs out, else you will score 0 points for that round!</i></p>
        <p>After each round, you will be shown the correct answer and your score for that question.</p>
        <p>There are several rounds in the game, and your score is the sum of your scores for each round.</p>
        <p>The aim is to score as many points as possible!</p>
        <p>Good luck!</p>
        <button className="button-inline" onClick={onClose}>Got it</button>
      </div>
    </div>
  ) : null
}

export function ScoringOverlay({ show, onClose }: { show: boolean; onClose: () => void }) {
  return show ? (
    <div className="overlay-backdrop">
      <div className="panel panel-menu-popup">
        <h2>Scoring</h2>
        <p>Scoring is based on the <a href="https://en.wikipedia.org/wiki/Haversine_formula" target="_blank" rel="noopener noreferrer">Haversine distance</a> between
        your guess and the correct answer.</p>
        <p>The closer you are, the higher your score. The maximum score for a round is 1000 points.</p>
        <p> Answers within 50 km of the correct answer will get full marks. Answers 100 km away will receive half of the total,
            and scores continue to decay exponentially with distance after that.
        </p>
        <p>You can also get partial credit, up to 500 points, if the area you pick is in the best 5% for the question,
            even if it's far away from the answer.</p>
        <p><i>Remember: If you do not place a pin before the timer runs out, you will score 0 points for that round.</i></p>
        <button className="button-inline" onClick={onClose}>Got it</button>
      </div>
    </div>
  ) : null
}

export function PrivacyOverlay({ show, onClose }: { show: boolean; onClose: () => void }) {
  return show ? (
    <div className="overlay-backdrop">
      <div className="panel panel-menu-popup">
        <h2>Privacy</h2>
        <p>Imagolf doesn't ask for your name or any other personal details, and doesn't use cookies.</p>
        <ul>
          <li><b>Hosting.</b> The game is hosted on GitHub Pages. GitHub receives your IP address when you load the game and may keep it in its logs for security.
            See the <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener noreferrer">GitHub privacy statement</a>.</li>
          <li><b>Background map.</b> Map information is provided by OpenFreeMap, which may log IP addresses for security purposes or if errors occur.
            See the <a href="https://openfreemap.org/privacy/" target="_blank" rel="noopener noreferrer">OpenFreeMap privacy policy</a>.</li>
          <li><b>Visitor statistics.</b> We count visits using Umami, which Imago runs on its own server. It records the page visited, the referring website,
            your browser, operating system, device type and country. It uses your IP address to work out your country but doesn't store it, and it doesn't use cookies.</li>
          <li><b>Local storage.</b> Your browser remembers whether you have seen the "How to play" screen. This is stored only on your device.</li>
        </ul>
        <p>GitHub and OpenFreeMap are based outside the UK, so your IP address may be processed outside the UK.</p>
        <p>Imago is run by the University of Liverpool, which is responsible for this information. To contact us or use your data protection rights, see
          the <a href="https://imago.ac.uk/privacy-policy" target="_blank" rel="noopener noreferrer">Imago privacy notice</a>.</p>
        {/* Live version: add nicknames, answers and scores, where they are stored, and when they are deleted */}
        <button className="button-inline" onClick={onClose}>Close</button>
      </div>
    </div>
  ) : null
}