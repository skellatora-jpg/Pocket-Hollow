// The built-in catalogue: one item per line.
//   name | emoji | shape | hex colour | size (T S M L) | flags | category | aliases (comma separated)
// flags: e edible, t toy, s scary (only a little spooky!), f soft, n noisy, h shiny, b bouncy, c cold, w warm
// shapes are the procedural 3D base shapes in spawn-art.js.
export const CATALOGUE_TEXT = `
apple|🍎|fruit|#ff6b6b|S|e|food|red apple
green apple|🍏|fruit|#9ad66b|S|e|food
banana|🍌|banana|#ffe066|S|e|food|bananas
orange|🍊|fruit|#ffa53d|S|e|food|tangerine,clementine,satsuma
lemon|🍋|fruit|#fff176|S|e|food
lime|🍋|fruit|#a5d66b|S|e|food
pear|🍐|pear|#c5e17a|S|e|food
peach|🍑|fruit|#ffb38a|S|e|food|nectarine
cherry|🍒|cherry|#e0394f|T|e|food|cherries
strawberry|🍓|berry|#ff4f6b|T|e|food|strawberries
blueberry|🫐|fruit|#5b6fd6|T|e|food|blueberries
grapes|🍇|grapes|#9b6bd6|S|e|food|grape,bunch of grapes
watermelon|🍉|melon|#6fbf73|M|e|food|melon
pineapple|🍍|pineapple|#ffd54f|M|e|food
mango|🥭|fruit|#ffb347|S|e|food
kiwi|🥝|fruit|#8bc34a|T|e|food
coconut|🥥|fruit|#8d6e63|S|e|food
avocado|🥑|pear|#7cb342|S|e|food
carrot|🥕|carrot|#ff8f3d|S|e|food|carrots
tomato|🍅|fruit|#ef5350|S|e|food
corn|🌽|corn|#ffd54f|S|e|food|corn on the cob,sweetcorn
pumpkin|🎃|pumpkin|#ff9a3d|M|e|food|jack o lantern,squash
potato|🥔|rock|#c9a46b|S|e|food|potatoes
broccoli|🥦|tree|#6fbf73|S|e|food
mushroom|🍄|mushroom|#ff7a85|S|e|nature|toadstool,shroom
bread|🍞|loaf|#e0b27a|S|ew|food|loaf,toast
croissant|🥐|banana|#f2b45e|S|ew|food
baguette|🥖|stick|#e0b27a|M|e|food
pretzel|🥨|ring|#c98d4e|S|e|food
cheese|🧀|wedge|#ffd54f|S|e|food|cheese wedge
egg|🥚|egg|#fff6e6|S|e|food|eggs
pancake|🥞|stack|#f2c27a|S|ew|food|pancakes,pancake stack
waffle|🧇|cube|#e8b45e|S|ew|food|waffles
cookie|🍪|disc|#d9a35e|T|e|food|cookies,biscuit,biscuits
cupcake|🧁|cupcake|#ffb3c7|S|e|food|cupcakes,muffin,fairy cake
cake|🍰|cake|#ffd1dc|M|e|food|birthday cake,cakes,gateau
donut|🍩|ring|#ff9ec7|S|e|food|doughnut,donuts
pie|🥧|pie|#e0a35e|M|ew|food|apple pie,tart
ice cream|🍦|icecream|#fff1dc|S|ec|food|icecream,gelato,ice cream cone
ice lolly|🍡|stick|#ff9ec7|S|ec|food|popsicle,lolly
lollipop|🍭|lollipop|#ff6fb0|S|e|food|lolly pop,sucker
candy|🍬|candy|#ff8fae|T|e|food|sweet,sweets,bonbon
chocolate|🍫|cube|#7a4a3a|S|e|food|chocolate bar
marshmallow|🍡|cylinder|#fff6f0|T|ef|food|marshmallows
honey|🍯|jar|#ffb72b|S|e|food|honey pot,honeypot
jam|🫙|jar|#e0394f|S|e|food|jelly,jam jar
pudding|🍮|jelly|#f2c27a|S|e|food|flan,custard
jelly|🟩|jelly|#9fe3c8|S|eb|food|jello,wobbly jelly
macaron|🍬|macaron|#c9b0f0|T|e|food|macarons,macaroon
mochi|🍡|blob|#ffd1dc|T|ef|food|daifuku
dumpling|🥟|blob|#fff1dc|T|ew|food|dumplings,gyoza
sushi|🍣|sushi|#ff8a65|T|e|food
onigiri|🍙|onigiri|#ffffff|S|e|food|rice ball
noodles|🍜|noodles|#ffe0a0|S|ew|food|ramen,noodle soup,udon
soup|🥣|noodles|#ffb26b|S|ew|food|stew,broth
salad|🥗|bowl|#8bc34a|S|e|food
pizza|🍕|wedge|#ffc04d|S|ew|food|pizza slice
burger|🍔|burger|#d9984e|S|ew|food|hamburger,cheeseburger
sandwich|🥪|wedge|#f2d49b|S|e|food|sarnie,toastie
hot dog|🌭|hotdog|#e08b5e|S|ew|food|hotdog
taco|🌮|taco|#ffcf66|S|e|food
fries|🍟|fries|#ffd54f|S|ew|food|chips,french fries
popcorn|🍿|bucket|#fff6dc|S|en|food
milk|🥛|bottle|#ffffff|S|ec|food|glass of milk
tea|🍵|cup|#9fe3c8|S|ew|food|cup of tea,green tea,matcha
coffee|☕|cup|#8d6e63|S|ew|food|latte,cappuccino,espresso
hot chocolate|☕|cup|#a0705a|S|ew|food|cocoa,hot cocoa
juice|🧃|box|#ffa53d|S|e|food|juice box
lemonade|🍋|bottle|#fff176|S|ec|food
smoothie|🥤|cup|#ff9ec7|S|ec|food|milkshake,shake
bubble tea|🧋|cup|#d9b38c|S|e|food|boba,boba tea
carrot cake|🍰|cake|#f2a65e|M|e|food
gingerbread man|🍪|gingerbread|#c98d4e|S|e|food|gingerbread
candy cane|🍬|candycane|#ff5b6b|S|e|food
cotton candy|🍭|cloud|#ffb3d9|S|ef|food|candy floss,candyfloss,fairy floss
cherry pie|🥧|pie|#e0394f|M|ew|food
berry tart|🥧|pie|#c2185b|S|e|food
rice|🍚|noodles|#ffffff|S|ew|food|bowl of rice
cinnamon roll|🍥|spiral|#e0a35e|S|ew|food|cinnamon bun
bagel|🥯|ring|#e0b27a|S|e|food
peanut|🥜|blob|#d9b38c|T|e|food|peanuts,nut,nuts
acorn|🌰|acorn|#a1673d|T|e|nature|acorns
leaf|🍃|leaf|#8bc34a|T|f|nature|leaves
maple leaf|🍁|leaf|#ff7043|T||nature|autumn leaf
flower|🌸|flower|#ffb3c7|S|f|plant|flowers,blossom
rose|🌹|flower|#e0394f|S||plant|roses
tulip|🌷|tulip|#ff6fb0|S||plant|tulips
sunflower|🌻|flower|#ffd54f|M||plant|sunflowers
daisy|🌼|flower|#fff6dc|S|f|plant|daisies
lily|🪷|flower|#fff1f5|S||plant|lotus,water lily
lavender|🪻|tulip|#b39ddb|S|f|plant
cactus|🌵|cactus|#66bb6a|S||plant|cacti,succulent
tree|🌳|tree|#6fbf73|L||plant|oak,trees
pine tree|🌲|pine|#4f8a72|L|c|plant|christmas tree,fir,evergreen
palm tree|🌴|palm|#8bc34a|L|w|plant|palm
bonsai|🪴|tree|#7cb342|S||plant|bonsai tree
potted plant|🪴|plant|#6fbf73|S||plant|houseplant,plant,pot plant
clover|🍀|leaf|#4caf50|T||plant|four leaf clover,shamrock
bamboo|🎋|stick|#8bc34a|M||plant
seed|🌱|plant|#8bc34a|T||plant|sprout,seedling
rock|🪨|rock|#9e9aa8|S||nature|stone,pebble,boulder
crystal|💎|crystal|#c9b0f0|S|h|magic|gem,gemstone,amethyst,quartz
diamond|💎|crystal|#b8e0f0|T|h|magic|diamonds
pearl|⚪|ball|#fff6f0|T|h|nature|pearls
shell|🐚|shell|#ffd1c4|T|h|nature|seashell,sea shell,conch
starfish|⭐|star|#ff8a65|S||animal|sea star
feather|🪶|leaf|#e6e8ff|T|f|nature|feathers
snowflake|❄️|snowflake|#e6f6ff|T|c|nature|snowflakes
snowman|⛄|snowman|#ffffff|M|c|nature|snow man
snowball|⚪|ball|#ffffff|S|cb|nature|snowballs
ice cube|🧊|cube|#d6f2ff|T|ch|nature|ice
icicle|🧊|cone|#d6f2ff|S|ch|nature
cloud|☁️|cloud|#ffffff|M|f|nature|clouds,fluffy cloud
rainbow|🌈|rainbow|#ff9ec7|L|h|nature|rainbows
sun|☀️|sun|#ffd54f|M|wh|nature|sunshine
moon|🌙|moon|#fff1b0|M|h|nature|crescent moon,the moon
star|⭐|star|#ffe39b|S|h|magic|stars,shooting star,little star
comet|☄️|comet|#ffe39b|S|hw|nature|shooting comet
planet|🪐|planet|#c9b0f0|M|h|nature|saturn,jupiter,mars
lightning|⚡|bolt|#fff176|S|nh|nature|lightning bolt,thunderbolt
raindrop|💧|drop|#9fd4f0|T|c|nature|water drop,droplet,water
puddle|💧|disc|#9fd4f0|M|c|nature
campfire|🔥|campfire|#ff8a3d|M|w|nature|bonfire,fire
candle|🕯️|candle|#fff6dc|S|w|decoration|candles
lantern|🏮|lantern|#ff7043|S|wh|decoration|paper lantern,lamp
fairy lights|✨|lights|#fff1b0|M|h|decoration|string lights,lights
lamp|💡|lamp|#ffe39b|M|w|furniture|lightbulb,light bulb,bulb
ball|⚽|ball|#ff8fae|S|tb|toy|balls,bouncy ball,beach ball
football|⚽|ball|#ffffff|S|tb|toy|soccer ball
basketball|🏀|ball|#ff8a3d|S|tbn|toy
tennis ball|🎾|ball|#d4e157|T|tb|toy
beach ball|🏐|ball|#ff6b6b|M|tbf|toy|beachball
yarn|🧶|yarn|#ff8fae|S|tf|toy|ball of yarn,wool,yarn ball
rubber duck|🦆|duck|#ffe066|S|tn|toy|duck,duckie,ducky,rubber ducky,bath duck
teddy bear|🧸|teddy|#c98d6b|M|tf|toy|teddy,plushie,plush,stuffed animal,stuffed toy,bear plush
doll|🪆|doll|#ffb3c7|S|tf|toy|dolly,rag doll
nesting doll|🪆|doll|#ff7043|S|t|toy|matryoshka,russian doll
spinning top|🪀|top|#9fe3c8|T|t|toy|top
yo-yo|🪀|yoyo|#ff6b6b|T|tb|toy|yoyo
kite|🪁|kite|#ffb3c7|M|t|toy|kites
balloon|🎈|balloon|#ff6b6b|S|tbf|toy|balloons,red balloon
bubble|🫧|bubble|#d6f2ff|S|tbh|toy|bubbles,soap bubble
paper plane|✈️|plane|#ffffff|S|t|toy|paper airplane,paper aeroplane
toy car|🚗|car|#ff6b6b|S|tn|toy|car,race car,little car
toy train|🚂|train|#5b6fd6|M|tn|toy|train,choo choo
toy boat|⛵|boat|#ffffff|S|t|toy|boat,sailboat,ship
toy rocket|🚀|rocket|#e6e8ff|M|tn|toy|rocket,spaceship,rocketship
robot|🤖|robot|#b8c4d6|M|tnh|toy|toy robot,robo
blocks|🧱|cube|#ff8fae|S|t|toy|building blocks,toy blocks,block,lego,bricks
puzzle|🧩|cube|#9fe3c8|S|t|toy|jigsaw,puzzle piece
dice|🎲|dice|#ffffff|T|t|toy|die
marbles|🔮|ball|#9fd4f0|T|th|toy|marble
jump rope|🪢|ring|#ff8fae|S|t|toy|skipping rope
frisbee|🥏|disc|#ffb347|S|t|toy|flying disc
skateboard|🛹|board|#9b6bd6|M|tn|toy
pinwheel|🎡|pinwheel|#ff9ec7|S|t|toy|windmill toy
music box|🎶|box|#c9b0f0|S|tnh|toy|musicbox
jack in the box|🎁|box|#ff6b6b|S|tns|toy|jack-in-the-box
slinky|🌀|spiral|#c9b0f0|S|tbh|toy
bouncy castle|🏰|castle|#ff9ec7|L|tbf|toy|bouncy house
sandcastle|🏰|castle|#f2d49b|M||toy|sand castle
trampoline|🛝|disc|#5b6fd6|L|tb|toy
swing|🛝|swing|#c98d6b|L|t|toy|tire swing
slide|🛝|slide|#ff8fae|L|t|toy|playground slide
pillow|🛏️|cushion|#fff1dc|M|f|furniture|cushion,pillows
blanket|🛏️|blanket|#c9b0f0|M|fw|furniture|quilt,blankie,throw
bed|🛏️|bed|#c9b0f0|L|f|furniture|little bed
chair|🪑|chair|#c98d6b|M||furniture|seat,stool
armchair|🛋️|sofa|#9fe3c8|L|f|furniture|comfy chair
sofa|🛋️|sofa|#ff9ec7|L|f|furniture|couch
table|🪑|table|#c98d6b|M||furniture|desk
bookshelf|📚|shelf|#a1673d|L||furniture|bookcase
rug|🟪|disc|#c9b0f0|L|f|furniture|carpet,mat
beanbag|🛋️|blob|#ffb347|M|f|furniture|bean bag
hammock|🪢|hammock|#fff1dc|L|f|furniture
tent|⛺|tent|#ffb347|L||furniture|fort,blanket fort
house|🏠|house|#ffd1c4|L||furniture|cottage,little house,home
door|🚪|door|#a1673d|L||furniture
window|🪟|frame|#b8e0f0|M||furniture
mirror|🪞|frame|#e6e8ff|M|h|furniture|looking glass
clock|🕰️|clock|#ffe39b|S|n|furniture|alarm clock,watch
bell|🔔|bell|#ffd54f|S|nh|instrument|bells,jingle bell
teacup|🍵|cup|#ffb3c7|T||furniture|tea cup,cup,mug
teapot|🫖|teapot|#9fe3c8|S|w|furniture|kettle,tea pot
bowl|🥣|bowl|#fff1dc|S||furniture
plate|🍽️|disc|#ffffff|S||furniture|dish
spoon|🥄|spoon|#e6e8ff|T|h|tool
fork|🍴|stick|#e6e8ff|T|h|tool
basket|🧺|basket|#d9a35e|M||furniture|picnic basket,wicker basket
bucket|🪣|bucket|#9fd4f0|S||tool|pail
watering can|🚿|teapot|#9fe3c8|S||tool
umbrella|☂️|umbrella|#ff8fae|M||clothing|brolly,parasol
hat|👒|hat|#ffd54f|S|f|clothing|sun hat,straw hat
witch hat|🧙|witchhat|#5b3a7a|S||clothing|wizard hat,pointy hat
crown|👑|crown|#ffd54f|S|h|clothing|tiara
scarf|🧣|scarf|#ff6b6b|S|fw|clothing|scarves
mittens|🧤|blob|#ff8fae|T|fw|clothing|gloves,mitten
sock|🧦|sock|#9fe3c8|T|f|clothing|socks,stocking
boots|👢|boot|#a1673d|S||clothing|boot,wellies,rain boots
ribbon|🎀|bow|#ff8fae|T|f|clothing|bow,hair bow
necklace|📿|ring|#fff1b0|T|h|clothing|pendant,locket
glasses|👓|glasses|#5b3a7a|T|h|clothing|spectacles,sunglasses
backpack|🎒|bag|#ff8fae|S||clothing|bag,rucksack,satchel
book|📖|book|#5b6fd6|S||tool|books,storybook,story book,novel
spellbook|📕|book|#9b6bd6|S|h|magic|spell book,grimoire,magic book
notebook|📓|book|#9fe3c8|S||tool|diary,journal
letter|💌|envelope|#fff1dc|T||tool|love letter,envelope,mail,postcard
map|🗺️|scroll|#f2d49b|S||tool|treasure map
scroll|📜|scroll|#f2d49b|S||magic
pencil|✏️|stick|#ffd54f|T||tool|crayon,pen,colouring pencil
paintbrush|🖌️|stick|#c98d6b|T||tool|brush,paint brush
paint|🎨|palette|#ff8fae|S||tool|paints,palette
present|🎁|present|#ff6b6b|S||decoration|gift,box,parcel,package
treasure chest|🧰|chest|#c98d4e|M|h|decoration|chest,treasure
coin|🪙|disc|#ffd54f|T|h|decoration|coins,gold coin,money,gold
key|🗝️|key|#ffd54f|T|h|tool|old key,golden key
lock|🔒|lock|#ffd54f|T|h|tool|padlock
magnifying glass|🔍|magnifier|#b8e0f0|S|h|tool|magnifier
telescope|🔭|telescope|#c9b0f0|M|h|tool
compass|🧭|clock|#ffd54f|T|h|tool
hourglass|⌛|hourglass|#f2d49b|S||magic|sand timer,egg timer
wand|🪄|wand|#5b3a7a|T|h|magic|magic wand
broom|🧹|broom|#c98d6b|M||magic|broomstick
cauldron|⚗️|cauldron|#4a3a5e|M|w|magic|pot,witch pot,witches cauldron
potion|🧪|potion|#9fe3c8|S|h|magic|potion bottle,elixir,brew
crystal ball|🔮|crystalball|#c9b0f0|S|h|magic|orb,magic orb,scrying ball
magic mirror|🪞|frame|#c9b0f0|M|h|magic
fairy|🧚|fairy|#ffd1dc|T|h|magic|pixie,sprite
unicorn|🦄|unicorn|#fff1f5|M|f|animal|unicorns
dragon|🐉|dragon|#9fe3c8|M|w|animal|baby dragon,little dragon,dragons
ghost|👻|ghost|#f6f2ff|S|s|magic|ghosts,spirit,boo
skeleton|💀|skull|#fff6e6|S|s|magic|skull,skeletons,bones
pumpkin lantern|🎃|pumpkin|#ff8a3d|M|sw|decoration|carved pumpkin
spider|🕷️|spider|#4a3a5e|T|s|animal|spiders,tarantula
spiderweb|🕸️|web|#e6e8ff|M|s|nature|cobweb,spider web
bat|🦇|bat|#4a3a5e|S|s|animal|bats
snake|🐍|snake|#7cb342|S|s|animal|snakes,serpent
monster|👾|monster|#9b6bd6|M|s|magic|monsters,beastie,little monster
shark|🦈|fish|#90a4ae|M|s|animal|sharks
crocodile|🐊|lizard|#66bb6a|M|s|animal|alligator,croc
storm cloud|⛈️|cloud|#7a7f96|M|sn|nature|thundercloud,thunder,storm
volcano|🌋|cone|#8d6e63|L|sw|nature
tornado|🌪️|cone|#b0b4c0|M|sn|nature|twister,whirlwind
alarm|🚨|bell|#ff5252|S|ns|tool|siren
drum|🥁|drum|#ff6b6b|S|tn|instrument|drums,bongo,bongos
guitar|🎸|guitar|#c98d4e|M|n|instrument|lute
piano|🎹|piano|#ffffff|L|n|instrument|keyboard,keys
trumpet|🎺|trumpet|#ffd54f|S|nh|instrument|horn,trombone,bugle
flute|🪈|stick|#e6e8ff|S|n|instrument|recorder,whistle,pipe
violin|🎻|guitar|#a1673d|M|n|instrument|fiddle
harp|🪕|harp|#ffd54f|M|nh|instrument
microphone|🎤|mic|#9e9aa8|S|n|instrument|mic
headphones|🎧|ring|#ff8fae|S||tool|earphones
radio|📻|box|#ff8a65|S|n|tool|boombox,music player,speaker
camera|📷|camera|#5b3a7a|S||tool|photo camera
phone|📱|board|#5b3a7a|T|h|tool|smartphone,mobile,cellphone
computer|💻|laptop|#b8c4d6|M|h|tool|laptop
television|📺|tv|#5b3a7a|M|n|tool|tv,telly
game controller|🎮|controller|#b39ddb|S|t|toy|controller,gamepad,video game
cat|🐱|cat|#ffb347|S|f|animal|kitty,kitten,cats,kitties
dog|🐶|dog|#c98d6b|S|fn|animal|puppy,doggy,doggo,pup,dogs
bunny|🐰|bunny|#fff6f0|S|f|animal|rabbit,bunnies,rabbits
hamster|🐹|blob|#ffcf99|T|f|animal|gerbil,guinea pig
mouse|🐭|mouse|#c9c4d6|T|f|animal|mice
bird|🐦|bird|#9fd4f0|T|n|animal|birdie,robin,sparrow,birds
chick|🐤|bird|#ffe066|T|fn|animal|baby chick,chicken,chicks
duckling|🐥|duck|#ffe066|T|f|animal|baby duck
owl|🦉|owl|#a1673d|S|f|animal|owls
penguin|🐧|penguin|#4a3a5e|S|c|animal|penguins
frog|🐸|frog|#7cb342|S|n|animal|froggy,toad,frogs
turtle|🐢|turtle|#8bc34a|S||animal|tortoise
snail|🐌|snail|#c9a46b|T||animal|snails
hedgehog|🦔|hedgehog|#a1673d|S||animal|hedgehogs
fox|🦊|fox|#ff8a3d|S|f|animal|foxes
deer|🦌|deer|#c98d6b|M||animal|fawn,reindeer
panda|🐼|teddy|#ffffff|M|f|animal|panda bear
koala|🐨|teddy|#b0aab8|S|f|animal
bear|🐻|teddy|#a1673d|M|f|animal|grizzly
pig|🐷|pig|#ffb3c7|S|n|animal|piggy,piglet
cow|🐮|cow|#ffffff|M|n|animal|moo cow
sheep|🐑|sheep|#fff6f0|M|f|animal|lamb,lambs
horse|🐴|horse|#c98d6b|L||animal|pony
elephant|🐘|elephant|#b0b4c0|L|n|animal|elephants
giraffe|🦒|giraffe|#ffcf66|L||animal
whale|🐋|fish|#7ab3e0|L||animal|whales
dolphin|🐬|fish|#9fd4f0|M||animal|dolphins
fish|🐟|fish|#ffa53d|S||animal|goldfish,fishy,fishes
octopus|🐙|octopus|#ff8fae|S|f|animal|squid
crab|🦀|crab|#ff6b6b|S||animal|crabs
jellyfish|🪼|jellyfish|#d6c4ff|S|fh|animal|jellyfishes
butterfly|🦋|butterfly|#9fd4f0|T|h|animal|butterflies,moth
bee|🐝|bee|#ffd54f|T|n|animal|bumblebee,bees,honeybee
ladybug|🐞|ladybug|#ef5350|T||animal|ladybird
caterpillar|🐛|caterpillar|#8bc34a|T||animal|worm,grub
firefly|✨|firefly|#fff1b0|T|h|animal|fireflies,glow worm
slime|🟢|blob|#9fe3c8|S|bf|magic|slime ball,goo,blob
pet rock|🪨|rock|#b0aab8|T||toy|pet stone
mud|🟫|disc|#8d6e63|M||nature|mud puddle
sand|🏖️|disc|#f2d49b|M||nature|sandpile,sandbox
treasure|💰|chest|#ffd54f|S|h|decoration|loot,riches
trophy|🏆|trophy|#ffd54f|S|h|decoration|cup trophy,award
medal|🏅|disc|#ffd54f|T|h|decoration|gold medal
flag|🚩|flag|#ff6b6b|M||decoration|banner,pennant
bunting|🎏|lights|#ff8fae|M||decoration|garland
snow globe|🔮|crystalball|#e6f6ff|S|hc|decoration|snowglobe
vase|🏺|vase|#9fd4f0|S||decoration|pot,jug,urn
birdhouse|🏠|house|#ffb347|S||decoration|bird house,nest box
nest|🪺|nest|#a1673d|S|f|nature|bird nest,birds nest
egg nest|🪺|nest|#d9a35e|S|f|nature
fountain|⛲|fountain|#9fd4f0|L|n|decoration|water fountain
wishing well|⛲|well|#9e9aa8|L||decoration|well
bench|🪑|bench|#c98d6b|L||furniture|park bench
signpost|🪧|sign|#c98d6b|M||decoration|sign
mailbox|📮|mailbox|#ff6b6b|M||decoration|postbox,letterbox
windmill|🌬️|windmill|#fff1dc|L||decoration
lighthouse|🗼|lighthouse|#ff6b6b|L|h|decoration
castle|🏰|castle|#e6e8ff|L||decoration|palace,tower
igloo|🧊|dome|#e6f6ff|L|c|decoration
mushroom house|🍄|mushroom|#ff7a85|L||decoration|toadstool house
stepping stone|🪨|disc|#b0aab8|S||nature|stone path
log|🪵|log|#a1673d|M||nature|wood,firewood,tree stump,stump
stick|🪵|stick|#a1673d|S||nature|twig,branch,sticks
pinecone|🌲|acorn|#a1673d|T||nature|pine cone,pinecones
bubble wand|🫧|wand|#9fd4f0|T|t|toy|bubble blower
soap|🧼|cube|#ffd1dc|T|fh|tool|bar of soap
sponge|🧽|cube|#ffe066|T|fb|tool
toothbrush|🪥|stick|#9fe3c8|T||tool
towel|🧻|blanket|#9fd4f0|S|f|tool|bath towel
bathtub|🛁|tub|#ffffff|L||furniture|bath,tub
lettuce|🥬|lettuce|#9fdc7a|S|e|food|lettuces,salad leaves,lettuce head
cabbage|🥬|lettuce|#b5dc8a|S|e|food|cabbages,kale,bok choy,brussels sprout,brussels sprouts
spinach|🥬|lettuce|#4f9a4a|S|e|food|chard
onion|🧅|bulb|#e8b86b|S|e|food|onions,red onion,shallot
garlic|🧄|bulb|#f4ecd8|T|e|food|garlic bulb,clove of garlic
cucumber|🥒|cuke|#6fbf5a|S|e|food|cucumbers,gherkin,pickle
courgette|🥒|cuke|#4f9a3e|S|e|food|zucchini,marrow
aubergine|🍆|cuke|#7a4ab0|S|e|food|eggplant,aubergines
pepper|🫑|pepper|#ff5a4a|S|e|food|peppers,bell pepper,capsicum,chilli,chili,chilli pepper
radish|🌱|root|#ff6b8a|T|e|food|radishes
beetroot|🌱|root|#a8325a|S|e|food|beet,beets
turnip|🌱|root|#efe0f5|S|e|food|turnips,swede
parsnip|🥕|carrot|#f4e2b0|S|e|food|parsnips
leek|🌱|stalks|#7cc77f|S|e|food|leeks,spring onion,spring onions,scallion
celery|🌱|stalks|#a8dc7a|S|e|food|celery stick
herbs|🌿|herbs|#6fbf73|T|e|food|herb,basil,rosemary,thyme,parsley,mint,mint leaf,sage,bunch of herbs
peas|🫛|cuke|#8bd66b|T|e|food|pea pod,peapod,green beans,beans
butter|🧈|butter|#ffe58a|S|e|food|butter dish
sausage|🌭|sausage|#c9714a|S|ew|food|sausages,banger
bacon|🥓|bacon|#e07a6a|S|ew|food|rashers
pasta|🍝|noodles|#ffd87a|S|ew|food|spaghetti,macaroni,penne,mac and cheese
curry|🍛|noodles|#e8a23a|S|ew|food|chilli con carne,risotto
cereal|🥣|noodles|#ffe7b0|S|e|food|muesli,granola,cornflakes,bowl of cereal
porridge|🥣|noodles|#f4ead8|S|ew|food|oatmeal,oats,yogurt,yoghurt
brownie|🟫|bar|#7a4a2e|S|e|food|brownies,fudge,flapjack,traybake,blondie
crackers|🍘|bar|#e8c070|S|e|food|cracker,crispbread,rice cake,rice cakes
chewing gum|🍬|candy|#ff9ec7|T|e|food|gum,bubblegum,bubble gum
dress|👗|dress|#ff9ec7|M|f|clothing|dresses,gown,ballgown,party dress,skirt,tutu
shirt|👕|shirt|#9fd4f0|M|f|clothing|t-shirt,tshirt,blouse
jumper|🧶|shirt|#c9b0f0|M|fw|clothing|sweater,cardigan,pullover,knitted jumper,hoodie
coat|🧥|shirt|#c98d6b|M|fw|clothing|jacket,raincoat,anorak,overcoat
apron|🧑‍🍳|shirt|#ffb3c7|M|f|clothing|pinafore
pyjamas|🩳|shirt|#bfe3ff|M|fw|clothing|pajamas,onesie,nightie,nightgown
shoe|👟|shoe|#ff8a65|S||clothing|shoes,trainers,sneakers,slippers,slipper,sandals,ballet shoes
wardrobe|🚪|wardrobe|#c98d6b|L||furniture|closet,cupboard,armoire,dresser
spade|🪏|spade|#ff8a65|M||tool|shovel,garden spade
trowel|🪏|spade|#9fe3c8|S||tool|garden trowel
rake|🧹|spade|#ffb347|M||tool|garden rake,hoe,leaf rake
hammer|🔨|hammer|#ff6b6b|S||tool|mallet
saw|🪚|saw|#ff8a65|S||tool|handsaw,hand saw
wrench|🔧|wrench|#9e9aa8|S|h|tool|spanner,screwdriver,toolbox,tool box,pliers
scissors|✂️|scissors|#ff9ec7|T|h|tool|pair of scissors
thread|🧵|spool|#ff8fae|T|f|tool|spool,cotton reel,reel of thread,sewing kit
mop|🧽|mop|#9fd4f0|M||tool|mop and bucket,vacuum,hoover
feather duster|🪶|mop|#c98d6b|S|f|tool|duster
easel|🎨|easel|#ff9ec7|L||furniture|art easel,painting easel
scooter|🛴|scooter|#9fe3c8|M|t|toy|kick scooter
xylophone|🎼|xylophone|#c98d4e|M|tn|instrument|marimba,glockenspiel
maracas|🪇|maracas|#ffb347|S|tn|instrument|maraca,shaker,rattle
triangle|🔺|triangle|#c9ccd8|S|nh|instrument|
accordion|🪗|accordion|#ff6b6b|M|n|instrument|squeezebox,concertina
banjo|🪕|guitar|#e8c07a|M|n|instrument|
saxophone|🎷|bell|#ffd54f|S|nh|instrument|sax,clarinet,oboe
cello|🎻|guitar|#8a4f2e|L|n|instrument|double bass,viola
ukulele|🎸|guitar|#f0b070|S|n|instrument|uke
tambourine|🥁|drum|#ffe39b|S|tn|instrument|
bracelet|📿|ring|#ffd6e4|T|h|clothing|bangle,wristband,friendship bracelet,anklet
purse|👛|bag|#ff9ec7|S||clothing|handbag,tote bag,clutch
squirrel|🐿️|critter|#c98d4e|S|f|animal|squirrels,chipmunk
aeroplane|✈️|plane|#bfe3ff|S|t|toy|plane,airplane,toy plane,jet
bush|🌳|tree|#6fbf73|M||nature|shrub,hedge,bushes
twilight truffle|🍄|truffle|#5a3e6b|T|e|nature|truffle
nightbloom petal|🌸|petal|#c9b0f0|T|f|nature|petal,petals,rose petal
dewdrop berry|🫐|berry|#8fd0ff|T|e|food|
glowcap mushroom|🍄|mushroom|#9fe3c8|S|h|nature|glowcap
moon moss|🌿|plant|#b5e8c8|T|f|nature|
starlight fern|🌿|plant|#c9e8a8|S|h|nature|
fairy puffball|🍄|mushroom|#fff1dc|T|f|nature|puffball
silver acorn|🌰|acorn|#d8dde8|T|h|nature|
frying pan|🍳|pan|#4a4458|S||tool|pan,skillet,wok
flowerpot|🪴|vase|#d98a5a|S||furniture|plant pot,flower pot,pot plant
hand puppet|🧦|sock|#ff8fae|S|tf|toy|puppet,glove puppet
`;
