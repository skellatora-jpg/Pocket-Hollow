// Item reactions, part 2: spooky things, shiny things, soft things, and a close look at anything.
// Everything stays cozy: "scary" items are only a little spooky, and the character is never hurt.
export default { groups: {
react_scary: { min: 100, lines: `
|(scared)eep!
|(scared)nope. nope nope.
|(scared)i'm not scared. i'm just… over here now.
|(scared)that {itemName} is looking at me.
|(scared)eek! a {itemName}!
|(scared)can you make it go away? please?
|(scared)why would you make a {itemName}?
|(scared)i'll be behind this grass.
|(scared)is it friendly? it doesn't look friendly.
|(scared)aaah! …okay. okay. it's not moving.
|(scared)too spooky. way too spooky.
|(scared)my hat is shaking. that's not me, it's the hat.
|(scared)i don't like that one.
|(scared)hide! everybody hide!
|(scared)i'm going to keep a polite distance.
|(scared)hello, {itemName}. please stay there.
|(scared)…is it gone yet?
|(scared)i'll just… not look at it.
|(scared)why is it so spooky.
|(scared)that's a no from me.
|(scared)nope!
|(scared)*peeks from behind hat*
|(scared)did it move? i think it moved.
|(scared)i was startled. not scared. startled.
|(scared)let's not, okay?
|(scared){itemName}s are not cozy.
|(scared)i'll protect the hollow. from very far away.
|(scared)my heart went boom.
|(scared)i need a minute.
|(scared)can we spawn something soft next?
|(scared)eep, eep, eep.
|(scared)i'm being brave. on the inside.
|(scared)…i'll come back when it's less {itemName}.
|(scared)is this a test? i don't like this test.
|(scared)it's okay. i'm okay. i'm running, but i'm okay.
|(scared)waah!
|(scared)i didn't scream. that was a squeak. different.
|(scared)the {itemName} can stay on that side.
|(scared)i'm drawing a line in the moss. it can't cross.
|(scared)hhh. that gave me goosebumps.
|(scared)why does it have to be a {itemName}?
|(scared)not a fan. not a fan at all.
|(scared)…hold my hand? metaphorically.
|(scared)please tell me it's a toy {itemName}.
|(scared)i'll be over here, being small.
|(scared)too much {itemName} for one day.
|(scared)i'm keeping one eye on it.
|(scared)it's fine. everything is fine. *is not fine*
|(scared)let's be friends from a distance, {itemName}.
|(scared)ah! sorry. it startled me.
|(scared)my knees went wobbly.
|(scared)…i could cast a shooing spell. if i knew one.
|(scared)shoo. shoo, please.
|(scared)uh oh.
|(scared)i don't trust it.
|(scared)is it sleeping? let it sleep. far away.
|(scared)i'll name it "nope".
|(scared)this is the opposite of cozy.
|(scared)a spooky {itemName}. i'll allow it. from here.
|(scared)…okay, now i'm a little curious. but mostly scared.
shy|(scared)…*hides completely*
shy|(scared)i-i'll be over here…
bold|(surprised)ha! you don't scare me, {itemName}! …much.
bold|(surprised)i'll face it! …after a snack.
playful|(surprised)ooh, spooky! hehe. too spooky though.
serious|(scared)i'd prefer it removed, if possible.
tidy|(scared)please put that back wherever it came from.
messy|(scared)even i have limits. that's a limit.
curious|(scared)scary… but what is it made of?
curious|(curious)i'm scared and curious at the same time. it's weird.
happy|(scared)aw, i was having such a nice time. eep.
excited|(scared)AAAH! …hehe. AAAH!
calm|(scared)deep breaths. it's just a {itemName}.
sleepy|(scared)…eh? spooky… i'm too sleepy for spooky…
sad|(scared)…that doesn't help my mood.
grumpy|(grumpy)hmph. take that {itemName} away.
anxious|(scared)no no no no no.
anxious|(scared)i knew something like this would happen.
stranger|(scared)um. did you mean to make that?
friend+|(scared)you'll protect me, right? right?
best+|(scared)hold my hand. you're the only one i'd ask.
devoted|(scared)if you're here, i'm braver. a bit.
night|(scared)a spooky thing at night is double spooky.
rain|(scared)a {itemName} in the rain. like a ghost story.
mist|(scared)a {itemName} in the mist. absolutely not.
witch|(scared)witches aren't supposed to be scared. i'm a small witch.
witch|(scared)i'm a witch, i should be the spooky one!
critter|(scared)*frightened squeak*
|(scared){playerName}! there's a {itemName}!
|(scared){playerName}, please, the {itemName}.
|(scared)hhhhhh.
|(scared)i'll write a strongly worded note to the {itemName}.
|(scared)maybe if i don't look at it, it doesn't exist.
|(scared)it's not a bad {itemName}. it's just… spooky.
|(scared)okay. new rule: no more {itemName}s.
|(scared)is it rude to run away? i'm running away.
|(scared)…brave face. brave face.
|(scared)i'll come back with backup.
|(scared)i'll just… tiptoe… away…
|(scared)can someone else go first?
|(scared)i'm making myself very small and very quiet.
|(scared)that {itemName} has a spooky face. i think. maybe it's a normal face.
`},
react_shiny: { min: 100, lines: `
|(curious)ooh, shiny.
|(curious)it sparkles!
|(curious)look how it shines.
|(curious)so shiny i can see my face in it.
|(curious)ooh. pretty.
|(curious)i like shiny things. this is a shiny thing.
|(curious)it's catching the light.
|(curious)sparkle sparkle.
|(curious)is it treasure? it looks like treasure.
|(curious)can i touch it? i'm touching it.
|(curious)it's like a little star fell down.
|(curious)wow. it glitters.
|(curious)i'm hypnotised. a bit.
|(curious)my eyes went big.
|(curious)a shiny {itemName}! the best kind.
|(curious)it twinkles when i tilt my head.
|(curious)gleaming!
|(curious)i want to put it on a shelf and look at it forever.
|(curious)the moon would be jealous.
|(curious)is it made of starlight?
|(curious)ooh. i'll polish it.
|(curious)*breathes on it, wipes it* …even shinier.
|(curious)it's so bright!
|(curious)a treasure for my collection. if i had a collection.
|(curious)it's the shiniest {itemName} i've ever seen.
|(curious)look! a rainbow on it!
|(curious)i could stare at this all night.
|(curious)ooh, it reflects the fireflies.
|(curious)my hat star is jealous.
|(curious)so pretty.
|(curious)gleam gleam.
|(curious)it's like a little mirror.
|(curious)i love it. it's shiny. that's the reason.
|(curious)sparkly things make me happy.
|(curious)wow… just wow.
|(curious)it went *ting* when i tapped it.
|(curious)is it valuable? it feels valuable.
|(curious)i'll guard this shiny {itemName}.
|(curious)a dragon would love this.
|(curious)do you think it's magic? it looks magic.
|(curious)i can see a tiny me in it. hi, tiny me.
|(curious)it's like holding a bit of sunlight.
|(curious)so glossy.
|(curious)a little treasure!
|(curious)it's blinding! in a good way.
|(curious)every side is shinier than the last.
|(curious)i'll turn it slowly so it sparkles more.
|(curious)ooooh.
|(curious)shiny. mine? shiny.
|(curious)this {itemName} has a glow-up.
|(curious)it makes little dots of light on the moss.
|(curious)the hollow feels fancier now.
|(curious)a shiny thing! you get me.
|(curious)i'm going to name it sparkle.
|(curious)glitter is just happiness you can see.
|(curious)it shimmers like the pond.
|(curious)so pretty i don't want to touch it. *touches it*
|(curious)ah. it's perfect.
|(curious)my eyes are full of sparkles now.
|(curious)i like how it catches the moon.
happy|(joy)shiny AND i'm happy? double good.
excited|(joy)SHINY! SO SHINY!
calm|(content)a soft shine. very peaceful.
sleepy|(sleepy)…ooh… shiny… *slow blink*
sad|(content)…it's pretty. it helps a little.
grumpy|(grumpy)hmph. …it is very shiny though.
anxious|(curious)is it okay to touch? it's so shiny.
curious|(curious)why does it shine like that? light? magic? both?
shy|(shy)…it's pretty… can i look closer?
bold|(proud)i claim this shiny {itemName}!
playful|(playful)ooh, i'll flash it at the fireflies!
serious|(curious)remarkable reflectivity. also pretty.
tidy|(content)i'll keep it polished. every day.
messy|(happy)i'll put it on my pile of shiny things.
stranger|(curious)oh, that's pretty. is it yours?
friend+|(happy)you found a shiny thing for me!
best+|(love)you always bring me the prettiest things.
devoted|(love)it's shiny. you're shinier. that's a compliment.
night|(curious)it glows in the night. like a lantern.
morning|(curious)the morning sun makes it sparkle.
day|(curious)it's so bright in the sun!
rain|(curious)raindrops on a shiny thing. beautiful.
snow|(curious)it sparkles like snow.
witch|(curious)every witch needs a shiny thing. now i have one.
witch|(curious)i could use this for a spell. a sparkle spell.
critter|(curious)*mesmerised squeak*
|(curious){playerName}, look how it shines!
|(curious){playerName}, it's so pretty.
|(curious)shiny things are the best things.
|(curious)i'll put it where the moon can see it.
|(curious)it's got a little star inside. i think.
|(curious)i love how it glitters when i move.
|(curious)a {itemName} fit for a queen. or a small witch.
|(curious)it's so polished i slid on it. *wobble*
|(curious)tink tink. it sings when you tap it.
|(curious)ooh, it's warm from the light.
|(curious)it twinkles like it's telling a secret.
|(curious)i'm going to hold it up to the moon.
|(curious)it's got a gleam in its eye. it doesn't have eyes. still.
|(curious)a sparkle this good deserves a little bow.
|(curious)if i squint, there are tiny stars in it.
|(curious)every time i look away it shines a bit brighter.
`},
react_soft: { min: 100, lines: `
|(love)so soft.
|(love)*squish*
|(love)ooh, it's fluffy.
|(love)i want to hug it.
|(love)*hugs the {itemName}*
|(love)it's like a cloud.
|(love)soft soft soft.
|(love)i could nap on this.
|(love)it's so squishy!
|(love)*boops it* boop.
|(love)the softest {itemName} ever.
|(love)can i keep it? it's so soft.
|(love)my cheek is on it now. i live here.
|(love)fuzzy!
|(love)it feels like a hug.
|(love)mmm. cozy.
|(love)*nuzzles it*
|(love)ahh. pillow.
|(love)i'm melting.
|(love)it's softer than moss. and moss is soft.
|(love)i'm going to pet it.
|(love)*pat pat*
|(love)it's so plush.
|(love)this is the coziest thing in the hollow.
|(love)squishy, squashy, perfect.
|(love)i feel calmer already.
|(love)softness is a kind of magic.
|(love)it smells like clean laundry.
|(love)i want to wrap myself in it.
|(love)can it come to bed with me?
|(love)it's so soft my worries left.
|(love)five stars for softness.
|(love)hug. hug. hug.
|(love)the {itemName} is officially my pillow.
|(love)*rolls on it*
|(love)hehe, it's so squishy.
|(love)softest thing i've ever touched. after my hat.
|(love)i'm going to squeeze it gently.
|(love)it's warm and soft.
|(love)i'll name it pillowmoon.
|(love)cuddle time.
|(love)a soft {itemName}! the best kind.
|(love)perfect for sleepy days.
|(love)i want ten of these.
|(love)*buries face in it*
|(love)mmmf. soft.
|(love)i could stay here until the stars come out.
|(love)it's like holding a kitten made of cotton.
|(love)squeezable!
|(love)aww. it's so cuddly.
|(love)it squished. i squished. we're friends.
|(love)fluffiness detected.
|(love)this is the softest day.
|(love)*happy sigh*
|(love)soft things are my favourite things.
|(love)i'm going to protect this softness.
|(love)nobody squish it but me.
|(love)i'll fluff it up for you.
|(love)it's so fluffy i'm gonna faint.
|(love)a hug you can hold.
happy|(love)soft AND happy. what a day.
excited|(joy)IT'S SO SOFT!
calm|(content)soft and quiet. just right.
sleepy|(sleepy)…soft… *falls asleep on it*
sleepy|(sleepy)good pillow… goodnight…
sad|(love)…hugging this helps. thank you.
grumpy|(content)hmph. …it's very soft. i'm less grumpy.
anxious|(content)squeezing it makes me feel better.
curious|(curious)what's it stuffed with? clouds? probably clouds.
shy|(shy)…can i hug it? …*hugs*
bold|(proud)i will hug this {itemName} with all my strength. gently.
playful|(playful)pillow fight! oh wait, there's only one.
serious|(content)it's… pleasantly soft. thank you.
tidy|(content)i'll fluff it and fold it nicely.
messy|(love)i'm going to flop on it.
stranger|(shy)oh… it's very soft. thank you.
friend+|(love)you gave me a soft thing. you're so nice.
best+|(love)this is the second coziest thing. you're the first.
devoted|(love)soft like the way you talk to me.
night|(sleepy)a soft {itemName} at bedtime. perfect.
morning|(content)a soft start to the morning.
rain|(love)rainy day plus soft thing equals best day.
snow|(love)soft and warm while it snows. bliss.
witch|(love)every witch needs a cushion for her hat.
critter|(love)*snuggles into it*
|(love){playerName}, feel how soft it is!
|(love){playerName}, thank you. it's perfect.
|(love)i'll make it a little nest.
|(love)it's so soft the fireflies landed on it.
|(love)softness: maximum.
|(love)this is going in my nest.
|(love)i feel like a cloud now.
|(love)it boings softly. that's a new kind of boing.
|(love)my hands are happy.
|(love)i want to tell everyone how soft it is.
|(love)if softness had a home, it'd be this {itemName}.
|(love)i'm giving it the gentlest squeeze in history.
|(love)it's so fluffy the wind wants to hug it too.
|(love)my fingers sank right in. hehe.
|(love)i'm going to lie here and be soft with it.
|(love)this is what clouds feel like. i'm sure.
|(love)a soft {itemName} for a soft day.
`},
react_inspect: { min: 100, lines: `
|(curious)hm. so you're a {itemName}.
|(curious)*sniff sniff* …smells like {itemName}.
|(curious)interesting.
|(curious)i see. i see.
|(curious)it's a {itemName}. i checked.
|(curious)yep. definitely a {itemName}.
|(curious)i don't know what it does but i like it.
|(curious)it's heavier than it looks.
|(curious)it's lighter than it looks.
|(curious)hello, {itemName}. i'm a witch.
|(curious)i poked it. nothing happened.
|(curious)it doesn't talk. i asked.
|(curious)hmm. i'll think about it.
|(curious)it seems nice.
|(curious)i like its shape.
|(curious)it's very {itemName}.
|(curious)okay. i understand it now. mostly.
|(curious)i've decided it's good.
|(curious)a fine {itemName}. well made.
|(curious)it's got a nice colour.
|(curious)i'll allow it.
|(curious)it's not doing much. that's okay.
|(curious)*taps it* hello?
|(curious)it's a quiet {itemName}.
|(curious)i looked at all sides. all good.
|(curious)i think it likes it here.
|(curious)the {itemName} passes inspection.
|(curious)hm! not what i expected.
|(curious)exactly what i expected.
|(curious)i'll keep an eye on it.
|(curious)it seems happy here.
|(curious)it smells a bit like the moss now.
|(curious)curious. very curious.
|(curious)i wonder where it came from.
|(curious)i wonder what it dreams about.
|(curious)i'd give it a seven. a good seven.
|(curious)every {itemName} is different. this one's nice.
|(curious)okay, i've met the {itemName}.
|(curious)we're acquainted now.
|(curious)i gave it a little pat.
|(curious)it's very still. respectfully.
|(curious)a {itemName}. huh.
|(curious)that's a good {itemName}.
|(curious)i like having it around.
|(curious)it makes the hollow feel fuller.
|(curious)i'll remember this {itemName}.
|(curious)what a strange, lovely thing.
|(curious)i've studied it. conclusion: {itemName}.
|(curious)i'm going to say it's friendly.
|(curious)it has a nice vibe.
|(curious)*turns it around* …yep.
|(curious)i expected it to be bigger.
|(curious)i expected it to be smaller.
|(curious)it's a perfectly reasonable {itemName}.
|(curious)my report: it is a {itemName}. the end.
|(curious)i think i'll call it bob.
|(curious)it's a {itemName} with a lot of personality.
|(curious)i've made a new friend. it's quiet.
|(curious)it doesn't do tricks. that's fine.
|(curious)hmm. hmm. okay.
|(curious)...
|(curious)oh, there's a tiny scuff. it's okay, nobody's perfect.
|(curious)the {itemName} and i understand each other.
|(curious)i'll just stand here with it a moment.
happy|(happy)a {itemName}! i like it here.
excited|(joy)i love it! i don't know why! i love it!
calm|(content)a nice, calm {itemName}.
sleepy|(sleepy)…{itemName}… nice… *yawn*
sad|(content)…it's nice. thank you for bringing it.
grumpy|(grumpy)it's fine. it's a {itemName}. fine.
anxious|(curious)it seems safe. i think. yes. safe.
curious|(curious)i have so many questions about this {itemName}.
curious|(curious)i need to know everything about it.
shy|(shy)…hello, {itemName}. *tiny wave*
bold|(proud)inspection complete. it's mine now. kidding.
playful|(playful)hehe. i'll balance it on my hat.
serious|(thinking)a {itemName}. functional. tidy. good.
tidy|(content)it needs a proper place. i'll think about where.
messy|(happy)it'll fit right in with the other stuff.
stranger|(curious)oh. it's nice. thank you.
friend+|(happy)you always bring interesting things.
best+|(love)i like it because you brought it.
devoted|(love)i'll keep it safe. because it's from you.
morning|(curious)a {itemName} with the morning light on it.
night|(curious)hard to see in the dark. it feels nice though.
rain|(curious)it's getting a bit wet. i'll stand with it.
snow|(curious)it's got snow on it now. cute.
petals|(curious)a petal landed on it. very pretty.
witch|(curious)this could be useful for a potion. or not.
critter|(curious)*sniffs thoroughly*
|(curious){playerName}, i checked it. it's good.
|(curious){playerName}, did you make this?
|(curious)i'll tell the fireflies about it.
|(curious)i'll write about it in my book.
|(curious)it smells like something i can't remember.
|(curious)i'm going to leave it right here. perfect spot.
|(curious)what a {itemName}.
|(curious)i like it more every second.
|(curious)my verdict: lovely.
|(curious)thanks for this {itemName}, really.
|(curious)well. that's certainly a {itemName}.
|(curious)i'll circle it once more. for science.
|(curious)it's got a good weight to it.
|(curious)i like the way it sits there.
`},
}};
