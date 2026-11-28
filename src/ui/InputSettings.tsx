import { useState } from "react";
import { Menu } from "./Menu";
import type { Controller } from "&core/Controller";
import { useSignals } from "@preact/signals-react/runtime";
import { keyCode } from "&utils/keyCode";
import { repeatTiming } from "&data/config";
import { Range } from "./Range";

const bindings = [
  ['Move left', 'moveLeftKey'],
  ['Move right', 'moveRightKey'],
  ['Rotate right', 'rotateKey'],
  ['Rotate left', 'rotateLeftKey'],
  ['Soft drop', 'softDropKey'],
  ['Hard drop', 'hardDropKey'],
  ['Hold', 'holdKey'],
] as const;

function InputKey({ title, value, onChange }: { title: string; value: string; onChange: (code: string) => void }) {
  const [editing, setEditing] = useState(false);

  return (
    <button
      aria-label={`${title} (${keyCode(value)})`}
      onBlur={() => setEditing(false)}
      onClick={() => setEditing(true)}
      onKeyDown={e => {
        if (!editing || e.code === 'Tab') return;
        e.preventDefault();
        e.stopPropagation();
        setEditing(false);
        if (e.code !== 'Escape') onChange(e.code === 'Backspace' ? 'none' : e.code);
      }}
    >
      {editing ? 'Press a key' : keyCode(value)}
    </button>
  );
}

export function InputSettings({ ctrl }: { ctrl: Controller }) {
  useSignals();

  return (
    <Menu title="Input">
      <table className="binding-table">
        <tbody>
          {bindings.map(([title, field]) => (
            <tr key={field}>
              <th scope="row">{title}</th>
              {[0, 1].map(i => (
                <td key={i}>
                  <InputKey title={`${title}, key ${i + 1}`} value={ctrl[field][i]} onChange={code => {
                    const keys = [...ctrl[field]];
                    keys[i] = code;
                    ctrl[field] = keys;
                  }} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="input-timing">
        <Range
          label="DAS · delay before repeating"
          min={0}
          max={350}
          step={1}
          value={repeatTiming.value.das}
          show={`${repeatTiming.value.das} ms`}
          onChange={e => repeatTiming.value = { ...repeatTiming.peek(), das: +e.currentTarget.value }}
        />
        <Range
          label="ARR · time between moves"
          min={0}
          max={120}
          step={1}
          value={repeatTiming.value.arr}
          show={repeatTiming.value.arr ? `${repeatTiming.value.arr} ms` : 'Instant'}
          onChange={e => repeatTiming.value = { ...repeatTiming.peek(), arr: +e.currentTarget.value }}
        />
      </div>
    </Menu>
  );
}
