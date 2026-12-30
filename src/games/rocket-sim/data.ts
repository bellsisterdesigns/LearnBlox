export interface SpaceQuestion {
  prompt: string
  answer: string
  choices: string[]
  fact: string
}

export interface PlanetDef {
  id: string
  name: string
  color: string
  fact: string
}

export const PLANETS: PlanetDef[] = [
  { id: 'mercury', name: 'Mercury', color: '#b0bec5', fact: 'Mercury is the closest planet to the Sun and has almost no air.' },
  { id: 'venus', name: 'Venus', color: '#ffcc80', fact: 'Venus is the hottest planet because its thick clouds trap heat.' },
  { id: 'earth', name: 'Earth Orbit', color: '#4fc3f7', fact: 'Earth is the only planet we know of with liquid water oceans and life.' },
  { id: 'mars', name: 'Mars', color: '#ef6c57', fact: 'Mars is called the Red Planet because of rusty iron dust.' },
  { id: 'jupiter', name: 'Jupiter', color: '#ffb74d', fact: 'Jupiter is the largest planet and has a giant storm called the Great Red Spot.' },
  { id: 'saturn', name: 'Saturn', color: '#ffe082', fact: 'Saturn is famous for its bright icy rings.' },
  { id: 'uranus', name: 'Uranus', color: '#80deea', fact: 'Uranus spins on its side like a rolling ball.' },
  { id: 'neptune', name: 'Neptune', color: '#5c6bc0', fact: 'Neptune is a windy blue ice giant far from the Sun.' },
]

