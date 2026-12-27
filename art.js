// Original line drawings: one ink line and one flat spot of color. Each picture is 200 x 200.
const L = (d, a = '') => `<path d="${d}" ${a}/>`;
const O = (x, y, r, a = '') => `<circle cx="${x}" cy="${y}" r="${r}" ${a}/>`;
const spot = (n, inner) => `<g fill="var(--c${n})" stroke="none">${inner}</g>`;
const ink = 'fill="currentColor" stroke="none"';
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const pt = (x, y, r, deg) => `${(x + r * Math.sin(deg * Math.PI / 180)).toFixed(1)} ${(y - r * Math.cos(deg * Math.PI / 180)).toFixed(1)}`;

const signpost = (n, c, x, y) => spot(c, O(x, y, 34)) + L('M20 176L92 112H108L180 176M100 126V136M100 150V166') + L('M130 118V44') + L('M96 54H144L154 63L144 72H96Z') + (n > 1 ? L('M164 80H122L112 89L122 98H164Z') : '') + (n > 2 ? L('M104 28H140L150 36L140 44H104Z') : '');
const ART = {
  paris: () => spot(1, O(132, 70, 44)) + L('M12 156H52C66 126 72 92 76 34C80 92 86 126 100 156H188M60 128H92M68 96H84M64 156C66 138 86 138 88 156') + L('M36 172C52 166 60 178 76 172S100 178 116 172M96 186C108 181 116 190 130 186'),
  wall: () => spot(2, '<rect x="66" y="56" width="68" height="112"/>') + L('M22 40H178M22 72H66M134 72H178M22 104H66M134 104H178M22 136H66M134 136H178M22 168H178M58 40V72M100 40V56M142 40V72M44 72V104M156 72V104M58 104V136M142 104V136M44 136V168M156 136V168') + L('M66 168V88C66 46 134 46 134 88V168'),
  stairs: () => spot(1, O(146, 50, 30)) + L('M20 172H46V150H72V128H98V106H124V84H150V62H180'),
  desert: () => spot(2, '<path d="M54 128A46 46 0 0 1 146 128Z"/>') + L('M14 128H186M92 128L64 184M108 128L136 184') + L('M42 160C48 128 40 96 46 62M46 62C34 50 22 54 16 66M46 62C36 42 24 38 14 42M46 62C48 42 60 34 70 36M46 62C60 52 72 56 78 68M46 62C52 66 56 76 54 86'),
  raven: () => spot(5, O(106, 84, 50)) + L('M14 150C70 142 130 158 186 148') + L('M62 112C74 78 94 62 116 64C120 48 140 48 144 60L164 66L145 71C146 98 124 120 102 124L48 140L68 122L46 124L62 112C84 114 104 106 118 90M98 125V148M108 122V149') + O(133, 60, 2.4, ink),
  storm: () => spot(1, '<path d="M112 62L68 126H98L82 178L142 106H110L132 62Z" transform="translate(8 6)"/>') + L('M112 62L68 126H98L82 178L142 106H110L132 62') + L('M52 74C28 72 28 42 54 44C58 18 98 16 106 38C128 22 160 40 150 62C168 64 166 78 150 76'),
  train: () => spot(4, O(100, 112, 30)) + L('M100 156A46 46 0 1 1 100.1 156M100 130A18 18 0 1 1 100.1 130M84 68L80 42H120L116 68M50 156H150L170 180H30Z') + L('M100 34C82 34 84 14 100 18C106 4 128 8 126 22C142 18 150 36 134 40'),
  dunes: () => spot(2, O(150, 54, 24)) + L('M10 154C54 128 92 172 136 150C158 140 176 146 190 152M30 178C70 162 110 186 150 174') + L('M48 146V122C44 104 50 98 58 100C64 80 74 82 80 98C86 80 96 82 100 100C106 104 108 92 110 78L122 74L126 80L117 85C117 104 114 118 104 122V148M96 150L94 122H62L60 142'),
  cosmos: () => spot(3, O(100, 100, 40)) + O(106, 96, 40) + L('M68 116C36 134 14 140 18 128C24 112 74 84 120 68C164 54 190 54 184 66C180 76 162 88 144 98') + L('M36 52V64M30 58H42M160 150V166M152 158H168'),
  tophat: () => spot(2, O(148, 128, 22)) + L('M66 124L56 44C80 34 122 34 146 44L139 106M63 102C84 110 108 111 128 107M66 124C40 122 22 128 20 136C32 158 96 158 130 150') + L('M148 130C142 124 152 118 156 126C160 138 140 142 137 130C134 112 160 106 166 122C172 142 150 154 138 146M150 150C148 164 142 174 134 184M144 168C154 160 162 162 166 168C158 174 150 174 144 168'),
  haze: () => spot(5, '<path d="M100 172C66 172 50 146 58 118C64 128 70 128 74 124C66 92 84 70 104 48C102 72 118 80 124 94C144 124 138 172 100 172Z" transform="translate(12 4)"/>') + L('M100 176C54 176 36 142 48 106C54 118 60 120 66 116C54 78 80 48 106 20C102 48 122 62 130 78C136 72 136 64 134 56C168 92 170 176 100 176M100 160C76 160 68 142 74 126C80 134 86 132 88 126C84 108 96 94 106 82C104 98 118 106 122 120C128 142 120 160 100 160'),
  clock: () => spot(3, O(110, 108, 52)) + O(100, 100, 62) + L('M100 58V100L128 116M100 38V46M162 100H154M100 162V154M38 100H46') + O(100, 100, 3, ink),
  crown: () => spot(1, O(100, 116, 38)) + L('M50 154L34 78L68 108L100 50L132 108L166 78L150 154ZM54 138H146') + O(34, 71, 6) + O(100, 43, 6) + O(166, 71, 6),
  lonestar: () => spot(2, O(108, 96, 42)) + L('M' + [0, 144, 288, 72, 216].map(a => pt(100, 100, 66, a)).join('L') + 'Z') + L('M20 178H180'),
  eclipse: () => spot(4, O(88, 82, 44)) + O(112, 78, 44) + L('M22 146C42 138 58 154 78 146S114 154 134 146S166 152 178 146M46 162C62 155 76 169 92 162S122 169 154 162M76 178C88 173 98 183 124 178'),
  frets: () => spot(4, O(118, 100, 20)) + L('M52 34V166M96 34V166M140 34V166M184 34V166') + range(6, i => L(`M16 ${50 + i * 20}H190`, `stroke-width="${1.2 + i * .3}"`)) + [[74, 50], [118, 70], [74, 90], [162, 110], [74, 130], [118, 150]].map(([x, y]) => O(x, y, 5.5, ink)).join(''),
  sign1: () => signpost(1, 1, 60, 62), sign2: () => signpost(2, 3, 62, 78), sign3: () => signpost(3, 2, 64, 96),
  amp: () => spot(4, O(112, 128, 34)) + L('M44 52H156V174H44ZM44 78H156M84 52C84 36 116 36 116 52') + O(100, 126, 34) + O(100, 126, 11) + range(4, i => O(64 + i * 24, 65, 4)),
  pick: () => spot(3, '<path d="M54 58C82 40 126 40 154 58C160 100 130 146 104 168C78 146 48 100 54 58Z" transform="translate(12 6)"/>') + L('M46 54C76 36 122 36 152 54C158 98 126 146 99 168C72 146 40 98 46 54') + L('M70 82C88 72 106 92 126 80'),
  cable: () => spot(2, O(112, 92, 36)) + L('M20 150C70 176 150 150 150 96C150 46 78 46 78 92C78 132 138 140 156 100C162 86 164 66 164 52M156 52H172V32H156ZM160 32V18H168V32'),
  metronome: () => spot(1, O(126, 74, 22)) + L('M70 172L88 36H112L130 172ZM76 132H124M100 132L134 54') + O(126, 72, 5, ink),
  bell: () => spot(1, O(112, 108, 40)) + L('M46 146C64 128 58 100 64 80C72 48 128 48 136 80C142 100 136 128 154 146ZM100 56V34M88 34H112') + L('M88 147C88 164 112 164 112 147'),
  rays: () => spot(2, O(100, 100, 32)) + O(106, 96, 32) + range(12, i => L(`M${pt(103, 98, 48, i * 30)}L${pt(103, 98, i % 2 ? 62 : 78, i * 30)}`)),
  stripes: () => spot(2, '<rect x="56" y="52" width="88" height="96"/>') + L('M30 60L164 176M58 24L52 180M24 132L178 84M92 20L176 142M30 92L182 34M130 24L98 182'),
  shades: () => spot(3, O(66, 108, 26)) + L('M22 86H178M34 86C32 122 46 134 66 132C86 130 90 112 90 86M110 86C110 112 114 130 134 132C154 134 168 122 166 86M90 94C96 88 104 88 110 94'),
  balloon: () => spot(5, O(112, 78, 40)) + L('M100 126C66 110 54 84 62 60C72 30 128 30 138 60C146 84 134 110 100 126ZM94 134H106L100 126ZM100 134C112 146 88 158 100 170S108 184 100 190M78 66C80 56 86 52 94 50'),
};
const record = n => () => spot(n, O(116, 110, 40)) + [66, 52, 40].map(r => O(100, 100, r)).join('') + O(100, 100, 18) + O(100, 100, 3, ink);
const hash = s => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

