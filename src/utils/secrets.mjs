export const words = `
apple apricot avocado banana berry cherry coconut date fig grape kiwi lemon
lime mango melon orange peach pear plum raisin olive tomato carrot bean
potato pumpkin pepper onion garlic corn pea rice wheat bread cake soup
toast cheese milk egg butter cream yogurt jam honey tea coffee water
juice sugar salt spice mint basil ginger maple syrup walnut almond peanut
oat cookie pie pasta pizza salad sandwich waffle muffin pancake jelly pudding
candy chocolate dog cat mouse rat horse cow pig sheep goat chicken
hen duck goose swan bird dove crow robin eagle hawk owl parrot
crane finch sparrow pigeon turkey rabbit hare fox wolf bear lion tiger
zebra panda deer moose elk camel llama monkey ape seal whale shark
fish trout salmon crab shell turtle frog snake lizard bee ant fly
moth bat snail worm beetle spider butterfly dolphin otter donkey puppy kitten
lamb calf cub yak buffalo sun moon star sky cloud rain snow
wind storm thunder lightning ice frost fog rainbow fire flame smoke dust
sand stone rock hill mountain cliff cave beach river lake ocean sea
island valley forest tree leaf grass flower rose lily daisy orchid pine
palm oak birch cedar bush seed root stem bark branch moss garden
meadow field farm pond creek stream waterfall wave tide spring summer fall
winter morning noon night day evening dawn sunset daylight shade shadow light
earth world planet space comet north east south west house home door
window wall roof floor stairs room hall kitchen bath bed chair desk
table lamp clock phone book paper pen pencil letter card note box
bag cup plate spoon fork knife bowl pan pot stove oven sink
towel soap brush comb mirror shelf drawer carpet pillow sheet blanket key
lock bell gate fence yard road street path bridge park school shop
city town village market church bank office hotel library station airport train
bus car truck van bike boat ship plane wheel tire engine seat
motor map tower castle tent cabin barn garage flag sign post mail
stamp coin cash bill gift ticket music song dance game ball toy
drum guitar piano camera picture photo movie story page line word name
number list color paint art tape string wire cable plug screen radio
watch ring hat coat shirt dress shoe sock belt jacket pocket button
boot glove scarf red blue green yellow black white brown pink purple
gold silver gray bright dark warm cool hot cold soft hard smooth
rough dry wet clean fresh sweet sour loud quiet big small tall
short long wide thin thick deep flat round square sharp quick slow
fast happy calm kind brave safe strong heavy clear new old young
early late high low open free full empty rich poor fair true
good fine nice easy simple ready lucky wild wise busy neat gentle
clever funny proud shy sunny windy rainy snowy tiny giant large little
pretty bold smart dear close far near right left top bottom first
last middle walk run jump swim sing read write draw build make
cook bake eat drink sleep rest play learn teach help share give
take send bring carry lift move turn stop start finish reach climb
ride drive sail drop catch throw hold keep find look see hear
listen talk speak tell ask answer smile laugh wish hope dream think
know grow plant wash fix cut tie fold pack pick pull push
sit stand wait work change count add save choose show shine travel
visit meet join win try enjoy love like need want plan check
call stay live breathe touch feel taste smell cross lead follow wear
spend buy sell pay use search head face eye ear nose mouth
hair hand arm leg foot back heart finger neck knee bone skin
body mind voice friend family child baby sister brother mother father parent
cousin uncle aunt team group class teacher doctor nurse artist singer writer
player baker farmer driver one two three four five six seven eight
nine ten dozen hundred minute hour week month year time moment today
tomorrow monday friday april june august march may shape circle point spot
strip dot row pair part side corner end center piece step mile
inch pound half whole other every each some many more less much
often always never again here there above below inside outside across around
under over between beside after before behind front up down out away
together
`.trim().split(/\s+/);

const alphabets = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{}:,.?/'
};

export function randomIndex(size, fill = array => crypto.getRandomValues(array)) {
  const ceiling = 65536 - (65536 % size);
  const sample = new Uint16Array(1);
  do { fill(sample); } while (sample[0] >= ceiling);
  return sample[0] % size;
}

function range(n, min, max) {
  if (!Number.isInteger(n) || n < min || n > max) throw Error('Choose a whole number from '+min+' to '+max+'.');
  return n;
}

export function settings(options) {
  if (options.mode === 'token') {
    if (![16,32,64].includes(options.bytes)) throw Error('Choose 16, 32 or 64 bytes.');
    return { bits: options.bytes * 8 };
  }
  if (options.mode === 'phrase') {
    const count = range(options.count,3,10);
    return { bits: count*Math.log2(words.length) + (options.number ? Math.log2(10) : 0) };
  }
  const length = range(options.length,8,128);
  const sets = Object.entries(alphabets).filter(([key]) => options[key])
    .map(([,chars]) => options.exclude ? chars.replace(/[0O1lI]/g,'') : chars);
  if (!sets.length) throw Error('Select at least one character set.');
  const pool = sets.join('');
  // Inclusion-exclusion counts strings that contain every selected set.
  let valid = 0;
  for (let mask = 0; mask < 2 ** sets.length; mask++) {
    const missing = sets.filter((_,i) => mask & (1 << i));
    valid += (-1) ** missing.length * (pool.length - missing.join('').length) ** length;
  }
  return { sets, pool, bits: Math.log2(valid) };
}

export function generate(options, amount = 1) {
  const { pool, sets } = settings(options);
  return Array.from({length: range(amount,1,50)}, () => {
    if (options.mode === 'token') {
      const bytes = crypto.getRandomValues(new Uint8Array(options.bytes));
      if (options.format === 'hex') return Array.from(bytes,b => b.toString(16).padStart(2,'0')).join('');
      return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
    }
    if (options.mode === 'phrase') {
      const parts = Array.from({length:options.count}, () => {
        const word = words[randomIndex(words.length)];
        return options.capitalise ? word[0].toUpperCase()+word.slice(1) : word;
      });
      return parts.join(options.separator)+(options.number ? randomIndex(10) : '');
    }
    // Reject the whole candidate to keep all qualifying passwords equally likely.
    let value;
    do {
      value = Array.from({length:options.length}, () => pool[randomIndex(pool.length)]).join('');
    } while (!sets.every(set => [...value].some(c => set.includes(c))));
    return value;
  });
}