export const SPACE_QUESTIONS: SpaceQuestion[] = [
  { prompt: 'What star does Earth orbit?', answer: 'The Sun', choices: ['The Sun', 'The Moon', 'Mars', 'Polaris only'], fact: 'The Sun is a star at the center of our solar system.' },
  { prompt: 'How many planets are in our solar system?', answer: '8', choices: ['8', '3', '12', '100'], fact: 'The eight planets are Mercury through Neptune.' },
  { prompt: 'Which planet is known as the Red Planet?', answer: 'Mars', choices: ['Mars', 'Venus', 'Neptune', 'Earth'], fact: 'Iron oxide dust makes Mars look rusty red.' },
  { prompt: 'Which planet has the most famous rings?', answer: 'Saturn', choices: ['Saturn', 'Mercury', 'Earth', 'Mars'], fact: 'Saturn’s rings are made of ice and rock.' },
  { prompt: 'What is the largest planet?', answer: 'Jupiter', choices: ['Jupiter', 'Earth', 'Mercury', 'Mars'], fact: 'Jupiter could fit more than 1,000 Earths inside it.' },
  { prompt: 'Which planet is closest to the Sun?', answer: 'Mercury', choices: ['Mercury', 'Neptune', 'Earth', 'Saturn'], fact: 'A year on Mercury is only 88 Earth days.' },
  { prompt: 'What do we call a natural object that orbits a planet?', answer: 'Moon', choices: ['Moon', 'Comet tail', 'Volcano', 'Cloud'], fact: 'Earth has one moon; Jupiter has many.' },
  { prompt: 'Which planet is famous for spinning on its side?', answer: 'Uranus', choices: ['Uranus', 'Earth', 'Mars', 'Mercury'], fact: 'Uranus may have been tipped by a huge ancient crash.' },
  { prompt: 'What force keeps planets in orbit?', answer: 'Gravity', choices: ['Gravity', 'Magnet stickers', 'Wind', 'Sound'], fact: 'Gravity pulls objects toward each other.' },
  { prompt: 'Which planet is farthest from the Sun?', answer: 'Neptune', choices: ['Neptune', 'Earth', 'Venus', 'Mars'], fact: 'Neptune takes about 165 Earth years to orbit the Sun.' },
  { prompt: 'What is a light-year a measure of?', answer: 'Distance', choices: ['Distance', 'Temperature', 'Loudness', 'Weight'], fact: 'A light-year is how far light travels in one year.' },
  { prompt: 'Which planet is called Earth’s twin in size?', answer: 'Venus', choices: ['Venus', 'Jupiter', 'Mercury', 'Neptune'], fact: 'Venus is almost the same size as Earth, but much hotter.' },
  { prompt: 'What galaxy is our solar system in?', answer: 'Milky Way', choices: ['Milky Way', 'Candy Way', 'Moon Road', 'Sun Street'], fact: 'The Milky Way is a huge spiral galaxy.' },
  { prompt: 'What do astronauts wear to breathe in space?', answer: 'Spacesuit', choices: ['Spacesuit', 'Raincoat', 'Pajamas', 'Cowboy hat'], fact: 'A spacesuit supplies air, pressure, and protection.' },
  { prompt: 'What is the Moon’s gravity compared with Earth?', answer: 'Weaker', choices: ['Weaker', 'Stronger', 'Exactly the same', 'Zero forever'], fact: 'You would weigh less on the Moon than on Earth.' },
  { prompt: 'Which planet has a Great Red Spot storm?', answer: 'Jupiter', choices: ['Jupiter', 'Mercury', 'Earth', 'Venus'], fact: 'The Great Red Spot is a storm bigger than Earth.' },
  { prompt: 'What rocky leftover from space can streak across the sky?', answer: 'Meteor', choices: ['Meteor', 'Castle', 'Pyramid', 'Horseshoe'], fact: 'A meteor is the streak of light; a meteorite lands on the ground.' },
  { prompt: 'What icy space object grows a glowing tail near the Sun?', answer: 'Comet', choices: ['Comet', 'Planet ring only', 'Mountain', 'River'], fact: 'Comet tails point away from the Sun.' },
  { prompt: 'Which planet is third from the Sun?', answer: 'Earth', choices: ['Earth', 'Mars', 'Venus', 'Saturn'], fact: 'Mercury, Venus, then Earth.' },
  { prompt: 'What tool helps us see distant stars and planets?', answer: 'Telescope', choices: ['Telescope', 'Spoon', 'Magnet', 'Drum'], fact: 'Telescopes collect light so faraway objects look closer.' },
  { prompt: 'A rocket needs this to push off the launchpad.', answer: 'Thrust', choices: ['Thrust', 'Silence', 'Shade', 'Snow'], fact: 'Hot gases shoot downward and push the rocket upward.' },
  { prompt: 'If a mission needs 12 fuel cells and you have 5, how many more?', answer: '7', choices: ['7', '17', '5', '12'], fact: 'Mission math helps crews pack the right supplies.' },
  { prompt: 'A rover travels 6 km each day for 4 days. How far?', answer: '24', choices: ['24', '10', '16', '28'], fact: 'Distance = speed × time, or daily km × days.' },
  { prompt: '3 astronauts each need 8 water packs. How many packs?', answer: '24', choices: ['24', '11', '16', '32'], fact: 'Multiplication finds equal groups quickly.' },
  { prompt: 'A satellite orbits Earth 5 times in 10 hours. How many hours per orbit?', answer: '2', choices: ['2', '5', '10', '15'], fact: 'Divide total time by the number of orbits.' },
  { prompt: 'Which is a dwarf planet in our solar system?', answer: 'Pluto', choices: ['Pluto', 'The Sun', 'The Moon', 'A cloud'], fact: 'Pluto is a dwarf planet in the icy Kuiper Belt.' },
  { prompt: 'What do we call the path a planet takes around the Sun?', answer: 'Orbit', choices: ['Orbit', 'Canyon', 'Tunnel', 'Bridge'], fact: 'Planets follow elliptical orbits around the Sun.' },
  { prompt: 'Which planet is the coldest and farthest?', answer: 'Neptune', choices: ['Neptune', 'Venus', 'Mercury', 'Earth'], fact: 'Neptune is extremely cold and windy.' },
  { prompt: 'What is the Sun mostly made of?', answer: 'Hydrogen and helium', choices: ['Hydrogen and helium', 'Rock and soil', 'Water and ice', 'Wood and metal'], fact: 'The Sun is a giant ball of hot gas.' },
  { prompt: 'How many moons does Earth have?', answer: '1', choices: ['1', '0', '8', '63'], fact: 'Earth’s Moon affects ocean tides.' },
  { prompt: 'A rocket stage burns 9 fuel cells, then 6 more. Total?', answer: '15', choices: ['15', '3', '16', '54'], fact: 'Add the fuel used in each burn.' },
  { prompt: 'Which planet has the shortest year?', answer: 'Mercury', choices: ['Mercury', 'Neptune', 'Saturn', 'Earth'], fact: 'Closer planets orbit the Sun faster.' },
]
