// components/menu.tsx
import "./menu.css"

export function MenuDrawer({ open, onClose, onShowHelp, onShowScoring, onShowPrivacy }: {
  open: boolean;
  onClose: () => void;
  onShowHelp: () => void;
  onShowScoring: () => void;
  onShowPrivacy: () => void;
}) {
  return (
    <>
      <div className={`menu-backdrop ${open ? "open" : ""}`} onClick={onClose} />
      <div className={`menu-drawer ${open ? "open" : ""}`}>
        <button className="close-button" onClick={onClose}>×</button>
        <h2>Menu</h2>
        <button className="button-menu-item" onClick={() => { onShowHelp(); onClose() }}>How to play</button>
        <button className="button-menu-item" onClick={() => { onShowScoring(); onClose() }}>Scoring</button>
        <button className="button-menu-item" onClick={() => { onShowPrivacy(); onClose() }}>Privacy</button>
        <a className="button-menu-item" href={`${import.meta.env.BASE_URL}credits.html`} target="_blank" rel="noopener noreferrer">Credits</a>
      </div>
    </>
  )
}