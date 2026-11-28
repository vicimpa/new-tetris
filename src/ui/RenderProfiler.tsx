import { repeatTiming } from "&data/config";
import { renderProfile, renderProfileEnabled, toggleRenderProfile } from "&utils/renderProfile";
import { useSignals } from "@preact/signals-react/runtime";

export function ProfilerToggle() {
  useSignals();
  const enabled = renderProfileEnabled.value;
  return (
    <button
      className="settings-entry"
      aria-label="Render profiler"
      aria-pressed={enabled}
      onClick={toggleRenderProfile}
    >
      Render profiler <span>{enabled ? 'On' : 'Off'}</span>
    </button>
  );
}

const ms = (time: number) => time.toFixed(2);

export function RenderProfiler() {
  useSignals();
  if (!renderProfileEnabled.value) return null;
  const profile = renderProfile.value;
  const timing = repeatTiming.value;

  return (
    <aside className="render-profiler" aria-label="Render profiler">
      <header>
        <h2>Render profiler</h2>
        <button aria-label="Close render profiler" onClick={toggleRenderProfile}>×</button>
      </header>
      <p className="profiler-input">
        DAS {timing.das} ms · ARR {timing.arr ? `${timing.arr} ms` : 'Instant'}
      </p>
      {profile ? (
        <>
          <dl className="profiler-frames">
            <div><dt>FPS</dt><dd>{profile.fps.toFixed(1)}</dd></div>
            <div><dt>Frame p95</dt><dd>{profile.p95.toFixed(1)} ms</dd></div>
            <div><dt>Slow frames</dt><dd>{profile.slowFrames} &gt; 25 ms</dd></div>
            <div><dt>Worst frame</dt><dd>{profile.worst.toFixed(1)} ms</dd></div>
          </dl>
          <table>
            <caption>CPU per frame · last 2 s</caption>
            <thead><tr><th scope="col">Stage</th><th scope="col">Avg ms</th><th scope="col">Peak ms</th></tr></thead>
            <tbody>
              {profile.rows.map(row => (
                <tr key={row.name}>
                  <th scope="row">{row.name}</th>
                  <td>{row.calls ? ms(row.average) : '—'}</td>
                  <td>{row.calls ? ms(row.peak) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : <p className="profiler-input">Collecting frames…</p>}
    </aside>
  );
}
