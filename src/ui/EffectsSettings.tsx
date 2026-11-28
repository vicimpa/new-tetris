import { effects, meshMotion } from "&data/config";
import { useComputed } from "@preact/signals-react";
import { Menu } from "./Menu";
import { Range } from "./Range";

export const EffectsSettings = () => {
	const { shaker, drop, dash } = effects;

	return (
		<Menu title="Effects">
			<Range
				label="Background motion"
				min={0}
				max={1}
				show={useComputed(() => Math.round(meshMotion.value * 100))}
				defaultValue={meshMotion.value}
				onChange={v => meshMotion.value = +v.currentTarget.value}
				step={0.05} />

			<Range
				label="Board shake"
				min={0}
				max={1.5}
				show={useComputed(() => shaker.value * 100 | 0)}
				defaultValue={shaker.value}
				onChange={v => shaker.value = +v.currentTarget.value}
				step={0.01} />

			<Range
				label="Hard drop particles"
				min={0}
				max={1.5}
				show={useComputed(() => dash.value * 100 | 0)}
				defaultValue={dash.value}
				onChange={v => dash.value = +v.currentTarget.value}
				step={0.01} />

			<Range
				label="Line clear particles"
				min={0}
				max={1.5}
				show={useComputed(() => drop.value * 100 | 0)}
				defaultValue={drop.value}
				onChange={v => drop.value = +v.currentTarget.value}
				step={0.01} />
		</Menu>
	);
};