const RULES = [[/gary moore|parisienne/i, 'paris'], [/pink floyd/i, 'wall'], [/zeppelin|jimmy page/i, 'stairs'], [/eagles|california/i, 'desert'], [/ozzy/i, 'raven'], [/metallica/i, 'storm'], [/freddie king/i, 'train'], [/camel/i, 'dunes'], [/brian may|queen/i, 'cosmos'], [/slash|guns n/i, 'tophat'],
  [/hendrix/i, 'haze'], [/clapton/i, 'clock'], [/b\.? ?b\.? ?king/i, 'crown'], [/srv|stevie ray/i, 'lonestar'], [/gilmour/i, 'eclipse'], [/angus|ac ?\/?dc/i, 'bell'], [/santana/i, 'rays'], [/van halen/i, 'stripes'], [/bonamassa/i, 'shades'], [/mayer/i, 'balloon'],
  [/pentatonic/i, 'frets'], [/blues rhythm/i, 'amp'], [/essentials 2/i, 'sign2'], [/essentials 3/i, 'sign3'], [/blues essential/i, 'sign1'], [/blues lick/i, 'pick'], [/rock lick/i, 'cable'], [/picking|speed/i, 'metronome']];
// Any other group gets a record.
export const artFor = (...names) => { for (const n of names) for (const [re, k] of RULES) if (re.test(n)) return ART[k]; return record(1 + hash(names.at(-1)) % 5); };
export const picture = draw => `<svg class="line" viewBox="0 0 200 200" aria-hidden="true">${draw()}</svg>`;
export const allArt = () => [...Object.values(ART), record(3)];

