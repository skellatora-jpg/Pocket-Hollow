// Lists names that resolve to an emoji card or a weak stand-in shape. `node scripts/audit-items.mjs`
globalThis.localStorage = { _: {}, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = String(v); }, removeItem(k) { delete this._[k]; } };
const { resolveItem } = await import('../public/js/catalogue.js');
const NAMES = `carrot strawberry sunflower pumpkin tulip tomato lettuce blueberry
glowcap mushroom|moon moss|dewdrop berry|starlight fern|twilight truffle|fairy puffball|nightbloom petal|silver acorn|mint leaf|honey|acorn
berry tart|cinnamon bun|moon cake|honey cookies|star bread|lemon drizzle cake|apple turnover|mushroom pasty|strawberry shortcake|ginger biscuits|blueberry muffins|apple pie|cherry pie|pumpkin pie|blueberry muffin|cinnamon roll
cabbage onion garlic cucumber pepper chilli eggplant aubergine radish beetroot peas beans spinach celery leek parsnip turnip zucchini courgette kale herbs basil rosemary lavender
milk butter egg eggs bread toast croissant pancake pancakes waffle jam honeypot cereal porridge muesli yogurt cheese sausage bacon steak chicken nuggets pasta spaghetti ramen dumplings soup stew curry pizza sandwich burger fries popcorn pretzel crackers chips nachos salad sushi
cake cupcake muffin donut cookie brownie pudding jelly icecream lollipop candy chocolate marshmallow gum toffee fudge pie tart scone biscuit macaron
tea coffee juice lemonade milkshake water soda cocoa potion
sock shoe boot hat scarf mitten glove dress shirt jumper sweater coat cape cloak apron necklace bracelet earring ring crown tiara bow ribbon glasses sunglasses backpack bag purse umbrella
pillow cushion blanket quilt rug lamp candle lantern chair table stool bench sofa bed desk shelf bookshelf wardrobe mirror clock vase plant pot flowerpot bucket watering can broom mop shovel spade rake hammer saw scissors needle thread yarn
ball balloon kite yoyo teddy doll puppet robot rocket car train boat plane bicycle skateboard scooter frisbee dice cards puzzle blocks crayons paint paintbrush easel camera phone laptop computer tv radio headphones
cat dog kitten puppy bunny rabbit hamster mouse bird owl duck chick fox bear frog turtle snail fish goldfish hedgehog squirrel deer pony unicorn dragon butterfly bee ladybug caterpillar worm
rock pebble stone crystal gem shell seashell feather leaf stick twig pinecone acorn flower rose daisy tree bush cactus mushroom moss fern seed
star moon sun cloud rainbow snowflake snowman raindrop lightning
book scroll letter envelope map compass key lock chest treasure coin wand broom cauldron spellbook crystal ball hourglass telescope magnifying glass
trumpet violin guitar drum flute piano harp ukulele cello tambourine maracas xylophone triangle accordion banjo saxophone bell microphone
pinwheel bubble wand|music box|jack in the box|snow globe|lava lamp|fairy lights|paper boat|watering can|tea set|picnic basket|bird feeder|teapot|cup|mug|bowl|plate|spoon|fork|knife|pan|kettle`;
const list = [...new Set(NAMES.split(/\n|\|/).flatMap((l) => l.includes(' ') && !/\|/.test(l) && l.split(' ').length > 3 ? l.split(' ') : [l]).map((s) => s.trim()).filter(Boolean))];
const WEAK = new Set(['emoji', 'blob', 'present', 'box', 'cube', 'ball', 'rock', 'disc', 'stick', 'plant']);
const bad = [];
for (const n of list) { const r = await resolveItem(n); if (r.status !== 'ok') { bad.push(`${n}: ${r.status}`); continue; } const s = r.spec; if (WEAK.has(s.shape)) bad.push(`${n} → ${s.shape} ${s.emoji} (${s.source})`); }
console.log(bad.join('\n')); console.log(`\n${bad.length} weak of ${list.length}`);
