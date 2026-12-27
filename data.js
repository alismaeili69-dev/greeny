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
const row = (type, group, name) => ({ id: slug(`${type}-${group}-${name}`), type, group, name, learning: false, focus: '', links: [] });
const rows = (type, groups) => Object.entries(groups).flatMap(([g, v]) => (v.items || v).map(n => row(type, g, n)));

export const seedItems = () => [...rows('skill', COURSES), ...rows('skill', PLAYERS), ...rows('song', SONGS)];
export const seedSettings = () => ({ morningStart: '06:30', morningMin: 60, eveningStart: '', eveningMin: 30, weekendMin: 45 });
export const isPlayer = g => g in PLAYERS;
export const courseUrl = i => i.type !== 'skill' ? '' : COURSES[i.group]?.url || (PLAYERS[i.group] ? YGA + slug(i.group) : '');
