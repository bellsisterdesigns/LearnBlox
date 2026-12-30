export interface HistoryQuestion {
  prompt: string
  answer: string
  choices: string[]
  fact: string
}

export interface EraDef {
  id: string
  name: string
  relic: string
  sky: string
  ground: string
  questions: HistoryQuestion[]
}

export const ERAS: EraDef[] = [
  {
    id: 'egypt',
    name: 'Ancient Egypt',
    relic: 'Pyramid Crown',
    sky: '#ffe082',
    ground: '#d7a15a',
    questions: [
      { prompt: 'What giant stone tombs did ancient Egyptians build for pharaohs?', answer: 'Pyramids', choices: ['Pyramids', 'Castles', 'Igloos', 'Skyscrapers'], fact: 'The Great Pyramid of Giza was the tallest building on Earth for thousands of years!' },
      { prompt: 'Which river helped Egyptian farms grow food?', answer: 'Nile', choices: ['Nile', 'Amazon', 'Mississippi', 'Thames'], fact: 'The Nile floods left rich soil that helped crops grow.' },
      { prompt: 'What picture writing did ancient Egyptians use?', answer: 'Hieroglyphs', choices: ['Hieroglyphs', 'Emoji', 'Morse code', 'Braille'], fact: 'Hieroglyphs can show sounds, objects, and ideas.' },
      { prompt: 'Who was a famous boy pharaoh whose tomb was found almost intact?', answer: 'Tutankhamun', choices: ['Tutankhamun', 'George Washington', 'Neil Armstrong', 'King Arthur'], fact: 'King Tut became pharaoh when he was only about nine years old.' },
      { prompt: 'What animal was often mummified and honored in Egypt?', answer: 'Cat', choices: ['Cat', 'Penguin', 'Kangaroo', 'Panda'], fact: 'Cats were treasured and linked to the goddess Bastet.' },
      { prompt: 'What is a mummy?', answer: 'A preserved body', choices: ['A preserved body', 'A type of boat', 'A desert storm', 'A gold coin'], fact: 'Egyptians wrapped mummies in linen to protect them for the afterlife.' },
      { prompt: 'What desert animal carried goods across Egypt?', answer: 'Camel', choices: ['Camel', 'Polar bear', 'Moose', 'Seal'], fact: 'Camels can travel far with little water, perfect for desert trade.' },
      { prompt: 'What title did Egyptian rulers use?', answer: 'Pharaoh', choices: ['Pharaoh', 'President', 'Sheriff', 'Astronaut'], fact: 'Pharaohs were both kings and religious leaders.' },
    ],
  },
  {
    id: 'knights',
    name: 'Medieval Knights',
    relic: 'Knight Shield',
    sky: '#90caf9',
    ground: '#7cb342',
    questions: [
      { prompt: 'What stone fortress did many medieval lords live in?', answer: 'Castle', choices: ['Castle', 'Teepee', 'Space station', 'Lighthouse'], fact: 'Castles had thick walls, towers, and sometimes a moat.' },
      { prompt: 'What metal suit did knights wear in battle?', answer: 'Armor', choices: ['Armor', 'Pajamas', 'Spacesuit', 'Raincoat'], fact: 'A full suit of armor could weigh as much as a large dog!' },
      { prompt: 'What code told knights to be brave and fair?', answer: 'Chivalry', choices: ['Chivalry', 'Gravity', 'Recycling', 'Photosynthesis'], fact: 'Chivalry asked knights to protect others and keep their word.' },
      { prompt: 'Who was the ruler a knight often served?', answer: 'King or lord', choices: ['King or lord', 'Mayor of Mars', 'Ship captain only', 'Zookeeper'], fact: 'Knights promised loyalty to their lord in return for land or protection.' },
      { prompt: 'What contest let knights show riding and lance skills?', answer: 'Joust', choices: ['Joust', 'Swim meet', 'Spelling bee', 'Rocket race'], fact: 'In a joust, two knights charged on horseback with lances.' },
      { prompt: 'What job copied books by hand in monasteries?', answer: 'Scribe', choices: ['Scribe', 'Pilot', 'DJ', 'Astronaut'], fact: 'Before printing presses, scribes wrote every page by hand.' },
      { prompt: 'What did a blacksmith make for knights?', answer: 'Swords and tools', choices: ['Swords and tools', 'Ice cream', 'Video games', 'Plastic toys'], fact: 'Blacksmiths heated metal and hammered it into shape.' },
      { prompt: 'What is a moat?', answer: 'A water ditch around a castle', choices: ['A water ditch around a castle', 'A knight’s horse', 'A royal crown', 'A type of bread'], fact: 'Moats made it harder for enemies to reach castle walls.' },
    ],
  },
  {
    id: 'revolution',
    name: 'American Revolution',
    relic: 'Liberty Bell',
    sky: '#bbdefb',
    ground: '#8d6e63',
    questions: [
      { prompt: 'Which country did the American colonies break away from?', answer: 'Great Britain', choices: ['Great Britain', 'Egypt', 'Japan', 'Brazil'], fact: 'The colonies wanted a say in their own laws and taxes.' },
      { prompt: 'Who was the first president of the United States?', answer: 'George Washington', choices: ['George Washington', 'Neil Armstrong', 'King Tut', 'Sheriff Woody'], fact: 'Washington also led the Continental Army.' },
      { prompt: 'What document begins with “We hold these truths”?', answer: 'Declaration of Independence', choices: ['Declaration of Independence', 'A grocery list', 'A comic book', 'A weather report'], fact: 'The Declaration was adopted on July 4, 1776.' },
      { prompt: 'What bell became a symbol of American liberty?', answer: 'Liberty Bell', choices: ['Liberty Bell', 'School bell only', 'Cowbell', 'Bicycle bell'], fact: 'The Liberty Bell hangs in Philadelphia.' },
      { prompt: 'What tax protest dumped tea into Boston Harbor?', answer: 'Boston Tea Party', choices: ['Boston Tea Party', 'Moon picnic', 'Gold rush', 'Castle feast'], fact: 'Colonists protested tea taxes by dumping tea into the harbor.' },
      { prompt: 'Who wrote much of the Declaration of Independence?', answer: 'Thomas Jefferson', choices: ['Thomas Jefferson', 'Cleopatra', 'A medieval scribe', 'An astronaut'], fact: 'Jefferson wrote the draft when he was 33.' },
      { prompt: 'What were American soldiers in the Revolution called?', answer: 'Patriots', choices: ['Patriots', 'Pharaohs', 'Astronauts', 'Miners'], fact: 'Patriots fought for independence from Britain.' },
      { prompt: 'In which city is the Liberty Bell?', answer: 'Philadelphia', choices: ['Philadelphia', 'Cairo', 'Houston', 'Denver'], fact: 'Philadelphia was a key city for America’s founding meetings.' },
    ],
  },
  {
    id: 'west',
    name: 'Wild West',
    relic: 'Golden Horseshoe',
    sky: '#ffcc80',
    ground: '#a1887f',
    questions: [
      { prompt: 'What shiny metal drew many people west in 1849?', answer: 'Gold', choices: ['Gold', 'Plastic', 'Ice', 'Cotton candy'], fact: 'The California Gold Rush brought thousands of fortune seekers.' },
      { prompt: 'What animal did cowboys herd across the plains?', answer: 'Cattle', choices: ['Cattle', 'Penguins', 'Camels only', 'Whales'], fact: 'Cowboys drove cattle to railroad towns.' },
      { prompt: 'What railroad joined the eastern and western United States?', answer: 'Transcontinental Railroad', choices: ['Transcontinental Railroad', 'A castle drawbridge', 'A moon rover', 'A pyramid ramp'], fact: 'The railroad was completed in 1869 at Promontory Summit.' },
      { prompt: 'What covered wagon route did many families travel?', answer: 'Oregon Trail', choices: ['Oregon Trail', 'Nile cruise', 'Moon path', 'Castle hallway'], fact: 'The Oregon Trail stretched about 2,000 miles.' },
      { prompt: 'What town popped up quickly near gold or railroads?', answer: 'Boomtown', choices: ['Boomtown', 'Pyramid', 'Space station', 'Moat'], fact: 'Boomtowns grew fast and sometimes emptied just as fast.' },
      { prompt: 'Who carried mail quickly on horseback in the Pony Express?', answer: 'Riders', choices: ['Riders', 'Pharaohs', 'Knights', 'Astronauts'], fact: 'Pony Express riders swapped horses at stations to keep mail moving.' },
      { prompt: 'What wide-brim hat is linked with cowboys?', answer: 'Cowboy hat', choices: ['Cowboy hat', 'Knight helmet', 'Space helmet', 'Pharaoh crown'], fact: 'Cowboy hats shaded riders from sun and rain.' },
      { prompt: 'What metal shoe protects a horse’s hoof?', answer: 'Horseshoe', choices: ['Horseshoe', 'Flip-flop', 'Ski', 'Roller skate'], fact: 'Blacksmiths fitted horseshoes so horses could travel rocky trails.' },
    ],
  },
  {
    id: 'moon',
    name: 'Moon Landing (1969)',
    relic: 'Lunar Flag',
    sky: '#212121',
    ground: '#9e9e9e',
    questions: [
      { prompt: 'Who was the first person to walk on the Moon?', answer: 'Neil Armstrong', choices: ['Neil Armstrong', 'George Washington', 'King Tut', 'A cowboy'], fact: 'Armstrong stepped onto the Moon on July 20, 1969.' },
      { prompt: 'What was the name of the Apollo 11 mission’s lunar lander?', answer: 'Eagle', choices: ['Eagle', 'Mayflower', 'Pony Express', 'Nile Queen'], fact: 'The Eagle lander carried Armstrong and Aldrin to the surface.' },
      { prompt: 'Which astronaut joined Armstrong on the Moon’s surface?', answer: 'Buzz Aldrin', choices: ['Buzz Aldrin', 'Thomas Jefferson', 'A medieval knight', 'A gold miner'], fact: 'Michael Collins stayed in orbit in the command module.' },
      { prompt: 'What did astronauts plant on the Moon?', answer: 'An American flag', choices: ['An American flag', 'A pyramid', 'A castle', 'A cactus'], fact: 'The flag was specially designed to look like it was waving.' },
      { prompt: 'Why do astronauts bounce when they walk on the Moon?', answer: 'Less gravity', choices: ['Less gravity', 'Moon cheese', 'Strong wind', 'Magnetic boots only'], fact: 'The Moon’s gravity is about one-sixth of Earth’s.' },
      { prompt: 'What agency ran the Apollo Moon missions?', answer: 'NASA', choices: ['NASA', 'A castle guild', 'A gold rush club', 'A pyramid crew'], fact: 'NASA is the United States space agency.' },
      { prompt: 'What did Apollo 11 astronauts bring back from the Moon?', answer: 'Moon rocks', choices: ['Moon rocks', 'Gold nuggets', 'Tea crates', 'Knight armor'], fact: 'Moon rocks help scientists learn how the Moon formed.' },
      { prompt: 'About how long did Apollo 11 take to reach the Moon?', answer: 'About 3 days', choices: ['About 3 days', '3 minutes', '3 years', '30 seconds'], fact: 'The crew launched on July 16 and landed on July 20, 1969.' },
    ],
  },
]