// The guitar on the front page. The spot is low in the morning, high at night, wide at the weekend.
const SPOT = { dawn: [2, 122, 284, 80], night: [3, 262, 122, 64], day: [1, 212, 222, 106] };
// One circle that glides and changes color when the scene does.
export const spotStyle = scene => { const [c, x, y, r] = SPOT[scene]; return `transform:translate(${x}px,${y}px) scale(${r});fill:var(--c${c})`; };
export function poster(scene) {
  const body = 'M-24-112V-172C-62-196-114-190-126-140C-135-100-104-78-106-45C-108-8-168 10-168 88C-168 168-92 202 0 202C92 202 168 168 168 88C168 10 108-5 104-45C101-75 130-95 124-127C119-152 86-148 72-130C58-110 44-100 24-104';
  return `<svg class="line" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><circle class="spot" r="1" stroke="none" style="${spotStyle(scene)}"/>
    <g transform="translate(146 263) rotate(38) scale(.6)" stroke-width="3">${L(body)}${L('M-24-112V-420M24-104V-420')}${range(11, i => L(`M-24 ${-128 - i * (17 + i * 1.4)}H24`, 'stroke-width="1.6"'))}
    ${L('M-24-420C-34-430-36-440-34-452L-40-520C-20-512-10-526 0-518C10-526 20-512 40-520L34-452C36-440 34-430 24-420Z')}${[-446, -470, -494].map(h => O(-46, h, 6) + O(46, h, 6)).join('')}
    ${L('M-42-74H42V-42H-42ZM-42 40H42V72H-42ZM-46 98H46M-50 128H50', 'stroke-linejoin="round"')}${range(6, i => L(`M${-15 + i * 6}-440L${-20 + i * 8} 128`, 'stroke-width="1"'))}${[[102, 56], [126, 96], [88, 112], [108, 150]].map(([a, b]) => O(a, b, 9)).join('')}</g></svg>`;
}
