// World phase W1: the new islands. Arriving at each island, the mushroom grove (glowing caps, daytime naps,
// night foraging), the lily pond (fishing — always catch and release — paper boats, skipping stones, frog
// chorus, the pond rising in the rain), the starwatch tower (naming constellations, meteor nights), the
// drifting cloud island (bouncing, the rainbow slide, the weather machine, waving it goodbye), the tree door
// riddle and the secret glade, and the hidden cave behind the waterfall.
// {itemName} = the fish / constellation / ingredient, {otherCharacter} = another friend.
export default { groups: {
isle_arrive_grove: { min: 20, lines: `
|(curious)it's so quiet here. the mushrooms are listening.
|(happy)ooh, it smells like rain and toadstools.
|(calm)everything glows a little. even the moss.
|(playful)watch, if i walk past them they light up! hee.
|(sleepy)this is the coziest dim i've ever been in.
|(curious)i think the mushrooms are taller than last time.
|(happy)hello, little glowcaps. it's only me.
|(calm)shh. we have to use our grove voices.
|(curious)do you think the mushrooms dream? they look like they dream.
night|(happy)it's brightest at night. like a lantern party that nobody planned.
day|(sleepy)it's always a bit like twilight in here. perfect for napping.
|(playful)i'm going to count every glowing one. one. two. ...lots.
|(content)the moss is so soft my boots are sinking. in a nice way.
|(curious)something tiny just scurried under that cap.
shy|(shy)i like it here. nobody can see me blush in the dark.
bold|(excited)a whole island of mushrooms! i claim this one. and that one.
|(happy)every step goes *bloop* and a light comes on. best floor ever.
|(calm)it's like walking inside a sleepy song.
|(curious)why is that big old tree humming? trees don't hum.
rain|(happy)the rain makes the caps shine like sweets.
`},
grove_glow: { min: 20, lines: `
|(happy)it lit up for me!
|(playful)bloop! hello to you too.
|(curious)they glow brighter when i'm happy, i think.
|(excited)look look look, a whole row of them!
|(content)a little light, just for me.
|(playful)i'm a walking lamplighter.
|(happy)hee. it tickles when they wake up.
|(curious)this one's pink! the others were blue.
|(calm)soft little lights. like breathing.
|(proud)i made that one glow. me.
|(playful)hide and seek is impossible here. they light up wherever you go.
|(happy)mushroom says hi.
|(curious)do they glow for {otherCharacter} too?
|(content)i like how they fade back slowly. no hurry.
|(excited)ooh! that one went sparkly!
|(sleepy)mm. glowy. sleepy. glowy.
|(playful)boop. boop. boop. i'm playing them like a piano.
|(happy)the whole path lit up behind me!
|(curious)i wonder what makes them glow. happiness? moss juice?
|(calm)it's like the grove is saying "we see you".
`},
grove_nap: { min: 20, lines: `
|(sleepy)just a tiny nap in the moss. tiny.
|(sleepy)the mushrooms are so dim and nice. night night.
|(sleepy)*yawn* the grove is the best bed.
|(sleepy)wake me if anything exciting happens. or don't.
|(sleepy)mm. it's like being tucked in by the whole island.
|(sleepy)five minutes. maybe fifty.
|(content)this moss is a pillow, i've decided.
|(sleepy)shhh. the glowcaps are humming a lullaby.
|(sleepy)i'll just rest my eyes. and my ears. and my everything.
|(sleepy)daytime naps are the most delicious naps.
|(sleepy)the light is just right here. not too bright.
|(sleepy)goodnight, grove. it's daytime, but goodnight.
|(content)curling up under the big mushroom. it's my umbrella now.
|(sleepy)if i snore, the mushrooms will understand.
|(sleepy)i'm not sleeping, i'm listening to the moss.
|(sleepy)zz... five more mushrooms... zz.
|(sleepy)it's so soft... i'm sinking...
|(sleepy)wake me for snacks.
|(content)the grove is where naps go to be their best.
|(sleepy)somebody tuck my hat in, please.
`},
grove_forage: { min: 20, lines: `
|(excited)found one! {itemName}, still glowing.
|(happy)a {itemName} for the mixing bowl.
|(proud)look what i foraged. {itemName}!
|(curious)this {itemName} smells like moonlight. is that a smell?
|(content)night foraging is the best kind. everything shines.
|(playful)i picked the {itemName} very politely. i said please.
|(happy)the grove gave us a {itemName}. thank you, grove.
|(curious)ooh, a {itemName}. what would it mix with, do you think?
|(proud)my basket's getting heavy. a {itemName}!
|(excited)a glowing {itemName}! let's put it in something.
|(calm)only one, and only the ones that want to come. that's the rule.
|(happy)hee, the {itemName} wiggled when i picked it.
|(curious)a {itemName}. i've read about these. well, i've looked at the pictures.
|(content)a little {itemName} for later.
|(playful)foraging is just treasure hunting for snacks.
|(proud)the alchemist will be jealous of this {itemName}.
|(happy)found you, little {itemName}!
|(curious)this {itemName} has dew on it. the night kind of dew.
|(excited)look at it glow in my hands!
|(calm)the best ingredients are found slowly.
`},
isle_arrive_pond: { min: 20, lines: `
|(happy)the pond! i can hear the frogs gossiping.
|(calm)the water's so still it's like a second sky.
|(excited)lily pads! can i stand on one? probably not. maybe.
|(curious)something just went *plip* in the water.
|(content)i love the dock. it creaks like a grandma's rocking chair.
|(playful)last one to the end of the dock is a soggy biscuit!
|(happy)hello, fishies. we come in peace. and with snacks.
|(curious)is the pond deeper than yesterday? it looks deeper.
rain|(excited)the rain's making the pond grow! look at the dock!
night|(calm)the moon's sitting in the pond. don't splash it.
|(happy)it smells green and fresh here.
|(curious)i saw a ripple. a big one. a mysterious one.
|(playful)i'm going to make a paper boat and sail it to nowhere.
|(content)the waterfall sounds like someone whispering a long story.
|(curious)what's behind the waterfall, do you think?
shy|(shy)i like sitting by the edge. just my toes near the water.
bold|(excited)i bet i could skip a stone all the way across!
|(happy)a pond is just a bath for the whole island.
|(calm)dragonflies! two of them, holding hands. well. holding wings.
|(curious)the lily flowers close at night. like little sleepy hands.
`},
pond_fish_catch: { min: 20, lines: `
|(excited)a bite! a bite! oh — a {itemName}!
|(happy)look! a {itemName}! hello, gorgeous.
|(proud)i caught a {itemName}. i'm basically a fisher-witch now.
|(curious)a {itemName}... i've never seen one before!
|(excited)it's a {itemName}! it's so shiny!
|(playful)gotcha, {itemName}! now give me a wiggle and off you go.
|(happy)a {itemName} said hello to my line.
|(curious)ooh, a {itemName}. look at its little fins.
|(proud)another one for the pond journal: a {itemName}!
|(excited)it's heavy! it's — it's a {itemName}!
|(content)a {itemName}. we just wanted to say hi.
|(playful)you've been caught by the friendliest witch in the hollow, {itemName}.
|(happy)a {itemName}! it winked at me. fish can't wink. it winked.
|(curious)a {itemName} — they only come out sometimes, you know.
|(excited)oh my stars, a {itemName}!
|(happy)hi hi hi, {itemName}!
|(proud)i didn't even fall in this time. a {itemName}!
|(curious)this {itemName} has spots like freckles.
|(content)patience gets you a {itemName}.
|(playful)a {itemName}! quick, everybody admire it!
`},
pond_fish_release: { min: 20, lines: `
|(happy)off you go! say hi to your family.
|(content)back to the water. thank you for visiting.
|(happy)bye bye, little fish! swim fast!
|(calm)there. home again.
|(playful)go tell your friends i'm nice.
|(content)catch and release. that's the pond's rule.
|(happy)we just wanted a look. you're beautiful.
|(calm)splish. gone. lovely.
|(playful)see you next time, if you're hungry for worms. pretend worms.
|(happy)wheee! it did a flip on the way in.
|(content)i wrote you in the journal. you're famous now.
|(calm)go on. the pond missed you.
|(happy)bye! don't eat any boats!
|(content)there's a ripple where it went. like a wave goodbye.
|(playful)swim swim swim!
|(happy)be free, little shimmer.
|(calm)thank you for the hello.
|(content)all fish go home. that's the best ending.
|(happy)it splashed me! that's fish for "thank you".
|(playful)until next time, scaly friend.
`},
pond_boat: { min: 20, lines: `
|(happy)i made a paper boat! fold, fold, crease, ta-da.
|(playful)this boat is called the brave biscuit. sail, brave biscuit!
|(excited)look, it floats! it actually floats!
|(content)off it goes, to the other side of the world. the pond's world.
|(curious)where do you think it'll go?
|(happy)i drew a little flag on it. it's a flag of us.
|(playful)captain! the captain is a pebble. i put a pebble in it.
|(calm)it's drifting so slowly. like a thought.
|(proud)my best boat yet. barely soggy at all.
|(happy)a whole fleet! well. two boats. a small fleet.
|(playful)race you! my boat versus your imagination.
|(curious)if i write a wish on it, will the pond read it?
|(content)i wrote "hello" on the sail. for the fish.
|(happy)the frogs are watching it go by. they're impressed.
|(playful)ahoy! ahoy! that's boat for "hi".
|(calm)paper boats are the slowest, nicest thing.
|(excited)it bumped a lily pad and turned around! clever boat!
|(happy)it's carrying a petal as cargo.
|(curious)do boats get lonely? i'll make it a friend.
|(content)bye, boat. come back if you get tired.
`},
pond_skip: { min: 20, lines: `
|(excited)one, two, three, four! four skips!
|(playful)watch this. *flick* ...plop. that one was shy.
|(proud)five skips! a pond record. probably.
|(happy)it went skip skip skip like it was laughing.
|(curious)flat stones skip better. round ones just sink and think.
|(playful)i'm going to skip one all the way to the waterfall.
|(excited)did you count? i counted three and a half.
|(content)the ripples make little rings inside rings.
|(proud)my wrist is getting really good at this.
|(playful)this stone wanted to be a frog. look at it hop.
|(happy)skippity skip skip!
|(curious)if a stone skips forever, where does it end up?
|(excited)six! no — seven! it bounced off a lily pad!
|(calm)plip. plip. plip. nice sound.
|(playful)stone, you had one job. sinking wasn't it.
|(happy)the fish must think it's raining pebbles.
|(proud)skipped it so far it nearly reached the tower.
|(content)skipping stones is like throwing a little hope across.
|(playful)my best one was yesterday. you missed it. it was amazing.
|(happy)again! again!
`},
pond_frogs: { min: 20, lines: `
|(happy)the frogs are singing! listen. ribbit, ribbit, the big one does the low part.
|(calm)frog chorus night. best night.
|(playful)ribbit! i'm joining in. ribbit!
|(curious)i think the little frog is conducting.
|(content)it's like the pond is humming itself to sleep.
|(happy)they've got harmonies! who taught them harmonies?
|(sleepy)the frog song is making me so sleepy.
|(playful)encore! encore, frogs!
|(curious)what do you think they're singing about? flies, probably. or love.
|(calm)every lily pad has a singer tonight.
|(happy)the moon came out just to listen.
|(playful)i'm going to clap on the beat. *clap* ...they stopped. sorry, frogs.
|(content)this is my favourite concert. free tickets.
|(curious)that one sounds like it's laughing.
|(happy)ribbit ribbit, bloop bloop. they're doing the bloop part now.
|(calm)i could listen to this all night. i might.
|(playful)if i sing back, will they think i'm a really big frog?
|(sleepy)night night, frogs. keep singing.
|(curious)the frogs only sing like this on special nights. i'm sure of it.
|(happy)a frog just winked at me. second wink this week.
`},
pond_rise: { min: 20, lines: `
|(excited)the pond's growing! the rain's filling it up!
|(curious)the dock's getting closer to the water. look!
|(happy)rain makes the pond happy. it's getting fatter.
|(playful)if it keeps raining, we'll have a lake! a lake!
|(calm)listen to it. all those little drops joining in.
|(curious)the lily pads are floating higher. they're riding the rain.
|(happy)the fish must be having a party down there.
|(content)a full pond is a happy pond.
|(playful)my boots are going to get wet. worth it.
|(curious)where does all the extra water go after?
|(excited)the waterfall's louder! it's showing off!
|(calm)the pond breathes in when it rains.
|(happy)the frogs are thrilled. more swimming room.
|(playful)it's raining on the pond. the pond is raining back. sort of.
|(content)the edges are all shiny and new.
|(curious)i think i saw a new fish come up to look at the rain.
|(happy)splish splash! the pond's dancing.
|(calm)it'll go back down when the sun comes. like breathing out.
|(playful)rain, rain, fill the pond, make the frogs and fishies fond.
|(curious)does the pond like rain or just put up with it?
`},
isle_arrive_tower: { min: 20, lines: `
|(excited)the starwatch tower! it's even taller up close.
|(curious)the telescope's pointing at something. what is it pointing at?
|(calm)it's so quiet up here. you can hear the stars thinking.
|(happy)i love the little round windows. like a sleepy face.
night|(excited)perfect night for stars! not a single cloud!
day|(curious)the stars are hiding, but they're still there. waiting.
|(content)this tower smells like old books and cold air.
|(playful)if i climb to the top, can i touch the moon? no? can i wave at it?
|(curious)there are star maps scribbled on the walls.
|(happy)the dome opens like a sleepy eye.
|(calm)up here, the hollow looks tiny and safe.
|(curious)who built this tower? someone who loved the sky, i bet.
|(playful)i'm the tower's new astronomer. official title.
|(happy)look, you can see every island from here!
|(content)a tower just for looking up. that's a good kind of building.
|(curious)the telescope's cold. it's been looking at space all day.
|(excited)i want to find a star nobody's found before.
|(calm)the wind sounds different up here. older.
shy|(shy)it's a nice place to be quiet. and small. under big things.
bold|(excited)i'm going to name a whole constellation after myself.
`},
tower_stars: { min: 20, lines: `
|(excited)look, those stars make a shape! i'm calling it {itemName}.
|(proud)new constellation! it's {itemName}. it's official now.
|(curious)see the little curve there? that's {itemName}. i just decided.
|(happy){itemName}! can you see it? it's right there!
|(playful)i name these stars {itemName}. they didn't argue.
|(content){itemName}. it's going in the book.
|(curious)do the stars know they're called {itemName} now?
|(proud)i found {itemName}. nobody else has.
|(happy)that's {itemName}, i'm sure of it. look at its little tail.
|(calm){itemName}, shining away. hello up there.
|(excited)there's a new shape tonight — {itemName}!
|(playful)if you squint, it's definitely {itemName}. squint harder.
|(content)every night has a new {itemName} if you look long enough.
|(curious)maybe {itemName} has a story. i'll make one up later.
|(happy)i drew {itemName} in the star journal.
|(proud){itemName}! i'm a real star seer now. sort of.
|(calm){itemName}'s brightest star is winking at us.
|(playful){itemName}. say it with me. {itemName}!
|(curious)i think {itemName} is pointing at the moon.
|(happy)my very own constellation. {itemName}.
`},
tower_meteor: { min: 20, lines: `
|(excited)falling stars! the tower is the best seat in the sky!
|(happy)make a wish! make a wish! i already made three.
|(curious)where do they go after they fall? into the pond, i bet.
|(excited)there! and there! and — oh, two at once!
|(calm)they're like the sky is drawing quick lines.
|(playful)i caught one in the telescope. it was very fast. it said "whoosh".
|(happy)meteor night at the starwatch! perfect!
|(content)i'm counting them. i'm on seven. no, eight.
|(excited)the big one! did you see the big one?!
|(curious)do falling stars hurt when they land? i hope they land soft.
|(happy)every streak is a little wish going by.
|(playful)if a shard lands near the tower, it's mine. tower rules.
|(calm)i'm going to remember this night forever.
|(excited)they're raining down like glitter!
|(content)lying on the tower roof watching the sky. best night.
|(happy){otherCharacter}, look up! look up!
|(curious)what if the stars are just playing tag up there?
|(playful)wish number twelve: more wishes.
|(happy)the whole sky's celebrating something.
|(calm)shh. wishes need quiet.
`},
cloud_arrive: { min: 20, lines: `
|(excited)the cloud island! it drifted in! quick, before it floats away!
|(happy)look up! the cloud's back!
|(curious)the rainbow's touching down. that means we can climb it!
|(excited)it's here, it's here, it's here!
|(playful)the cloud came to visit. it must have missed us.
|(happy)i can see the weather machine sparkling from here.
|(curious)where does it go when it's not here? somewhere nice?
|(excited)bouncy clouds! bouncy clouds!
|(content)the cloud always comes when you least expect it. that's its charm.
|(playful)everybody up the rainbow! single file! or double. triple?
|(happy)it smells like fresh laundry up there.
|(curious)it's a bit lower today. it must be heavy with fun.
|(excited)the rainbow slide's out! i'm first!
|(calm)it's so fluffy it looks like it's sleeping.
|(happy)hello, cloud! we kept your spot warm.
|(playful)cloud, if you leave without us i'll be very dramatic about it.
|(curious)is it the same cloud every time? it has the same giggle.
|(excited)quick, quick, it never stays long!
|(content)a cloud in the hollow. what a lucky day.
|(happy)it's drifting in like a sleepy whale.
`},
cloud_bounce: { min: 20, lines: `
|(excited)boing! boing! wheee!
|(playful)i'm the bounciest witch in the sky!
|(happy)higher! higher!
|(excited)i touched the sky! well, more sky!
|(playful)boing. boing. boinggg.
|(happy)my hat almost bounced away!
|(excited)it's like jumping on a giant marshmallow!
|(playful)bet i can bounce higher than {otherCharacter}!
|(happy)hee hee hee boing!
|(curious)if i bounce really hard, do i become a cloud too?
|(excited)whoa, a triple bounce!
|(playful)watch me do a spin in the air!
|(happy)my tummy feels fizzy!
|(content)this is the best way to say hello to the sky.
|(excited)the cloud bounces back! it's playing too!
|(playful)i'm a star! i'm a bird! i'm a bouncing witch!
|(happy)one more! one more! okay, ten more.
|(excited)boing — oof — boing!
|(playful)cloud trampolines should be everywhere.
|(happy)my braids are flying!
`},
cloud_slide: { min: 20, lines: `
|(excited)wheeeeee!
|(happy)down the rainbow! red, orange, yellow, wheee!
|(playful)rainbow slide! hold on to your hat!
|(excited)it's so fast! it's so colourful!
|(happy)i went through every colour! i'm all colours now!
|(playful)again! i'm going again!
|(excited)whooosh!
|(happy)the rainbow tickles on the way down!
|(curious)does the rainbow get tired of being slid on? it didn't say.
|(playful)watch my form. very elegant. aaah!
|(excited)that was the best thing i've ever done!
|(happy)wheee! my tummy's still at the top!
|(playful)i landed on my feet! mostly!
|(content)a rainbow slide is a very good invention.
|(excited)i want to slide down every rainbow in the world now.
|(happy)wheee — oof — hee hee!
|(playful)race you down! three, two — i already went!
|(excited)the blue part's the fastest, i swear.
|(happy)sliding through a rainbow feels like a sneeze of happiness.
|(playful)i'm made of sparkles now. that's how slides work.
`},
cloud_weather: { min: 20, lines: `
|(excited)i pressed the button! what did i make?
|(curious)the weather machine is whirring! something's coming!
|(playful)let's see. a pinch of rain, a sprinkle of snow...
|(happy)i made weather! me! with a crank!
|(proud)i'm a weather witch now. bow to the cloud!
|(curious)the dial says "{itemName}". here we go!
|(playful)crank crank crank, ding! {itemName}!
|(excited){itemName}! it actually worked!
|(happy)the machine went "boop" and the sky listened.
|(curious)what does the little red lever do? nothing? it does something.
|(playful)weather to order! one {itemName}, coming up!
|(happy)all the little bulbs are lit up. that means it's happy.
|(excited)look at the sky change!
|(curious)i wonder who built this machine. a very organised cloud?
|(proud)i didn't even read the instructions. there are no instructions.
|(playful)this button's for {itemName}. i've decided.
|(happy)the propeller's spinning! the weather's coming!
|(curious)if i set it to two weathers at once, do we get rainbow snow?
|(content)nice and gentle. weather should always be gentle.
|(playful)weather machine, do your thing!
`},
cloud_leave: { min: 20, lines: `
|(sad)the cloud's drifting away... bye, cloud!
|(happy)bye bye, cloud! come back soon!
|(calm)off it goes, to visit someone else's sky.
|(playful)don't forget us! we'll be right here!
|(sad)aww. i wasn't done bouncing.
|(content)it'll be back. clouds always come back.
|(happy)wave! everybody wave!
|(curious)where's it going? somewhere with more rainbows?
|(calm)the rainbow's folding up. that means goodbye.
|(sad)i'll miss you, fluffy island.
|(happy)thanks for the bounces, cloud!
|(playful)next time, bring another rainbow.
|(content)lovely visit. lovely cloud.
|(calm)it's getting smaller and smaller and... there.
|(sad)bye, weather machine. bye, slide.
|(happy)i'll keep watch for it every day.
|(playful)the cloud has places to be. important cloud business.
|(content)it was here, and that was enough.
|(calm)the sky looks a little empty now. but nice.
|(happy)see you soon, cloud!
`},
secret_door: { min: 20, lines: `
|(curious)there's a tiny door in the old tree! with a tiny knocker!
|(curious)the door says something... it wants an answer.
|(playful)knock knock! ...the tree didn't say "who's there".
|(curious)i think it's a riddle door. those only open for clever people.
|(shy)should we... knock?
|(curious)it's so small. who lives in there? a mouse? a very small witch?
|(excited)a secret door! i knew this grove had secrets!
|(curious)the door hums when i get close.
|(playful)i'd fit if i ducked. a lot.
|(curious)there's writing around the frame. it's a riddle!
|(happy)ooh, the knocker is shaped like a moon.
|(curious)maybe the answer is "please". it usually is.
|(playful)open sesame! ...no? open mushroom!
|(curious)you're good at riddles. you try.
|(calm)doors like this only open for patient people.
|(excited)it glowed! when you came near, it glowed!
|(curious)the keyhole smells like flowers.
|(playful)what's behind a door in a tree? more tree? a secret? cake?
|(curious)listen... there's music on the other side.
|(shy)i don't want to be rude to the tree. let's ask nicely.
`},
secret_open: { min: 20, lines: `
|(excited)it opened! you solved it!
|(happy)the door swung open and look — stepping stones!
|(excited)there's a whole secret glade back there!
|(proud)you're so clever. the tree thinks so too.
|(happy)a hidden garden! a real one!
|(curious)stepping stones... where do they go?
|(excited)it's glowing! everything back there is glowing!
|(happy)the tree's humming happily now.
|(playful)secret's out! well, secret's open.
|(excited)we found a secret! an actual secret!
|(content)i always wanted a secret place. now we have one.
|(happy)thank you, tree!
|(curious)i can hear water. and bells? tiny bells.
|(excited)let's go! let's go see!
|(happy)the stones are lighting up one by one, like they're inviting us.
|(proud)best riddle-solver in the hollow, that's you.
|(content)some doors are worth waiting for.
|(playful)i'm going to pretend i knew the answer all along.
|(happy)it smells like moonflowers back there.
|(excited)secret glade! secret glade!
`},
isle_arrive_glade: { min: 20, lines: `
|(happy)it's so quiet. like the whole world is holding its breath.
|(curious)a fairy ring! don't step inside, it's rude.
|(content)the pool's glowing. you can see the stars in it even in the day.
|(happy)this is the most secret place i've ever been.
|(calm)i feel very small here. in a nice way.
|(curious)the moonflowers turned to look at us.
|(happy)let's never tell anyone about this. except you. you know.
|(content)i could sit by this pool forever.
|(curious)who planted all these flowers? nobody, i think. they planted themselves.
|(playful)i'm the secret keeper now. shh.
|(calm)even my thoughts are whispering.
|(happy)the stone arch is covered in tiny stars.
|(curious)i think something lives here. something kind.
|(content)it smells like rain that hasn't fallen yet.
night|(happy)the glade at night is like a dream that stayed.
|(curious)the water's warm! magic warm.
|(happy)i feel lucky just standing here.
|(calm)this is where wishes go to rest.
|(playful)secret glade, secret me, secret giggle. hee.
|(content)thank you for finding this with me.
`},
cave_found: { min: 20, lines: `
|(excited)there's a cave behind the waterfall! i saw the stars inside it!
|(curious)wait... the waterfall's parting. there's something behind it.
|(proud)i found it. i saw the shimmer in the water and i just knew.
|(excited)a cave! a sparkly cave!
|(curious)the walls are covered in little crystals. they're like stars underground.
|(happy)look, a chest! an old one!
|(calm)the stars told me where to look. they always do.
|(excited)it's full of treasure! well, one treasure. a good one.
|(curious)the cave hums the same note as the tower.
|(happy)the waterfall kept this secret for so long.
|(proud)every star seer has a cave. now i have one.
|(content)it's dry and cozy in here. the waterfall's like a curtain.
|(excited)crystals! they light up when you talk!
|(curious)someone left this here a long, long time ago.
|(happy)we should leave a little something too. for the next finder.
|(calm)listen to the water from the inside. it sounds like applause.
|(excited)i can't believe it was behind the waterfall all along!
|(curious)there are drawings on the wall. constellations!
|(proud)the sky showed me. i just listened.
|(happy)treasure for the hollow!
`},
isle_wander: { min: 20, lines: `
|(happy)i'm going to visit the islands for a bit.
|(curious)i want to see what the other islands are doing.
|(playful)adventure time! back soon. probably.
|(content)a little walk over the bridge.
|(curious)i wonder if anything changed over there.
|(happy)the islands are calling me. well, one is.
|(playful)i'm off exploring. don't spawn anything fun without me.
|(calm)a quiet walk. just me and the bridge.
|(curious)i left something over there. i think. a thought, maybe.
|(happy)visiting time!
|(playful)i'm going to go say hi to the island.
|(content)bridges are nice. they make the world bigger.
|(curious)i heard something interesting over there.
|(happy)be right back! going island-hopping.
|(playful)hop hop, island hop.
|(content)a bit of fresh air on the other side.
|(curious)let's see what the island's up to today.
|(happy)i miss the island when i'm not on it.
|(playful)i'm going on a tiny quest. it's a secret quest. it's to walk over there.
|(calm)stretching my legs. and my curiosity.
`},
isle_arrive_arena: { min: 20, lines: `
|(excited)the arena! i can feel the sparkles in my boots.
|(happy)ooh, the rune stones are humming. they remember every duel.
|(playful)who wants a friendly duel? i'm warmed up. i did three stretches.
|(curious)i wonder whose name is on the trophy today.
|(proud)i've been practising my spell-shouts. very loud ones.
|(calm)it's peaceful here when nobody is dueling. like a library for sparkles.
|(happy)the banners are flapping! that means it's a good day for magic.
|(playful)i'm going to sit on the benches and pretend i'm a big crowd.
|(curious)the floor is warm. i think it's the leftover spells.
|(excited)a spell arena on our very own island. i still can't believe it.
|(shy)i like watching more than dueling. but maybe today…
|(proud)last time i dodged three spells in a row. i'm telling everyone.
|(happy)hello, arena! hello, rune stones! hello, trophy!
|(playful)if i win today i'm going to do a victory twirl. two twirls.
|(calm)the air tastes like stardust here. a little fizzy.
|(curious)do you think the rune stones get dizzy too?
|(happy)friendly duels are the best kind. everybody wins a hug.
|(excited)my wand is wiggling. it wants to play.
|(content)even the moss here is a bit sparkly.
|(playful)first one to the middle is the champion of running!
`},
duel_challenge: { min: 16, lines: `
|(playful){otherCharacter}! friendly duel at the arena? loser gives the winner a hug.
|(excited){otherCharacter}, i challenge you! to a very polite magic duel!
|(proud){otherCharacter}, my spells have been practising. want to see?
|(playful)hey {otherCharacter}, race you to the arena. then duel you at the arena.
|(happy){otherCharacter}! sparkle duel? best of one? best of hugs?
|(curious){otherCharacter}, i wonder whose magic is fizzier. shall we find out?
|(excited)duel time! {otherCharacter}, you and me, on the rune stones!
|(proud)i bet my sparkles can out-sparkle yours, {otherCharacter}. friendly bet.
|(playful){otherCharacter}, en garde! that means "let's play" in wand.
|(shy)um, {otherCharacter}… would you like to duel? a gentle one?
|(happy){otherCharacter}! the arena is calling our names. both of them.
|(playful)i've got a new spell, {otherCharacter}. want to dodge it?
|(excited){otherCharacter}, let's put on a show! a magic show! with dodging!
|(proud){otherCharacter}, i've been waiting all day to say this: duel me!
|(curious){otherCharacter}, practice duel? i want to try my new swish.
|(happy)the benches look lonely, {otherCharacter}. let's give them something to watch.
`},
duel_accept: { min: 16, lines: `
|(excited)you're on, {otherCharacter}!
|(proud)oh, it's a duel you want? it's a duel you'll get. a nice one.
|(playful)yes yes yes! last one there is a soggy mushroom!
|(happy)okay! but no tickle spells. well, a few tickle spells.
|(shy)okay… be gentle. i'll be gentle too. mostly.
|(excited)i was hoping you'd ask!
|(playful)deal! winner picks the next snack.
|(proud)prepare to be dazzled, {otherCharacter}.
|(happy)hooray! let me find my good wand hand.
|(playful)i accept! and i'm wearing my lucky socks.
|(curious)a duel? alright. i've been wanting to test a theory.
|(excited)to the arena! *swishes wand dramatically*
|(content)sure thing. may the sparkliest witch win.
|(playful)ha! you'll never catch me. i'm very slippery.
|(proud)i've been practising my bows. and my spells. mostly my bows.
|(happy)let's do it! friends first, champions second.
`},
duel_hit: { min: 14, lines: `
|(proud)got you!
|(playful)boop! that one had my name on it.
|(excited)did you see that?! right on target!
|(playful)sparkle delivery!
|(proud)whoosh, zing, ta-da!
|(happy)ooh, that was a good one!
|(playful)tag! you're sparkly!
|(excited)bullseye! well, wand's-eye.
|(proud)practice pays off!
|(playful)hee, sorry! not sorry. a little sorry.
|(happy)that one was extra fizzy.
|(excited)yes! the swish worked!
|(playful)catch! oh, you did. with your face.
|(proud)and the crowd goes wild!
`},
duel_ouch: { min: 14, lines: `
|(surprised)eep! that tickled!
|(playful)ack, sparkles in my hair!
|(surprised)whoa! nice shot!
|(shy)hey! okay, that was a good one.
|(playful)pfft, i meant to get hit. it's a strategy.
|(surprised)my hat is fizzing!
|(happy)ha! that was so pretty though.
|(playful)hmph! revenge sparkles incoming!
|(surprised)wah! i'm all glittery now!
|(content)oof. fair hit.
|(playful)i'm fine! i'm totally fine! i'm sparkly.
|(surprised)eek, right on the nose!
|(shy)ow-ow-ow. no, it didn't hurt. it was just surprising.
|(playful)that's it. i'm getting serious. ish.
`},
duel_dodge: { min: 12, lines: `
|(playful)missed me!
|(proud)too slow!
|(playful)whoosh! i'm a breeze!
|(excited)nope! hop!
|(playful)i saw that one coming from a mile away. a small mile.
|(proud)dodge master!
|(playful)ha! not today!
|(excited)ooh, close one!
|(playful)la la la, can't catch me!
|(proud)i've been practising my wiggles.
|(playful)hop, skip, and a sparkle!
|(surprised)whoa, that went right past my ear!
`},
duel_win: { min: 14, lines: `
|(proud)i won! i won! does anyone have a trophy? oh, there's a trophy!
|(excited)victory twirl! *twirls* *twirls again*
|(happy)that was so much fun! you were amazing too, {otherCharacter}.
|(proud)champion of the arena! for today. maybe tomorrow too.
|(playful)hee hee! winner gets the first cookie.
|(happy)good duel, {otherCharacter}! you almost had me.
|(proud)the sparkles were with me today.
|(excited)did everyone see?! tell me everyone saw!
|(content)phew. that was close. you're really good, {otherCharacter}.
|(playful)i'm writing this in my diary. in big letters.
|(proud)ta-da! *bows*
|(happy)i'd high-five you, {otherCharacter}, but my hand is still fizzing.
|(excited)woohoo! rematch anytime!
|(happy)that was the best duel ever. until the next one.
`},
duel_lose: { min: 14, lines: `
|(surprised)ooh… the stars are spinning. pretty, though.
|(happy)you got me, {otherCharacter}! good duel!
|(playful)i'm not dizzy. the island is dizzy.
|(shy)aww. next time i'll dodge more.
|(content)well played, {otherCharacter}. you earned that.
|(playful)i let you win. no i didn't. you were really good.
|(happy)that was still so much fun!
|(surprised)wobble wobble… i see three of you. all three of you won.
|(playful)rematch! after a nap. and a snack.
|(content)i learned so much. mostly about getting sparkled.
|(happy)hooray for {otherCharacter}! i mean, boo. no, hooray!
|(shy)i'm okay! just a little glittery and a lot proud of you.
|(playful)i'll be back, {otherCharacter}! with more swish.
|(happy)hug? hug. good duel.
`},
duel_cheer: { min: 16, lines: `
|(excited)go go go!
|(happy)you can do it!
|(excited)whoa, did you see that?!
|(playful)dodge! dodge! hee!
|(happy)so sparkly!
|(excited)ooh, that was a big one!
|(playful)i'm cheering for both of you!
|(happy)yay magic!
|(excited)best duel ever!
|(playful)woooo!
|(happy)careful! but also, go!
|(excited)the crowd goes wild! the crowd is me!
|(playful)more sparkles! more!
|(happy)you're both amazing!
|(curious)how did they do that? i need to learn that.
|(excited)i can't look! i'm looking!
`},
duel_goodgame: { min: 12, lines: `
|(love)good duel. you're my favourite opponent.
|(happy)thanks for the duel! let's get snacks.
|(content)that was lovely. same time tomorrow?
|(love)friends first, sparkles second. always.
|(happy)high five! careful, my hand's still fizzy.
|(playful)hug time! winner hugs hardest.
|(content)my magic feels all warm and happy now.
|(happy)we should do that again. maybe with hats.
|(love)i'm so glad we're friends.
|(playful)you were really good! don't tell anyone i said that.
|(happy)thank you for being gentle. and for the sparkles.
|(content)that was the friendliest duel in the whole sky.
`},
}};
