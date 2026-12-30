export interface IntelCard {
  id: string
  title: string
  fact: string
  prompt: string
  answer: string
  choices: string[]
}

export const SCIENCE_ORBS: Record<string, IntelCard[]> = {
  physics: [
    { id: 'gravity', title: 'GRAVITY', fact: 'Earth’s gravity pulls objects toward its center!', prompt: 'What force pulls objects toward Earth?', answer: 'Gravity', choices: ['Gravity', 'Magnetism only', 'Sound', 'Light'] },
    { id: 'friction', title: 'FRICTION', fact: 'Friction is a force that slows sliding and rolling!', prompt: 'What happens to a rolling ball when friction acts on it?', answer: 'It slows down', choices: ['It slows down', 'It turns into ice', 'It gets heavier', 'It glows'] },
    { id: 'force', title: 'FORCE', fact: 'A force is a push or a pull that can change motion!', prompt: 'What do we call a push or a pull?', answer: 'Force', choices: ['Force', 'Color', 'Taste', 'Shadow'] },
    { id: 'light', title: 'LIGHT', fact: 'Light travels in straight lines until it bounces or bends!', prompt: 'Light travels in what kind of path?', answer: 'Straight lines', choices: ['Straight lines', 'Circles only', 'Zigzags forever', 'Squares'] },
  ],
  chemistry: [
    { id: 'states', title: 'MATTER', fact: 'Matter can be solid, liquid, or gas!', prompt: 'What are the three common states of matter?', answer: 'Solid, liquid, gas', choices: ['Solid, liquid, gas', 'Hot, cold, warm', 'Big, small, tiny', 'Hard, soft, loud'] },
    { id: 'melt', title: 'MELTING', fact: 'Melting changes a solid into a liquid!', prompt: 'Ice melting into water is a change of what?', answer: 'State of matter', choices: ['State of matter', 'Planet', 'Magnet', 'Shadow'] },
    { id: 'boil', title: 'BOILING', fact: 'Boiling turns a liquid into a gas!', prompt: 'Boiling water turns liquid into what?', answer: 'Gas', choices: ['Gas', 'Rock', 'Metal', 'Wood'] },
    { id: 'mix', title: 'MIXTURE', fact: 'A mixture combines substances that can often be separated again!', prompt: 'Salt stirred into water makes a?', answer: 'Mixture', choices: ['Mixture', 'Planet', 'Magnet', 'Fossil'] },
  ],
  biology: [
    { id: 'sun', title: 'PLANTS', fact: 'Plants use sunlight, water, and carbon dioxide to make food!', prompt: 'What do plants need to make food?', answer: 'Sunlight', choices: ['Sunlight', 'Plastic', 'Magnets', 'Rocks only'] },
    { id: 'heart', title: 'HEART', fact: 'The heart pumps blood through the circulatory system!', prompt: 'Which body system pumps blood?', answer: 'Circulatory system', choices: ['Circulatory system', 'Only the hair', 'Only the nails', 'The shadow'] },
    { id: 'oxygen', title: 'OXYGEN', fact: 'Lungs take in oxygen and release carbon dioxide!', prompt: 'What gas do humans breathe in?', answer: 'Oxygen', choices: ['Oxygen', 'Helium', 'Neon', 'Smoke'] },
    { id: 'roots', title: 'ROOTS', fact: 'Roots anchor a plant and absorb water from soil!', prompt: 'What part of a plant takes in water from soil?', answer: 'Roots', choices: ['Roots', 'Flowers only', 'Fruit only', 'Pollen only'] },
  ],
}

