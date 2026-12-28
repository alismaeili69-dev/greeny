// Starting library: course and lesson names with links only. The lessons themselves stay with Your Guitar Academy.
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const YGA = 'https://yourguitaracademy.com/club/courses/';

export const COURSES = {
  'Pentatonic Mastery': { url: YGA + 'pentatonic-mastery', items: ['Exercise 1', 'Exercise 2', 'Exercise 3: three up, one down', 'Exercise 4: linking', "Exercise 5: descending 5's", 'Exercise 6', "Exercise 7: 5's along the neck", 'Exercise 8'] },
  'Blues Essentials 1': { url: YGA + 'electric-blues-essentials-level-1', items: ['The Riff and the Solo', '7th Chords and the 12 Bar', 'Major and Minor Scale', 'Keys and Turnarounds', 'Motivational Blues'] },
  'Blues Essentials 2': { url: YGA + 'electric-blues-essentials-level-2', items: ['Slow Blues Groove', 'Dominant 7th Exercise', 'Slow Blues Solo', 'One Man Band'] },
  'Blues Essentials 3': { url: YGA + 'electric-blues-essentials-level-3', items: ['Funky Blues', 'Modern Blues', 'Eight Bar Blues Rhythm', 'Soul Blues'] },
  'Blues Rhythm': { url: YGA + 'the-blues-rhythm-challenge', items: ['The Shuffle', 'Texas Shuffle', 'Slow Blues', 'Moving Riff Blues', 'The Grooves'] },
  'Blues Licks': { url: YGA + 'the-blues-lick-challenge', items: ['Lick 1', 'Lick 2', 'Lick 3', 'Lick 4', 'Lick 5'] },
  'Rock Licks': { url: YGA + 'rock-licks', items: ['Lick 1', 'Lick 2', 'Lick 3', 'Lick 4', 'Lick 5'] },
  'Picking Speed': { url: '', items: ['Alternate picking', 'Hammer-ons and pull-offs', 'Sequences across the strings', '8ths into 16ths', 'Phrases'] },
};
export const PLAYERS = {
  'Freddie King': ['Unit 1: Riff and Lead', 'Unit 2', 'Unit 3', 'Unit 4: Different Blues'],
  'B.B. King': ['Unit 1: The Fun Is Back', 'Unit 2: Minor and Major', 'Unit 3: Free Time Blues', "Unit 4: Four O'Clock Blues"],
  'Eric Clapton': ['Unit 1: Silly Beer', 'Unit 2: Minor Pentatonics', 'Unit 3: Zebra Crossing Rhythm', 'Unit 4: Zebra Crossing Lead'],
  'Jimi Hendrix': ['Unit 1: Hoodoo Baby', 'Unit 2: The Snow Screams Lucy', 'Unit 3: Right Beside the Pool Tower', 'Unit 4: Bubble Gun'],
  'David Gilmour': ['Unit 1: Uncomfortably Sensitive', 'Unit 2: Arpeggio Madness', 'Unit 3: The Layering Effect', 'Unit 4: Another Plank in the Fence'],
  'Stevie Ray Vaughan': ['Unit 1: Pride and Happiness', 'Unit 2: The Texas Shuffle', 'Unit 3: Slow Texas Blues', 'Unit 4: Texas Storm'],
  'Slash': ["Unit 1: Lovely Lady O'Mine", 'Unit 2: Welcome to the Park', 'Unit 3: Slash Licks and Scales', 'Unit 4: October Sleet'],
  'Brian May': ['Unit 1: Take a Bow', 'Unit 2: Lead Clusters', 'Unit 3: Queen of Hearts', 'Unit 4: Interval Steps', 'Unit 5: Brian Taps?'],
  'Jimmy Page': ['Unit 1: Rock & Rock', 'Unit 2: Zeppelin Riffing', 'Unit 3: Adding the Full Scale', "Unit 4: Since You've Been Liking Me"],
  'Angus Young': ['Units 1-2: For Those About to Solo', 'Unit 3: Young-isms', 'Unit 4: Channelling Angus'],
  'Carlos Santana': ["Unit 1: He's Not Anywhere", 'Unit 2: Dorian Licks', 'Unit 3: Oye Como What?! Rhythm', 'Unit 4: Oye Como What'],
  'Eddie Van Halen': ['Unit 1: Tapping Exercises', 'Unit 2: Corruption', 'Unit 3: Costa Rica', "Unit 4: Tapping and Eddie's Licks", 'Unit 5: Slap It'],
  'Joe Bonamassa': ['Unit 1: You Snooze You Blues', "Unit 2: Talkin' Tenths", 'Unit 3: Blue Gin', 'Unit 4: Whiskey Blues', 'Unit 5: Stormy Blues'],
  'John Mayer': ['Unit 1: Helium', "Unit 2: Why Did You Think I Wasn't?", 'Unit 3: Waiting on the Galaxy to Expand Rhythm', 'Unit 4: Waiting on the Galaxy to Expand Solo'],
};
const SONGS = {
  'Gary Moore': ['Parisienne Walkways', 'Midnight Blues', 'Empty Rooms', 'One Day', 'The Prophet', 'Since I Met You Baby'],
  'Pink Floyd': ['Hey You', 'Pigs', 'In the Flesh', 'Pigs on the Wing', 'Dogs'],
  'Led Zeppelin': ['Stairway to Heaven', "Babe I'm Gonna Leave You", 'Kashmir'],
  'Eagles': ['Hotel California'], 'Ozzy Osbourne': ['Mr. Crowley'], 'Metallica': ['Nothing Else Matters'],
  'Freddie King': ['Freddie King solo'], 'Camel': ['Stationary Traveller'], 'Brian May': ['Epic'],
};
// Your Guitar Academy's own videos on YouTube: id, minutes (0 is a short clip), name. Every other lesson of theirs is for members only.
const VIDEOS = {
  'Pentatonic Mastery': {
    'Exercise 1': ['kzeUFBg8-K0 16 Workout level 1'],
    'Exercise 2': ['EflycsIMI2Y 18 Workout level 2'],
    'Exercise 3: three up, one down': ['D-Z2IoIIANc 17 Workout level 3'],
    'Exercise 4: linking': ['c76DTrzzfjY 18 Workout level 4'],
    "Exercise 5: descending 5's": ['xt47pESL9Kg 15 Workout level 5'],
    'Exercise 6': ['X7k6Z88Z7Jo 15 Workout level 6'],
    "Exercise 7: 5's along the neck": ['aWs_Qe53CUM 16 Workout level 7'],
    'Exercise 8': ['c0RvmU0QjSQ 19 Workout level 8'],
  },
  'Blues Essentials 1': {
    'The Riff and the Solo': ['Wynt1u0TdkI 15 Lesson 1', 'qdszhdjkEuA 12 Lesson 2', '8Y9iuMCw0BI 17 Lesson 3', 'Z1emtPc9Yyo 14 Lesson 4', 'PNE7y115VHA 13 Lesson 5', 'ULWqgC6orG8 12 Lesson 6'],
    '7th Chords and the 12 Bar': ['xIzCD2TXep8 13 Lesson 7', 'TjBrS6XZ9Vo 12 Lesson 8', 'c8jOgbNHukk 12 Lesson 9', 'u8xmCbmwT-M 10 Lesson 10', '_CAS5y4bMoI 12 Lesson 11', 'LEbJrKfbY2s 11 Lesson 12'],
    'Major and Minor Scale': ['Wcm7mXqqlXA 12 Lesson 13', 'ef_mMPh34yQ 14 Lesson 14', 'Dd6baQqCoFo 9 Lesson 15', 'SzlVVlJL15s 12 Lesson 16', 'U9eJYnnd6F4 16 Lesson 17'],
    'Keys and Turnarounds': ['yS3HmaXZaYA 16 Lesson 18', 'T1eZEfvwncg 20 Lesson 19', 'zUDhnkZsGVY 17 Lesson 20', 'h4h_Nx2P45Y 16 Lesson 21', 'LPZZTABhErY 13 Lesson 22'],
    'Motivational Blues': ['EV-t1XvLzcU 10 Lesson 23', '3mHzBO10UHU 11 Lesson 24', 'XjhO95WmfIU 11 Lesson 25', 'ocTfo57zeAo 10 Lesson 26', 'Ddq5tW6Yd0g 15 Lesson 27'],
  },
  'Blues Essentials 2': {
    'Dominant 7th Exercise': ['X3C58xiV8Zo 0 Dominant 7th arpeggio'],
    'Slow Blues Solo': ['IGQx6Qvu5Es 25 Slow blues lead lesson'],
  },
  'Blues Essentials 3': {
    'Modern Blues': ['n0kKoZegWTo 0 Hear the solo'],
    'Eight Bar Blues Rhythm': ['Yp6dFWvIrMs 23 8 bar blues, rhythm', 'VCTckD_Vouo 16 8 bar blues, lead'],
    'Soul Blues': ['g5gfvuQ8umg 0 Hear the piece'],
  },
  'Blues Rhythm': {
    'The Shuffle': ['2qeaMlFNMPo 33 Blues Rhythm Challenge'],
    'Texas Shuffle': ['2qeaMlFNMPo 33 Blues Rhythm Challenge'],
    'Slow Blues': ['2qeaMlFNMPo 33 Blues Rhythm Challenge'],
    'Moving Riff Blues': ['2qeaMlFNMPo 33 Blues Rhythm Challenge'],
    'The Grooves': ['2qeaMlFNMPo 33 Blues Rhythm Challenge'],
  },
  'Blues Licks': {
    'Lick 1': ['-6br0qnryBU 0 Course preview, part 1'],
    'Lick 2': ['nOPeurdz_W8 0 Course preview, part 2'],
    'Lick 3': ['-GkscUchlxY 0 Course preview, part 3'],
  },
  'Rock Licks': {
    'Lick 1': ['GO0iGsLau4I 27 Five other rock licks'],
    'Lick 2': ['GO0iGsLau4I 27 Five other rock licks'],
    'Lick 3': ['GO0iGsLau4I 27 Five other rock licks'],
    'Lick 4': ['GO0iGsLau4I 27 Five other rock licks'],
    'Lick 5': ['GO0iGsLau4I 27 Five other rock licks'],
  },
  'Picking Speed': {
    'Alternate picking': ['Facf_DxXSS8 3 Alternate picking exercise'],
    'Hammer-ons and pull-offs': ['WVn9NpJa-BM 4 Legato exercise'],
  },
  'Freddie King': {
    'Unit 1: Riff and Lead': ['2XY9HI9hi-M 14 Lesson 1', 'mcLIZEzoZZw 11 Lesson 2', 'r-hcArKm1MY 15 Lesson 3'],
  },
  'B.B. King': {
    'Unit 1: The Fun Is Back': ['Mce_Mrj7KzQ 10 Lesson 1', 'qZCdXR1Djz0 10 Lesson 2', 'jMU3BCRcZnY 10 Lesson 3'],
  },
  'Eric Clapton': {
    'Unit 1: Silly Beer': ['tBjoSnmYiAI 14 Lesson 1', 'TvkODUczwX0 16 Lesson 2', 'ujqktqVhs_4 10 Lesson 3', 'gDVSk0zwYpE 14 Song: Strange Brew'],
  },
  'Jimi Hendrix': {
    'Unit 1: Hoodoo Baby': ['lrjrjWP1Pn4 17 Lesson 1', '9r_dTd-iVb0 13 Lesson 2', 'WV5_IuC9-iA 9 Lesson 3', 'PF0hujVR8G4 25 Song: Voodoo Child'],
    'Unit 2: The Snow Screams Lucy': ['8z5OtZ2TiJg 24 Song: The Wind Cries Mary', 'aYzwBOD2l3s 10 Song: The Wind Cries Mary, solo'],
  },
  'David Gilmour': {
    'Unit 1: Uncomfortably Sensitive': ['2ez3XRsqgN8 1 Lesson 1', '65c5V_GRbIE 11 Lesson 2', 'DL7_BLPeAAM 9 Lesson 3', 'VG33RYgrPNA 10 Song: Comfortably Numb', 'mPG682S8wKs 9 Song: Comfortably Numb, solo 1', 'e_WaBqIglFs 11 Song: Comfortably Numb, solo 2'],
    'Unit 4: Another Plank in the Fence': ['UWcTFIu8Zkg 12 Song: Another Brick in the Wall', 'cA42qDXq8Hw 14 Song: Another Brick in the Wall, solo'],
  },
  'Stevie Ray Vaughan': {
    'Unit 1: Pride and Happiness': ['EuXvmmDfnnE 9 Lesson 1', 'XLljuwy4swU 7 Lesson 2', 'JS-BK5Mncuo 8 Lesson 3'],
    'Unit 4: Texas Storm': ['htWutBYlwO4 38 Song: Texas Flood', 'lLhTOg9SAmg 49 Song: Texas Flood, solo'],
  },
  Slash: {
    "Unit 1: Lovely Lady O'Mine": ['ND1tGgTYxRI 1 Lesson 1', 'HnRYrdyDgkc 11 Lesson 2', 'gRDXEC7Q2-M 8 Lesson 3', "d-ic7nS8ksw 17 Song: Sweet Child O' Mine, solo 1", "DcBpYcRD1Co 21 Song: Sweet Child O' Mine, solo 2", "EcF6jWth3Fs 16 Song: Sweet Child O' Mine, fast lick"],
    'Unit 2: Welcome to the Park': ['WeumnIleb7M 30 Song: Welcome to the Jungle'],
  },
  'Brian May': {
    'Unit 1: Take a Bow': ['G71zfoIMAsk 8 Lesson 1', 'pATzKYJtQew 9 Lesson 2', 'qn_jJcM_m84 11 Lesson 3'],
    'Unit 2: Lead Clusters': ['JSlApoD2SbY 9 Lesson 9'],
  },
  'Jimmy Page': {
    'Unit 1: Rock & Rock': ['7az5ao084K4 1 Lesson 1', 'PwHeTeX83EE 9 Lesson 2', 'WtiZPX78rOc 7 Lesson 3'],
    "Unit 4: Since You've Been Liking Me": ["jaGCmbNLaaM 43 Song: Since I've Been Loving You"],
  },
  'Angus Young': {
    'Units 1-2: For Those About to Solo': ['hAyHe3Xu98A 13 Lesson 1', 'VPXUIF8QSow 14 Lesson 2', 'd0qGOKkA4AM 17 Lesson 3'],
  },
  'Carlos Santana': {
    "Unit 1: He's Not Anywhere": ['jsRRR3Lwfhk 1 Lesson 1', 'lsLmQIj82Tc 8 Lesson 2', 'FkT8qn1mv3I 7 Lesson 3'],
    'Unit 2: Dorian Licks': ['4x4D8iHYsls 15 Five Santana licks'],
  },
  'Eddie Van Halen': {
    'Unit 1: Tapping Exercises': ['iNZmO6Z2QlI 6 Lesson 1', 'xIwtTXch9UA 4 Lesson 2', 'ruVvAxI31D8 7 Lesson 3'],
  },
  'Joe Bonamassa': {
    'Unit 1: You Snooze You Blues': ['X_mzWUxHwYw 9 Lesson 1', 'QidCvoNZJ-g 7 Lesson 2', 'x5_wvaIP9vU 9 Lesson 3'],
  },
  'John Mayer': {
    'Unit 1: Helium': ['T0M57-dIPHc 23 Song: Gravity, part 1', '-Sqi2NA0QM4 24 Song: Gravity, part 2', 'p99VPTibZpU 17 Song: Gravity, solo'],
    "Unit 2: Why Did You Think I Wasn't?": ['zkWBQeWWzCY 20 Song: Who Did You Think I Was'],
  },
  'Gary Moore': {
    'Parisienne Walkways': ['AkYwBujKrUc 13 Chords', 'cUEUKDbuW4E 13 Lead', 'iulQgZUHOc8 3 The long held note'],
  },
  Metallica: {
    'Nothing Else Matters': ['3qpdqA7QnNQ 0 Tab of a short part'],
  },
  'Led Zeppelin': {
    'Stairway to Heaven': ['CBlM08jtoOo 0 Tab of a short part'],
  },
};
const row = (type, group, name) => ({ id: slug(`${type}-${group}-${name}`), type, group, name, learning: false, focus: '', links: [] });
const rows = (type, groups) => Object.entries(groups).flatMap(([g, v]) => (v.items || v).map(n => row(type, g, n)));

export const seedItems = () => [...rows('skill', COURSES), ...rows('skill', PLAYERS), ...rows('song', SONGS)];
export const seedSettings = () => ({ morningStart: '06:30', morningMin: 60, eveningStart: '', eveningMin: 30, weekendMin: 45 });
export const isPlayer = g => g in PLAYERS;
export const courseUrl = i => i.type !== 'skill' ? '' : COURSES[i.group]?.url || (PLAYERS[i.group] ? YGA + slug(i.group) : '');
const videos = new Map(seedItems().map(i => [i.id, (VIDEOS[i.group]?.[i.name] || []).map(v => {
  const [, id, min, name] = v.match(/^(\S+) (\d+) (.+)$/);
  return { name, min: +min, url: 'https://www.youtube.com/watch?v=' + id };
})]));
export const videosFor = i => videos.get(i.id) || [];
export const videoGroups = VIDEOS;
