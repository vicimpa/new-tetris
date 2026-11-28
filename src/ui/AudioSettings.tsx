import { Menu } from "./Menu";
import { Volume } from "./Volume";
import { Range } from "./Range";
import { dangerVolume } from "&sound";
import { clearSound, dangerSound } from "&sound/cues";
import { useSignals } from "@preact/signals-react/runtime";

export function AudioSettings() {
  useSignals();
  const level = dangerVolume.value;

  return (
    <Menu title="Audio">
      <Volume />
      <Range
        label="Danger alerts"
        min={0} max={1} step={.05}
        defaultValue={level}
        show={level ? `${Math.round(level * 100)}%` : 'Off'}
        onChange={event => { dangerVolume.value = +event.currentTarget.value; }}
      />
      <div className="audio-previews">
        <button onClick={() => clearSound(2, null, false, 0)}>Test clear</button>
        <button disabled={!level} onClick={() => dangerSound(true, 1, level)}>Test alert</button>
      </div>
    </Menu>
  );
}
