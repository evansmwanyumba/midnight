import { useEffect, useState } from 'react';
import { Maximize2, Volume2, Sparkles, Clock3, X } from 'lucide-react';

type Props = {
  open: boolean;
  onClose: () => void;
  timezone: string;
  hour24: boolean;
  setHour24: (value: boolean) => void;
  sound: boolean;
  setSound: (value: boolean) => void;
  fireworks: boolean;
  setFireworks: (value: boolean) => void;
};

export function SettingsPanel(props: Props) {
  const [active, setActive] = useState(props.open);
  useEffect(() => setActive(props.open), [props.open]);
  if (!active) return null;
  const fullscreen = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  };
  return (
    <div className="settings-backdrop" onClick={props.onClose}>
      <aside className="settings-panel" onClick={(event) => event.stopPropagation()}>
        <button className="icon-button close" onClick={props.onClose} aria-label="Close settings"><X size={18} /></button>
        <p className="eyebrow">Experience</p>
        <h2>Settings</h2>
        <button className="setting-row" onClick={fullscreen}><Maximize2 /><span><b>Fullscreen</b><small>Immersive mode</small></span></button>
        <button className="setting-row" onClick={() => props.setSound(!props.sound)}><Volume2 /><span><b>Sound</b><small>{props.sound ? 'Enabled' : 'Muted'}</small></span><i className={props.sound ? 'toggle on' : 'toggle'} /></button>
        <button className="setting-row" onClick={() => props.setFireworks(!props.fireworks)}><Sparkles /><span><b>Fireworks</b><small>{props.fireworks ? 'Enabled' : 'Disabled'}</small></span><i className={props.fireworks ? 'toggle on' : 'toggle'} /></button>
        <button className="setting-row" onClick={() => props.setHour24(!props.hour24)}><Clock3 /><span><b>Clock format</b><small>{props.hour24 ? '24-hour' : '12-hour'}</small></span></button>
        <div className="timezone">TIMEZONE <b>{props.timezone}</b></div>
      </aside>
    </div>
  );
}
