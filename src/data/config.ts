import { signalPackedStore } from "&utils/signals";
import { effect, signal } from "@preact/signals-react";
import { t } from "@vicimpa/data-pack";
import { defaultRepeatTiming } from "&core/HeldMotion";

const effectsStore = await signalPackedStore('effects', t.obj({
  shaker: t.float(),
  dash: t.float(),
  drop: t.float()
}), { shaker: 1, dash: 1, drop: 1 });

export const meshMotion = await signalPackedStore('meshMotion', t.float(), 1);
export const repeatTiming = await signalPackedStore('repeatTiming', t.obj({
  das: t.uint(), arr: t.uint(),
}), defaultRepeatTiming);

export const readRepeatTiming = () => repeatTiming.peek();

export const effects = {
  shaker: signal(effectsStore.value.shaker),
  dash: signal(effectsStore.value.dash),
  drop: signal(effectsStore.value.drop),
};

effect(() => {
  effectsStore.value = {
    shaker: effects.shaker.value,
    dash: effects.dash.value,
    drop: effects.drop.value,
  };
});
