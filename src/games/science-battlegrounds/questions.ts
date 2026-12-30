export type ScienceTopic = 'physics' | 'chemistry' | 'biology'

export interface ScienceQuestion {
  topic: ScienceTopic
  prompt: string
  answer: string
  choices: string[]
  fact: string
}

export const SCIENCE_QUESTIONS: ScienceQuestion[] = [
  { topic: 'physics', prompt: 'What force pulls objects toward Earth?', answer: 'Gravity', choices: ['Gravity', 'Magnetism only', 'Sound', 'Light'], fact: 'Gravity pulls objects toward each other, and Earth pulls you down.' },
  { topic: 'physics', prompt: 'What happens to a rolling ball when friction acts on it?', answer: 'It slows down', choices: ['It slows down', 'It turns into ice', 'It gets heavier', 'It glows'], fact: 'Friction is a force that resists motion between surfaces.' },
  { topic: 'physics', prompt: 'Which object is attracted to a magnet?', answer: 'Iron nail', choices: ['Iron nail', 'Wooden stick', 'Plastic cup', 'Paper towel'], fact: 'Magnets attract some metals, especially iron and steel.' },
  { topic: 'physics', prompt: 'Light travels in what kind of path?', answer: 'Straight lines', choices: ['Straight lines', 'Circles only', 'Zigzags forever', 'Squares'], fact: 'Light rays travel in straight lines until they bounce or bend.' },
  { topic: 'physics', prompt: 'What do we call a push or a pull?', answer: 'Force', choices: ['Force', 'Color', 'Taste', 'Shadow'], fact: 'Forces can start, stop, speed up, or change the direction of motion.' },
  { topic: 'physics', prompt: 'Which energy comes from motion?', answer: 'Kinetic energy', choices: ['Kinetic energy', 'Silent energy', 'Frozen energy', 'Shadow energy'], fact: 'Anything that is moving has kinetic energy.' },
  { topic: 'physics', prompt: 'A ramp is an example of which simple machine?', answer: 'Inclined plane', choices: ['Inclined plane', 'Battery', 'Magnet', 'Thermometer'], fact: 'An inclined plane makes it easier to move things up or down.' },
  { topic: 'physics', prompt: 'What bounces light so you can see yourself?', answer: 'Mirror', choices: ['Mirror', 'Sponge', 'Pillow', 'Soil'], fact: 'Smooth shiny surfaces reflect light in a clear way.' },
  { topic: 'physics', prompt: 'Sound is made by what?', answer: 'Vibrations', choices: ['Vibrations', 'Melting ice', 'Plant roots', 'Clouds'], fact: 'Vibrating objects make sound waves that travel through air.' },
  { topic: 'physics', prompt: 'Which planet has stronger gravity, Earth or the Moon?', answer: 'Earth', choices: ['Earth', 'The Moon', 'They are equal', 'Neither'], fact: 'Earth has more mass, so its gravity is stronger than the Moon’s.' },
  { topic: 'physics', prompt: 'What tool measures temperature?', answer: 'Thermometer', choices: ['Thermometer', 'Ruler', 'Magnet', 'Compass only'], fact: 'Thermometers show how hot or cold something is.' },
  { topic: 'physics', prompt: 'Stored energy in a stretched rubber band is called?', answer: 'Potential energy', choices: ['Potential energy', 'Sound energy only', 'Taste energy', 'Color energy'], fact: 'Potential energy is stored energy waiting to be used.' },
  { topic: 'chemistry', prompt: 'Ice melting into water is a change of what?', answer: 'State of matter', choices: ['State of matter', 'Planet', 'Magnet', 'Shadow'], fact: 'Melting changes a solid into a liquid.' },
  { topic: 'chemistry', prompt: 'What are the three common states of matter?', answer: 'Solid, liquid, gas', choices: ['Solid, liquid, gas', 'Hot, cold, warm', 'Big, small, tiny', 'Hard, soft, loud'], fact: 'Matter can be solid, liquid, or gas depending on how particles move.' },
  { topic: 'chemistry', prompt: 'Boiling water turns liquid into what?', answer: 'Gas', choices: ['Gas', 'Rock', 'Metal', 'Wood'], fact: 'Boiling is a fast way liquid becomes gas.' },
  { topic: 'chemistry', prompt: 'Salt stirred into water makes a?', answer: 'Mixture', choices: ['Mixture', 'Planet', 'Magnet', 'Fossil'], fact: 'A mixture combines substances that can often be separated again.' },
  { topic: 'chemistry', prompt: 'What gas do plants take in for photosynthesis?', answer: 'Carbon dioxide', choices: ['Carbon dioxide', 'Helium', 'Neon', 'Smoke'], fact: 'Plants use carbon dioxide, water, and light to make food.' },
  { topic: 'chemistry', prompt: 'A fizzing baking-soda and vinegar mix is a?', answer: 'Chemical reaction', choices: ['Chemical reaction', 'Shadow trick', 'Magnet pull', 'Echo'], fact: 'A chemical reaction makes new substances, like carbon dioxide gas.' },
  { topic: 'chemistry', prompt: 'What property tells how much matter is in an object?', answer: 'Mass', choices: ['Mass', 'Color', 'Song', 'Smell only'], fact: 'Mass is the amount of matter in an object.' },
  { topic: 'chemistry', prompt: 'Freezing turns a liquid into a?', answer: 'Solid', choices: ['Solid', 'Light beam', 'Magnet', 'Cloud animal'], fact: 'When water freezes, it becomes ice, a solid.' },
  { topic: 'chemistry', prompt: 'Which material is a good insulator?', answer: 'Rubber', choices: ['Rubber', 'Copper wire', 'Iron nail', 'Aluminum foil'], fact: 'Insulators slow the flow of heat or electricity.' },
  { topic: 'chemistry', prompt: 'Evaporation turns liquid water into?', answer: 'Water vapor', choices: ['Water vapor', 'Sand', 'Metal', 'Wood'], fact: 'The sun’s heat can evaporate puddles into water vapor.' },
  { topic: 'chemistry', prompt: 'What do we call two or more elements chemically joined?', answer: 'Compound', choices: ['Compound', 'Shadow', 'Echo', 'Orbit'], fact: 'Water is a compound of hydrogen and oxygen.' },
  { topic: 'chemistry', prompt: 'Which sense can detect a chemical change like burning toast?', answer: 'Smell', choices: ['Smell', 'Only hearing', 'Only balance', 'Only magnets'], fact: 'New smells can be a clue that a chemical change happened.' },
  { topic: 'biology', prompt: 'What do plants need to make food?', answer: 'Sunlight', choices: ['Sunlight', 'Plastic', 'Magnets', 'Rocks only'], fact: 'Photosynthesis uses sunlight, water, and carbon dioxide.' },
  { topic: 'biology', prompt: 'Which body system pumps blood?', answer: 'Circulatory system', choices: ['Circulatory system', 'Only the hair', 'Only the nails', 'The shadow'], fact: 'The heart pumps blood through the circulatory system.' },
  { topic: 'biology', prompt: 'What gas do humans breathe in?', answer: 'Oxygen', choices: ['Oxygen', 'Helium', 'Neon', 'Smoke'], fact: 'Lungs take in oxygen and release carbon dioxide.' },
  { topic: 'biology', prompt: 'A habitat is a place where an animal?', answer: 'Lives and finds what it needs', choices: ['Lives and finds what it needs', 'Turns into a planet', 'Becomes a magnet', 'Stops growing forever'], fact: 'Habitats provide food, water, shelter, and space.' },
  { topic: 'biology', prompt: 'What part of a plant takes in water from soil?', answer: 'Roots', choices: ['Roots', 'Flowers only', 'Fruit only', 'Pollen only'], fact: 'Roots anchor the plant and absorb water and minerals.' },
  { topic: 'biology', prompt: 'Which animal is a mammal?', answer: 'Dolphin', choices: ['Dolphin', 'Goldfish', 'Frog', 'Eagle'], fact: 'Mammals have hair or fur and feed milk to their young.' },
  { topic: 'biology', prompt: 'What is a producer in a food chain?', answer: 'A plant', choices: ['A plant', 'A lion', 'A hawk', 'A shark'], fact: 'Producers make their own food, usually using sunlight.' },
  { topic: 'biology', prompt: 'Bones and muscles work together to help you?', answer: 'Move', choices: ['Move', 'Photoshesize', 'Rust', 'Orbit'], fact: 'Muscles pull on bones so your body can move.' },
  { topic: 'biology', prompt: 'What organ helps you think and remember?', answer: 'Brain', choices: ['Brain', 'Elbow', 'Toenail', 'Hair'], fact: 'The brain controls the body and helps you learn.' },
  { topic: 'biology', prompt: 'A caterpillar changing into a butterfly is called?', answer: 'Metamorphosis', choices: ['Metamorphosis', 'Evaporation', 'Magnetism', 'Erosion'], fact: 'Metamorphosis is a big change in body form as an animal grows.' },
  { topic: 'biology', prompt: 'Which living thing makes seeds?', answer: 'Flowering plant', choices: ['Flowering plant', 'Rock', 'Cloud', 'Puddle'], fact: 'Many plants make seeds that can grow into new plants.' },
  { topic: 'biology', prompt: 'What do decomposers like mushrooms help do?', answer: 'Break down dead matter', choices: ['Break down dead matter', 'Make moonlight', 'Stop gravity', 'Freeze oceans'], fact: 'Decomposers recycle nutrients back into the soil.' },
]

export function questionsFor(topic: ScienceTopic | 'all') {
  return topic === 'all' ? SCIENCE_QUESTIONS : SCIENCE_QUESTIONS.filter((item) => item.topic === topic)
}
