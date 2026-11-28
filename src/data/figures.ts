import { figure } from "&core/Figure";
import { clone } from "&utils/clone";

export const figures = {
  I: figure('I', '    ', '####').color('#1fefec'),
  J: figure('J', '#  ', '###').color('#6c6cd0'),
  L: figure('L', '  #', '###').color('#ea8f08'),
  O: figure('O', '##', '##').color('#edf10a'),
  S: figure('S', ' ##', '## ').color('#20f307'),
  T: figure('T', ' # ', '###').color('#bc97d5'),
  Z: figure('Z', '## ', ' ##').color('#e90007'),
};

export function makeFigureSource(random: () => number) {
  let bag = [] as (keyof typeof figures)[];
  return () => {
    if (!bag.length) {
      bag = Object.keys(figures) as (keyof typeof figures)[];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
    }
    return clone(figures[bag.pop()!]);
  };
}