export interface DetectiveCase {
  id: string
  title: string
  clues: { era: string; question: HistoryQuestion; clue: string }[]
  deduction: string
  choices: string[]
  badge: string
}

export const DETECTIVE_CASES: DetectiveCase[] = [
  {
    id: 'pyramid-secret',
    title: 'The Pyramid Secret',
    badge: 'Pyramid Sleuth',
    deduction: 'Pharaohs',
    choices: ['Pharaohs', 'Cowboys', 'Astronauts', 'Knights'],
    clues: [
      { era: 'Ancient Egypt', clue: 'The tombs were built for kings called pharaohs.', question: ERAS[0].questions[0] },
      { era: 'Ancient Egypt', clue: 'Workers moved huge stones near the Nile.', question: ERAS[0].questions[1] },
      { era: 'Ancient Egypt', clue: 'The ruler’s title was carved in hieroglyphs.', question: ERAS[0].questions[7] },
    ],
  },
  {
    id: 'missing-banner',
    title: 'The Missing Castle Banner',
    badge: 'Castle Sleuth',
    deduction: 'A knight’s lord',
    choices: ['A knight’s lord', 'A moon rover', 'A gold pan', 'A camel'],
    clues: [
      { era: 'Medieval Knights', clue: 'The banner flew above a stone castle.', question: ERAS[1].questions[0] },
      { era: 'Medieval Knights', clue: 'A knight promised loyalty to this person.', question: ERAS[1].questions[3] },
      { era: 'Medieval Knights', clue: 'The owner hosted jousts in the yard.', question: ERAS[1].questions[4] },
    ],
  },
  {
    id: 'midnight-bell',
    title: 'The Midnight Bell',
    badge: 'Liberty Sleuth',
    deduction: 'American independence',
    choices: ['American independence', 'A gold rush', 'A moon landing', 'A pyramid party'],
    clues: [
      { era: 'American Revolution', clue: 'The bell rang for a new nation’s freedom.', question: ERAS[2].questions[3] },
      { era: 'American Revolution', clue: 'A famous paper declared the colonies free.', question: ERAS[2].questions[2] },
      { era: 'American Revolution', clue: 'The first president led the army.', question: ERAS[2].questions[1] },
    ],
  },
  {
    id: 'gold-map',
    title: 'The Gold Rush Map',
    badge: 'Frontier Sleuth',
    deduction: 'California gold',
    choices: ['California gold', 'Moon rocks', 'Castle keys', 'Nile fish'],
    clues: [
      { era: 'Wild West', clue: 'The map marks a shiny metal rush.', question: ERAS[3].questions[0] },
      { era: 'Wild West', clue: 'Boomtowns grew near the treasure.', question: ERAS[3].questions[4] },
      { era: 'Wild West', clue: 'Travelers followed trails and railroads west.', question: ERAS[3].questions[2] },
    ],
  },
]
