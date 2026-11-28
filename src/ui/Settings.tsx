import { Menu } from "./Menu";
import { EffectsSettings } from "./EffectsSettings";
import { AudioSettings } from "./AudioSettings";
import { InputSettings } from "./InputSettings";
import { ProfilerToggle } from "./RenderProfiler";
import type { Controller } from "&core/Controller";

export function Settings({ ctrl, onOpen }: { ctrl: Controller; onOpen: () => void }) {
  return (
    <Menu title="Settings" icon="⚙" onOpen={onOpen}>
      <div className="settings-list">
        <InputSettings ctrl={ctrl} />
        <AudioSettings />
        <EffectsSettings />
        <ProfilerToggle />
      </div>
    </Menu>
  );
}