export const HISTORY_INTEL: Record<string, IntelCard[]> = {
  egypt: [
    { id: 'pyramid', title: 'PYRAMID', fact: 'Ancient Egyptians built giant stone pyramids as tombs for pharaohs!', prompt: 'What giant stone tombs did ancient Egyptians build for pharaohs?', answer: 'Pyramids', choices: ['Pyramids', 'Castles', 'Igloos', 'Skyscrapers'] },
    { id: 'nile', title: 'NILE', fact: 'The Nile River flooded and left rich soil for Egyptian farms!', prompt: 'Which river helped Egyptian farms grow food?', answer: 'Nile', choices: ['Nile', 'Amazon', 'Mississippi', 'Thames'] },
    { id: 'pharaoh', title: 'PHARAOH', fact: 'Egyptian rulers were called pharaohs and led both the land and religion!', prompt: 'What title did Egyptian rulers use?', answer: 'Pharaoh', choices: ['Pharaoh', 'President', 'Sheriff', 'Astronaut'] },
  ],
  knights: [
    { id: 'castle', title: 'CASTLE', fact: 'Medieval lords lived in stone castles with thick walls and towers!', prompt: 'What stone fortress did many medieval lords live in?', answer: 'Castle', choices: ['Castle', 'Teepee', 'Space station', 'Lighthouse'] },
    { id: 'armor', title: 'ARMOR', fact: 'Knights wore heavy metal armor for protection in battle!', prompt: 'What metal suit did knights wear in battle?', answer: 'Armor', choices: ['Armor', 'Pajamas', 'Spacesuit', 'Raincoat'] },
    { id: 'chivalry', title: 'CHIVALRY', fact: 'Chivalry was the knight’s code to be brave, fair, and keep promises!', prompt: 'What code told knights to be brave and fair?', answer: 'Chivalry', choices: ['Chivalry', 'Gravity', 'Recycling', 'Photosynthesis'] },
  ],
  revolution: [
    { id: 'colonies', title: 'COLONIES', fact: 'The American colonies fought for independence from Britain!', prompt: 'What did the American colonies fight for?', answer: 'Independence', choices: ['Independence', 'A new planet', 'A dragon', 'A video game'] },
    { id: 'washington', title: 'WASHINGTON', fact: 'George Washington led the Continental Army!', prompt: 'Who led the Continental Army?', answer: 'George Washington', choices: ['George Washington', 'A pharaoh', 'A knight', 'An astronaut'] },
    { id: 'liberty', title: 'LIBERTY', fact: 'Patriots wanted liberty and the right to make their own laws!', prompt: 'What freedom did the Patriots want?', answer: 'Liberty', choices: ['Liberty', 'A longer winter', 'A new moon', 'A silent bell'] },
  ],
  west: [
    { id: 'railroad', title: 'RAILROAD', fact: 'Railroads carried people and goods across the Wild West!', prompt: 'What carried people and goods across the West?', answer: 'Railroad', choices: ['Railroad', 'Spaceship', 'Pyramid', 'Canoe only'] },
    { id: 'gold', title: 'GOLD', fact: 'The Gold Rush brought many people west hoping to find gold!', prompt: 'What rush brought people west to search for treasure?', answer: 'Gold Rush', choices: ['Gold Rush', 'Moon Rush', 'Castle Rush', 'Ice Rush'] },
    { id: 'cowboy', title: 'COWBOY', fact: 'Cowboys herded cattle across open plains!', prompt: 'What animals did cowboys herd?', answer: 'Cattle', choices: ['Cattle', 'Penguins', 'Dragons', 'Whales'] },
  ],
  moon: [
    { id: 'apollo', title: 'APOLLO', fact: 'Apollo 11 landed astronauts on the Moon in 1969!', prompt: 'Which mission first landed people on the Moon?', answer: 'Apollo 11', choices: ['Apollo 11', 'Mayflower', 'Santa Maria', 'Orient Express'] },
    { id: 'armstrong', title: 'ARMSTRONG', fact: 'Neil Armstrong was the first person to walk on the Moon!', prompt: 'Who was the first person to walk on the Moon?', answer: 'Neil Armstrong', choices: ['Neil Armstrong', 'A pharaoh', 'A cowboy', 'A knight'] },
    { id: 'gravity', title: 'MOON GRAVITY', fact: 'The Moon has weaker gravity, so astronauts can bounce higher!', prompt: 'Why can astronauts bounce higher on the Moon?', answer: 'Weaker gravity', choices: ['Weaker gravity', 'Stronger magnets', 'No sunlight', 'Thicker air'] },
  ],
}

export const ROCKET_INTEL: IntelCard[] = [
  { id: 'sun', title: 'SUN', fact: 'The Sun is the star at the center of our solar system!', prompt: 'What star sits at the center of our solar system?', answer: 'The Sun', choices: ['The Sun', 'The Moon', 'Mars', 'A comet'] },
  { id: 'orbit', title: 'ORBIT', fact: 'Planets travel around the Sun in paths called orbits!', prompt: 'What do we call a planet’s path around the Sun?', answer: 'Orbit', choices: ['Orbit', 'Canyon', 'Castle', 'Puzzle'] },
  { id: 'moon', title: 'MOON', fact: 'The Moon is Earth’s natural satellite and reflects sunlight!', prompt: 'What is Earth’s natural satellite?', answer: 'The Moon', choices: ['The Moon', 'Mars', 'The Sun', 'A cloud'] },
  { id: 'fuel', title: 'FUEL', fact: 'Rockets burn fuel to push themselves upward into space!', prompt: 'What do rockets burn to launch upward?', answer: 'Fuel', choices: ['Fuel', 'Sand', 'Leaves', 'Ice cream'] },
]
