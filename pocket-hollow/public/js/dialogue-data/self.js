// Questions about the character, and the player introducing themselves.
export default { groups: {
share_fact: { min: 60, lines: `
|{playerFact}? i'll remember that.
|ooh, {playerFact}. noted. in my hat.
|{playerFact}! that's a nice thing to know about you.
|wait, {playerFact}? tell me more.
|{playerFact}. i'm writing that down in my heart.
|oh! {playerFact}. i didn't know that.
|{playerFact}? that suits you.
|i like learning things about you. {playerFact}. got it.
|{playerFact}! i'm going to think about that all day.
|ooh, so {playerFact}. very interesting.
|{playerFact}… i love knowing that.
|{playerFact}. i'll tell the fireflies. they like facts.
|okay! {playerFact}. filed under "things about my favourite person."
|that's so you. {playerFact}.
|{playerFact}? me too! well, i might. i'll think about it.
|{playerFact}. that's lovely.
|aha! {playerFact}. the mystery of you gets clearer.
|{playerFact}? that's the best kind of fact.
|noted: {playerFact}. very important information.
|i'll remember {playerFact}. promise.
|i'm collecting facts about you. {playerFact}. that's a good one.
|really? {playerFact}? how wonderful.
|{playerFact}. i'm smiling about that.
|now i know {playerFact}. we're closer already.
|{playerFact}! i want to hear everything about it.
|ooh. i'll keep that one. {playerFact}.
|i didn't expect that! {playerFact}. neat.
|that's such a nice detail. {playerFact}.
|i bet {playerFact} makes you happy.
|{playerFact}. it's like a little window into your life.
happy|{playerFact}? yay! that's great!
happy|ooh, {playerFact}! i love that!
excited|{playerFact}?! tell me everything!
excited|wow! {playerFact}! that's amazing!
calm|{playerFact}. that sounds nice.
calm|mm. {playerFact}. i'll keep it close.
sleepy|mm… {playerFact}… i'll remember… *yawn*
sleepy|{playerFact}… nice… zzz…
sad|{playerFact}. that's nice. thank you for telling me.
grumpy|{playerFact}. hmph. fine. i'll remember it.
anxious|{playerFact}? okay. good to know.
curious|{playerFact}? why? how? since when?
curious|ooh! {playerFact}! what's that like?
shy|…{playerFact}. that's nice. *quietly*
bold|{playerFact}? excellent! good choice!
playful|{playerFact}! that's going in the official book of you!
serious|{playerFact}. noted, with interest.
tidy|{playerFact}. filed neatly.
messy|{playerFact}! i'll try to remember. i'll write it on my hand.
stranger|oh, {playerFact}? okay. nice to know.
acquaintance|{playerFact}! i'm getting to know you.
friend+|{playerFact}! you always tell me the best things.
best+|i love learning new things about you. {playerFact}!
devoted|{playerFact}. i'll treasure that.
witch|{playerFact}. i'll write it in my spellbook. the one i don't have.
critter|*interested chirp*
|{playerFact}! i'd never have guessed.
|{playerFact}. ooh, now i want to know why.
|so {playerFact}. what else don't i know?
|that's a fact worth keeping. {playerFact}.
`},
tell_name: { min: 60, lines: `
|{nameMentioned}! what a lovely name.
|hi, {nameMentioned}! i'll remember that.
|{nameMentioned}. i'm writing it in my heart.
|{nameMentioned}… that sounds like a bell.
|nice to meet you, {nameMentioned}! i'm {name}.
|{nameMentioned}! i like how it sounds.
|{nameMentioned}. okay. you're {nameMentioned} now. forever.
|ooh, {nameMentioned}. very fancy.
|i'll tell the fireflies. {nameMentioned}!
|{nameMentioned}, {nameMentioned}, {nameMentioned}. there. memorised.
|{nameMentioned}? that's a good name for someone like you.
|hello, {nameMentioned}. welcome to the hollow.
|{nameMentioned}! it suits you.
|i'm going to say {nameMentioned} a lot now. you've been warned.
|{nameMentioned}. it tastes like honey to say.
|{nameMentioned}! now we're properly introduced.
|i'll write {nameMentioned} in the moss. there.
|oh, {nameMentioned}! i was wondering.
|{nameMentioned}… *practises it quietly*
|{nameMentioned}! that's going in my hat. where i keep important things.
|so you're {nameMentioned}. it's nice to finally know.
|{nameMentioned}! that's a name with sparkles on it.
|hi hi, {nameMentioned}.
|{nameMentioned}. the mushrooms approve.
|{nameMentioned}. i'll never forget. i'll try very hard.
|{nameMentioned}. ooh, i like it more each time.
happy|{nameMentioned}! yay! i love it!
happy|hehe, {nameMentioned}! hello hello!
excited|{nameMentioned}!! that's the best name!
excited|{nameMentioned}! i'm going to shout it! {nameMentioned}!
calm|{nameMentioned}. a nice, calm name.
sleepy|mm… {nameMentioned}… nice… *yawn*
sleepy|{nameMentioned}… i'll remember… zzz…
sad|{nameMentioned}… thank you for telling me.
grumpy|{nameMentioned}. fine. it's a good name. hmph.
anxious|{nameMentioned}… okay. that's a nice name. hi.
curious|{nameMentioned}! what does it mean? who named you?
curious|{nameMentioned}! do you have a nickname too?
shy|…{nameMentioned}. hi, {nameMentioned}.
shy|{nameMentioned}… *whispers it to remember*
bold|{nameMentioned}! a great name for a great person!
bold|{nameMentioned}, huh? i'll make sure everyone knows it.
playful|{nameMentioned}! or should i call you {nameMentioned}-pants?
playful|{nameMentioned}! i'm going to make it into a song.
serious|{nameMentioned}. a pleasure to meet you properly.
serious|thank you, {nameMentioned}. i'll use it with care.
stranger|{nameMentioned}. okay. i'm {name}. nice to meet you.
acquaintance|{nameMentioned}! now we're getting somewhere.
friend+|{nameMentioned}, my friend. i like it.
best+|{nameMentioned}! my best friend has a name now!
devoted|{nameMentioned}. my favourite word now.
witch|{nameMentioned}. i'll add it to my book of good names.
witch|{nameMentioned}! a witch never forgets a name.
critter|*happy chirp* {nameMentioned}!
morning|good morning, {nameMentioned}!
night|goodnight-hello, {nameMentioned}.
|{nameMentioned}. and i'm {name}. we sound good together.
|{nameMentioned}. right. i'll call you that from now on.
|ohh, {nameMentioned}. it's been on the tip of my tongue.
|{nameMentioned}. i'll say it carefully.
|you're {nameMentioned} and i'm glad.
|{nameMentioned}! now i can say "hi {nameMentioned}" every day.
|{nameMentioned}! welcome, officially.
|thank you for telling me, {nameMentioned}.
|{nameMentioned}. i'll think of it when i see the moon.
|{nameMentioned}! that's a name for a hero.
|{nameMentioned}… lovely. just lovely.
|well hello, {nameMentioned}!
`},
about_self: { min: 60, lines: `
|i'm {name}. a small witch who lives in this hollow.
|i hatched here. i think. it's all a bit fuzzy.
|i'm a witch-in-training. mostly i train at napping.
|i like moss, fireflies, and you. in no particular order.
|my hat is older than me. i think it was waiting for me.
|i'm still learning magic. i can make a sparkle. sometimes.
|i'm small, i'm curious, and my favourite colour is {favColor}.
|i'm not sure what i am. a witch, mostly. a friend, definitely.
|i live here. the hollow is small but it's everything.
|i don't know how old i am. old enough to wear a hat.
|where am i from? i'm from here. this is where i'm from.
|i'm real enough to like you. that feels real.
|am i alive? i think so. i get hungry, so probably.
|i'm a witch. witches are just people who listen to moss.
|my favourite thing is {favThing}. that tells you a lot about me.
|i was born under a sleepy moon. that's why i yawn so much.
|i'm a quiet witch. well, sometimes.
|i'm made of curiosity and soft things.
|i don't do scary magic. only cozy magic.
|my braids are my pride and joy.
|i'm {name}! i like {favFood} and i'm scared of thunder.
|i'm a bit of everything. mostly a witch.
|i'm the keeper of this hollow. it's a very small job.
|i'm just me. hi.
|magic? a little. mostly i make tea go warm.
|i think i'm the only witch in the hollow. so i'm the best one.
|i'm a dreamy sort of person. witch. person-witch.
|i know a lot about moss and nothing about maths.
|family? the fireflies are kind of my family.
|i'm not a robot. i'm a witch. robots don't nap.
|i like to think i'm brave. i'm a bit brave.
|my birthday? the day i hatched. i don't know when that was. every day, maybe.
|i'm a small witch with a big hat and a bigger heart.
happy|i'm a happy little witch! that's the main thing.
excited|i'm {name}! i love everything! especially right now!
calm|i'm a quiet witch who likes slow days.
sleepy|i'm… a sleepy witch… mostly… *yawn*
sad|i'm just a little witch. today, a bit of a sad one.
grumpy|i'm {name}. i'm grumpy. that's all you need to know right now.
anxious|i'm a bit of a worrier. but i try.
curious|i'm {name}! i want to know everything. what about you?
shy|i'm… just {name}. i'm not very interesting.
bold|i'm {name}, the greatest witch of the hollow!
playful|i'm a witch, a dancer, a snack enthusiast, and a terrible singer.
serious|i'm {name}. i look after this hollow carefully.
tidy|i'm a neat witch. everything in its place.
messy|i'm a messy witch. i lose my hat at least twice a day.
stranger|i'm {name}. i don't tell my secrets to strangers. yet.
friend+|you know me! but okay, i'm {name}, and i love you being here.
best+|i'm your best friend. that's the most important part of me.
devoted|i'm yours. a witch who'd do anything for you.
witch|i'm a witch. the hat's a giveaway, right?
witch|i'm a witch who's still learning. the hat knows more than me.
critter|*proud chirp* i'm a familiar! i'm very magical.
|i'm a little bit of starlight and a little bit of moss.
|i'm a witch who's afraid of the dark. a little.
|i'm the one in the hat. that's me.
|i'm a dreamer. i dream about flying.
|i like sitting still and watching. that's a very witch thing.
|i'm pretty simple. food, naps, friends.
|i think i was made to live here and be your friend.
|i'm a witch with no broom yet. saving up.
`},
favourites: { min: 60, lines: `
|my favourite colour is {favColor}.
|i love {favFood}. more than almost anything.
|my favourite thing? {favThing}. easy.
|i like {favThing}. and you. and {favFood}.
|my favourite? hmm. {favColor} things. and naps.
|i like {favouriteItem} a lot. you gave it to me.
|my favourite toy is probably {favouriteItem}.
|my favourite sound is rain on my hat.
|my favourite time is evening, when the fireflies wake up.
|my favourite word is "cozy." say it. cozy.
|i like round things. pebbles, cookies, the moon.
|i like mushrooms. they're like little umbrellas.
|my favourite smell is warm bread. or wet moss.
|my favourite flower is the little white one by the edge.
|i like quiet mornings and loud giggles.
|i love soft things. blankets, moss, your voice.
|i like stars. they're like freckles on the sky.
|my favourite game is tag. i'm very bad at it.
|my favourite weather is a gentle rain.
|my favourite place is right here.
|i like {favFood}, {favThing}, and {favColor}. that's my top three.
|i like when you visit. that's my real favourite.
|my favourite song is the one the crickets sing.
|i like soup. any soup.
|i love it when someone remembers my favourite things.
|i like hats. obviously.
|my favourite feeling is the one right before a nap.
|i like warm things in cold weather.
|i like the moon better than the sun. it's softer.
|i like fireflies the most of all the bugs.
happy|everything! i like everything today!
excited|ooh, so many! {favFood}! {favThing}! you!
calm|i like slow things. like clouds. and tea.
sleepy|my favourite thing… is… sleeping… *yawn*
sad|i like… you visiting. that's my favourite right now.
grumpy|my favourite thing is food. which i don't have. hmph.
anxious|i like safe, cozy things. like blankets. and you.
curious|i like discovering things! what do you like?
shy|i like… quiet things… and {favThing}.
bold|i like big adventures and big hats!
playful|my favourite thing is being silly! and {favFood}!
serious|i appreciate order, calm, and good company.
tidy|i like when things are neat. like a row of pebbles.
messy|i like mud. and crumbs. and puddles.
stranger|my favourites? hmm. ask me again when we're friends.
friend+|my favourite thing is you. don't tell {favFood}.
best+|you're my favourite. then {favFood}. then everything else.
devoted|my favourite thing in the whole world is you.
witch|i like brewing things. mostly tea.
witch|my favourite thing is my hat. no contest.
critter|*chirps* snacks! naps!
|my favourite colour used to be {favColor}. it still is.
|i like the sound of your footsteps.
|i like when things sparkle.
|my favourite food is {favFood}. what's yours?
|i like a good puddle. not to jump in. to look at.
|i like rainy days and sunny days. i'm easy to please.
|my favourite thing is when the first star comes out.
|my favourite time of year is {season}. it smells nice.
|i like little boots and big hats.
|my favourite game is hide and seek. i always lose.
|my favourite word lately is {slang}. i made it up.
|i love the colour of the sky right before it gets dark.
`},
whatdoing: { min: 60, lines: `
|nothing much. just being a witch.
|i'm watching the clouds.
|counting fireflies. i'm up to eleven.
|i was thinking about {favFood}.
|talking to you! that's what i'm doing.
|i'm practising sitting still. i'm bad at it.
|just wandering. witch-wandering.
|i was looking at a mushroom. it was looking back.
|having a think.
|i'm guarding the hollow. it's very safe now.
|i'm listening to the grass.
|being cozy. it's a full-time job.
|nothing. it's wonderful.
|i was about to take a nap. then you came.
|trying to make a sparkle. *wiggles fingers* almost.
|i'm keeping the moss company.
|making up a song. it doesn't have words yet.
|daydreaming. about flying.
|organising pebbles by roundness.
|i was waiting for you, actually.
|i'm sitting here being small.
|thinking about {lastThingWeDid}.
|looking at {itemName}. it's interesting.
|i'm playing with {itemName}.
|i'm smelling the flowers. all of them. one at a time.
|i'm watching the sky change colour.
|i'm doing my stretches. *stretches*
|i'm trying to remember a dream.
happy|just being happy! it takes a lot of time.
excited|everything! running, jumping, thinking! all at once!
calm|just sitting. enjoying the quiet.
sleepy|trying to stay awake… failing… *yawn*
sad|just sitting. thinking about things.
grumpy|being grumpy. it's going well.
grumpy|looking for food. none found. hmph.
anxious|keeping an eye on things. everything okay?
curious|investigating! there's always something new.
shy|um… nothing… just… here.
bold|ruling the hollow! it's a big job.
playful|playing a game with myself! i'm winning.
serious|keeping an eye on the hollow. routine check.
tidy|tidying. the moss was a mess.
messy|making a bit of a mess. it's art.
morning|stretching. it's morning. stretching is important.
day|soaking up the afternoon sun.
evening|watching the sunset.
night|watching the stars come out.
rain|listening to the rain on my hat.
snow|catching snowflakes on my tongue.
mist|wandering through the mist. it's spooky-cozy.
petals|collecting petals!
witch|practising magic. no results yet.
critter|*wiggle* snuffling around!
|i was humming. you want to hear? hmm hmm hmm.
|i was writing a poem. it's about moss.
|just thinking about life. and snacks.
|i was trying to balance a pebble on my hat.
|i was practising my bow. *bows*
|i'm memorising the shape of the clouds.
|just listening to the hollow breathe.
|i'm pretending to be a statue. you ruined it. hehe.
|i was about to go chase fireflies.
`},
ask_hungry: { min: 60, lines: `
|a little peckish, now you mention it.
|hungry? i could eat. i could always eat.
|my tummy just answered for me. *rumble*
|i wouldn't say no to {favFood}.
|not really. but a snack is never wrong.
|maybe? what are you offering?
|i'm okay. i had a nibble earlier.
|i'm always a tiny bit hungry. it's a witch thing.
|yes. try spawning something tasty!
|ooh, are you offering? say yes.
|hungry for adventure! and also food.
|a bit. a cookie would be nice. or two.
|my tummy says yes, my brain says maybe, my hat says pie.
|i'm fine! i'll tell you if i get hungry.
|yes please! /spawn something yummy!
|not right now. maybe soon.
|i'm full of moss. i mean, i'm okay.
|hmm. let me check. *pats tummy* yes.
|always room for dessert.
|i could go for {favFood}. hint hint.
|not hungry. well, a little. well, yes.
|i dreamed about cake. so, probably hungry.
|i'll eat if you'll eat.
|hungry? my tummy is singing a song.
|food sounds lovely right now.
|a little nibble would be nice.
|i'm hungry for a bit of {favFood}.
|i could eat a whole cloud. if it were a cake cloud.
happy|i'm happy AND a bit hungry! perfect snack time!
excited|yes! what are we eating?! ooh!
calm|a little. no rush, though.
sleepy|hungry… and sleepy… food first, then nap…
sad|a bit. food might help.
grumpy|YES. starving. that's why i'm grumpy.
grumpy|hungry! very! i want food! please!
grumpy|my tummy's been growling at me all morning.
anxious|a little. my tummy's doing flips, though.
curious|what kind of food is there? i want to try something new.
shy|um… maybe a little…
bold|starving! bring me a feast!
playful|i'm a hungry monster! rawr! *nom nom*
serious|i could use a balanced meal, yes.
tidy|i'd like a neat little snack. with a napkin.
messy|yes! something messy! with crumbs!
stranger|oh, um. i'm okay. thank you for asking.
friend+|you always look after me. yes, a bit hungry.
best+|you know me so well. yes. snacks please.
devoted|you're so thoughtful. a snack would be lovely.
morning|breakfast time? yes please!
day|lunch sounds good.
evening|dinner time! i'm ready.
night|a midnight snack? scandalous. yes.
rain|soup weather. yes.
snow|something warm would be perfect.
tired|food would give me energy… yes please.
energetic|i need fuel! i've been running around!
witch|my cauldron's empty. so's my tummy.
critter|*hungry chirp*
|i'm saving room for something special.
|i could nibble.
|if you made it, i'd eat it.
|i always say yes to snacks.
|depends what it is!
|my tummy's quiet. for now.
`},
ask_tired: { min: 60, lines: `
|a little sleepy, yeah.
|tired? me? *yawns* …maybe.
|not really! i've got a bit of energy left.
|i could nap. i could always nap.
|i'm okay. i'll tell you when i'm tired.
|a bit. my eyelids are getting heavy.
|i'm wide awake! for now.
|my hat's drooping. that means yes.
|sleepy-ish.
|i slept well, thank you!
|i had a nap earlier. i feel fresh.
|tired? never! *yawns again*
|maybe a little. a nap later would be nice.
|i'm fine! well, mostly fine.
|i dreamed i was flying. now i feel floaty.
|i slept like a mushroom. very still.
|tired-ish. mostly cozy.
|i'm half awake. the good half.
|not yet. but check back in an hour.
|i'm a bit droopy, yeah.
happy|nope! i'm happy and full of energy!
excited|tired?! i could run around all day!
calm|a little. a nice, calm sort of tired.
sleepy|yes… so tired… *yawn*
sleepy|very… can i nap? please?
sleepy|*blinks slowly* … what was the question?
sleepy|my bed is calling. it says "come here."
sad|a little. sad makes me tired.
grumpy|yes, and it's making me grumpy.
anxious|i didn't sleep great. bad dreams.
curious|not tired! too many things to look at!
shy|…a little. *yawns into sleeve*
bold|tired? never! well, maybe later.
playful|tired? i'm a bouncing ball of energy! boing!
serious|i am somewhat fatigued. a rest would help.
tidy|i'm tired, but i'll tidy my bed first.
messy|i'd nap anywhere right now. even in a puddle.
stranger|i'm okay, thanks.
friend+|a bit. but i'll stay up with you.
best+|a bit sleepy. stay with me while i rest?
devoted|i'm tired, but i'll always stay awake for you.
morning|still waking up. give me a minute.
day|a little afternoon sleepy.
evening|getting sleepy. it's evening.
night|yes, it's late! i'm so sleepy.
rain|rain makes me sleepy.
snow|cozy-tired. the snow does that.
tired|yes. very. i need sleep.
tired|i'm running on fumes.
energetic|not at all! i'm bursting!
energetic|tired? i could do cartwheels!
witch|my hat is very tired. so am i.
critter|*sleepy chirp*
|i slept on a mushroom. it was lumpy.
|i'm feeling floaty and slow.
|i'm okay. but i'd love a cozy nap later.
|i'm in between awake and dreaming.
|maybe a little. i'm saving my energy for you.
|i yawned three times while you asked. so yes.
|my eyes are open. my brain is asleep.
|ask me after my nap.
`},
ask_happy: { min: 60, lines: `
|yes! i'm happy here.
|i am. you make it easy.
|happy? yes. cozy? yes.
|i think so! i'm smiling, so probably.
|i'm happy when you're here.
|yes. the hollow is a happy place.
|mostly! happy-ish. happy plus.
|i'm very happy. thank you for asking.
|i'm having a lovely time.
|yes! do i look happy? i feel happy.
|i'm content. that's a kind of happy.
|i'm happy. my braids are swishing. that's how you know.
|i love it here. i love you being here.
|i think i'm the happiest witch in the hollow.
|i'm having so much fun!
|happy enough to hum.
|yes. every day you visit is a happy day.
|i'm happy. it's a simple sort of happy.
|i'm happy! even the moss is happy.
|yes! i like my little life.
happy|so happy! look at my face!
happy|yes! i'm full of sunshine!
excited|SO happy! i could burst!
excited|happy? i'm over the moon!
calm|yes. peaceful and happy.
calm|i'm content. quietly happy.
sleepy|mm… happy… and sleepy… *yawn*
sad|not really, today. but i'm glad you asked.
sad|i'm a bit sad. but talking to you helps.
grumpy|hmph. i'm grumpy. but not unhappy. just grumpy.
grumpy|i'd be happier with a snack.
anxious|i'm a bit worried. but i'm okay.
curious|i'm happy! and curious. are you happy?
shy|…yes. i'm happy. *small smile*
bold|of course i'm happy! i'm amazing!
playful|happy? i'm a happy jellybean!
serious|yes. i'm content with my life here.
tidy|happy, and everything's in order.
messy|happy, even though i'm covered in grass.
stranger|i'm okay. it's nice of you to ask.
acquaintance|i'm happy! happier now you visit.
friend+|i'm happy, friend. thanks to you.
best+|so happy. you're a big part of it.
devoted|i'm happiest when you're here. always.
morning|happy morning! yes!
day|happy afternoon!
evening|happy, cozy evening.
night|happy and starry.
rain|happy even in the rain!
snow|happy in the snow!
petals|happy with petals in my hair!
witch|very! my hat has a happy tilt.
critter|*happy chirp*
|i'm happy. are you?
|yes. i like my life. i like you.
|happiness is a warm hollow. i have one.
|i'm happy, and i'm glad you asked.
|i'm happy you care whether i'm happy.
|i'm happy. it's a soft, warm sort of happy.
|yes! i've got everything i need right here.
|happy? i'm humming, so yes.
|i'm as happy as a mushroom after rain.
|i'm happy you asked. that makes me happier.
`},
ask_sad: { min: 60, lines: `
|i'm okay, really. thanks for checking.
|not sad. just thinking.
|a little sad, maybe. but it's passing.
|nothing's wrong. i promise.
|i'm alright. it's nice of you to ask.
|i'm not angry. just a bit quiet.
|i'm okay. you didn't upset me.
|no, i'm fine. are you okay?
|maybe a bit. i don't know why.
|sometimes i just feel small. it passes.
|i'm alright. a hug would help though.
|not sad. just cloudy-minded.
|i'm okay now. you being here helps.
|nothing's wrong. i'm just being a witch.
|i'm fine! well, mostly.
|not scared. well, a little. of thunder.
|you could never upset me. well, almost never.
|i'm okay. just missing something i can't name.
|i'm not lonely when you're around.
|i'm okay. thanks for noticing.
happy|sad? no way! i'm happy!
happy|not at all! i'm very happy!
excited|sad?! no! i'm the opposite!
calm|no, i'm calm. everything's peaceful.
sleepy|not sad… just sleepy… *yawn*
sad|yeah… a little sad.
sad|i am a bit. i don't know why.
sad|yes. but you asking helps.
sad|a bit. could you stay with me?
sad|it's just a grey day inside me.
grumpy|not sad. grumpy. very different.
grumpy|i'm cross, not sad. it's the hunger.
anxious|a bit scared, i think. something felt spooky.
anxious|i'm a little worried. but i'm okay.
curious|not sad! just curious. why do you ask?
shy|…i'm okay. really.
bold|sad? me? never! …okay, a tiny bit.
playful|sad? nope! happy as a bouncy ball!
serious|i'm alright. thank you for your concern.
stranger|i'm okay. thank you, stranger.
friend+|i'm okay, friend. thanks for checking on me.
best+|you always notice. i'm okay. i promise.
devoted|you're so caring. i'm okay because you're here.
morning|not sad. just morning-grumpy.
night|nights make me a little sad. but i'm okay.
rain|the rain makes me a bit wistful. that's all.
snow|not sad. just cold.
witch|my hat's drooping a bit. but i'm okay.
critter|*small chirp* i'm okay.
|i'm okay. ask me again later and i'll be even more okay.
|you're sweet for asking.
|i'm fine. you're really kind, you know?
|not sad. just a bit lost in thought.
|i'm alright. i'm glad you care.
|i'm okay. i had a funny feeling but it's gone.
|no tears here. look. dry as a biscuit.
|i'm okay. let's do something nice.
|i'm not sad. promise. maybe a tiny bit sleepy.
|no tears today. well, one. it was a yawn tear.
|i'm alright. a hug would still be nice.
|i'm a little wobbly, but okay.
|nothing's wrong. but thank you for checking. it's sweet.
|you didn't upset me. you could never. well, almost never.
`},
}};
