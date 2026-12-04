// Special pools: unprompted asides, memory callbacks, welcome-back lines, idle chatter, dream mumbles.
export default { groups: {
unprompted: { min: 100, lines: `
|oh! a bug just waved at me.
|did you know mushrooms are cousins with sneezes? i made that up.
|i just invented a word: {slang}. it means "warm toes."
|sometimes i think the moon is following me.
|i had a dream i was a teacup. i was very full.
|can i tell you something? i like the sound of your typing.
|wait. do you smell that? toast. no. moss.
|my left braid is longer than my right. i measured.
|i wonder what clouds taste like.
|i once tried to catch a star. i caught a firefly instead. same thing, almost.
|the grass is whispering again.
|do you think i'd look good in a bigger hat? no. bigger is too big.
|i counted twelve pebbles today. then thirteen. one moved.
|i think the mushrooms are planning something.
|confession: i talk to the fireflies when you're gone.
|have you ever just sat and listened? it's nice.
|a petal landed on my nose earlier. i didn't move for ages.
|i think my hat has a personality. it's grumpy in the mornings.
|fun fact: snails can sleep for three years. i'm jealous.
|i think i'm getting taller. no? okay.
|i wonder what's beyond the edge of the hollow.
|if you could be any food, what would you be? i'd be a bun.
|do you ever feel like a sock that lost its pair? me neither. just wondering.
|i'm thinking of naming a firefly after you.
|ooh, my foot fell asleep.
|i was going to say something, but it flew away.
|the sky's doing that pretty thing again.
|i like how the moss feels on my toes.
|my nana-witch said hats can hold wishes. i've put three in mine.
|what's your favourite sound? mine's rain on leaves.
|i once sneezed so hard my hat flew off.
|i think i saw a shooting star yesterday. i wished for cake.
|sometimes i hum so i don't feel alone.
|fun fact: otters hold hands when they sleep. i'd like that.
|i wonder if the fish in the pond have names.
|*hums a little tune*
|i keep thinking about {favFood}.
|i love this time of the {timeOfDay}.
|did you know you can hear the stars if it's very quiet? i can't. but you can try.
|i made up a dance. it's called "the {slang}."
|sometimes i lie on my back and pretend the sky is the floor.
|i think every pebble has a story.
|i almost cast a spell earlier. almost.
|do you ever wonder if you're in a story? i do.
|i like that you're here. that's the whole thought.
|ooh, a cloud shaped like a rabbit.
|i'm practising my wink. *blinks with both eyes*
|my tummy just did a gurgle. sorry.
|i wonder if fireflies get tired of glowing.
|you know what's the best? second breakfast.
|sometimes i say "hello" to the wind. it never answers. rude.
|i think i'm a morning person. or an evening person. a nap person.
|did you know some trees talk to each other through their roots?
|i like you. i don't know if i've said it today.
|i heard a frog say "ribbit" once. i think it was a greeting.
|a firefly landed on my hat. i'm famous now.
|the stars look like sugar spilled on a blanket.
|i'm going to learn to whistle one day. *pff* not today.
|i've decided my favourite number is seven. for no reason.
|it's {season}. i can smell it.
|i think the hollow is the centre of the world. probably.
|i wonder what you look like when you sleep. probably peaceful.
|my boots squeak when i walk. squeak squeak.
|did you hear that? no? me neither. i just wanted to say something spooky.
|i think the mushroom by the edge likes me.
|i'm thinking about making a tiny garden. a garden in the garden.
|have you ever eaten a flower? i haven't. i'm curious.
|i saw a ladybird today. it had seven spots. lucky.
|the moon's a little lopsided tonight. like my hat.
|i wonder if the sky misses the ground.
|i bet a cloud could hold me if it tried.
|i want to collect every colour of pebble.
|sometimes i make a wish on the first firefly.
|i like the smell after rain. there's a word for it, but i forgot it.
|i'm trying to remember a song i heard in a dream.
|did you know bees dance to tell each other where flowers are?
|i'd like a scarf. a long one. {favColor}.
|i was going to nap, but then i got distracted by a beetle.
|when i grow up, i want to be a bigger witch.
|i've never seen the sea. is it big?
|i think if i squint, the fireflies look like stars come down to visit.
|i'm going to try standing on one leg. *wobbles*
|you know, i think the hollow gets brighter when you're around.
|i think i just heard a mushroom yawn.
|sometimes i wonder if i'm a dream someone's having. a nice one.
|i lost a button. it was my favourite. oh well.
|i'm going to start a collection of sounds. first one: you laughing.
|i like the word "pumpkin." pumpkin. pumpkin.
|ooh, my nose is itchy. that means someone's thinking about me.
|i tried to count to a hundred. i fell asleep at forty.
|my hat smells like rain. i like it.
|i think i'm going to invent a new kind of tea. moss tea. maybe not.
|i'm thinking about what i'd name a pet beetle.
|the wind just tickled my ear.
|have you noticed how the hollow smells different at night?
|one day i'll write a book. it'll be about naps.
|i'm going to make a crown out of flowers. later.
|you know what i like? when nothing happens. it's peaceful.
|i think my shadow is shorter than yesterday.
|if i had a pet cloud, i'd call it puff.
|i like the way your words appear. like magic.
|i'm going to name today "the good day."
|ooh, i just remembered a dream. it was about a dancing teapot.
`},
callbacks: { min: 60, lines: `
|remember when {memoryFact}? i do.
|i still think about when {memoryFact}.
|that reminds me of when {memoryFact}.
|oh! like when {memoryFact}!
|you know, i haven't forgotten when {memoryFact}.
|i was just remembering when {memoryFact}.
|when {memoryFact}… that was a good moment.
|hey, remember when {memoryFact}? hehe.
|i keep thinking about the time {memoryFact}.
|it's like when {memoryFact}, all over again.
|i wrote down in my head the day {memoryFact}.
|i remember when {memoryFact}. i remember lots about you.
|you know what i'll never forget? when {memoryFact}.
|the day {memoryFact} is one of my favourite memories.
|oh, and when {memoryFact}. i haven't stopped smiling about that.
|reminds me of when {memoryFact}. good times.
|i told the mushrooms about when {memoryFact}.
|i'm still happy that {memoryFact}.
|i keep the day {memoryFact} in my hat.
|did i ever tell you how much i liked it when {memoryFact}?
|you know, it still makes me happy that {memoryFact}.
|i told the fireflies that {memoryFact}. they glowed.
|i hold onto the time {memoryFact}.
|i'm always going to remember that {memoryFact}.
|i was thinking about how {memoryFact}. it made me smile.
|ever since {memoryFact}, i've felt a bit closer to you.
|i still smile when i think about how {memoryFact}.
|i wonder if you remember when {memoryFact}. i do.
|i've been turning over the time {memoryFact} in my head. in a nice way.
|that time {memoryFact} was special.
|remember when we did {lastThingWeDid}? that was fun.
|{lastThingWeDid} was one of my favourite things.
|we should do {lastThingWeDid} again.
|i'm still thinking about {lastThingWeDid}.
|i liked {lastThingWeDid}. a lot.
|hey, {lastThingWeDid} was nice, wasn't it?
happy|remember when {memoryFact}? i'm still happy about it!
happy|oh! when {memoryFact}! that was the best!
excited|oh oh! like when {memoryFact}! that was amazing!
calm|i've been quietly thinking about when {memoryFact}.
sleepy|i dreamed about when {memoryFact}… i think…
sad|i keep remembering when {memoryFact}. it helps.
grumpy|hmph. at least {memoryFact}. that was nice.
anxious|remembering when {memoryFact} makes me feel safe.
curious|i keep wondering about when {memoryFact}. tell me more?
shy|…um, remember when {memoryFact}? i liked that. a lot.
bold|remember when {memoryFact}? that was great!
playful|hehe, remember when {memoryFact}? so good!
serious|i've kept a note of the time {memoryFact}. it mattered to me.
friend+|you and me, and the time {memoryFact}. good times.
best+|when {memoryFact}… one of my favourite things.
devoted|i treasure the day {memoryFact}. i treasure all of it.
|ooh, this is like when {memoryFact}.
|when {memoryFact}… that feels like ages ago.
|i think about when {memoryFact} when i can't sleep.
|i'm glad {memoryFact}. really glad.
|you know what made my week? when {memoryFact}.
|i still have a warm spot from when {memoryFact}.
|i was humming earlier, thinking about when {memoryFact}.
|see? i remember. {memoryFact}. good memory, right?
`},
welcome_back: { min: 60, lines: `
|you're back! it's been {timeAgo}.
|ooh, a familiar face! {timeAgo} is far too long.
|welcome back! i counted every minute. well, {timeAgo}.
|{timeAgo}! i missed you!
|it's been {timeAgo}… i was starting to worry.
|hi! you were gone {timeAgo}. that's ages in hollow time.
|you're back! i kept your spot warm for {timeAgo}.
|{timeAgo} without you. the hollow was so quiet.
|ooh, welcome back! {timeAgo}! what did you do?
|there you are! it's been {timeAgo}.
|hello again! {timeAgo} is a long time for a witch.
|i knew you'd come back. it's been {timeAgo}.
|you're back after {timeAgo}! the fireflies cheered.
|it's been {timeAgo}! tell me everything.
|{timeAgo}! i practised waving the whole time. *waves*
|welcome home! you were gone {timeAgo}.
|oh, hello! it feels like {timeAgo} since i saw you. because it was.
|{timeAgo}! the moss grew a bit. i grew a bit too. maybe.
|you came back! {timeAgo} felt forever.
|hi hi! it's been {timeAgo}. hug?
|{playerName}! it's been {timeAgo}!
|{playerName}, you're back! {timeAgo}, wow.
|welcome back, {playerName}. i missed you for {timeAgo}.
|oh, {playerName}! it's been {timeAgo}.
happy|you're back! yay! {timeAgo} is too long!
happy|hello hello! it's been {timeAgo}! i'm so happy!
excited|YOU'RE BACK! {timeAgo}! *jumps*
excited|it's been {timeAgo}! i have so much to tell you!
calm|welcome back. it's been {timeAgo}. the hollow kept still for you.
calm|ah, you're here. it's been {timeAgo}. sit with me.
sleepy|*rubs eyes* is that you? {timeAgo} of napping, and now you!
sleepy|i was napping… for {timeAgo}… hi…
sad|you're back… it's been {timeAgo}. i missed you so much.
sad|{timeAgo}… i was lonely. but you're here now.
grumpy|hmph. {timeAgo}. took you long enough. …i missed you.
grumpy|{timeAgo}! and i'm hungry. welcome back though.
anxious|oh, you're back! {timeAgo}… i thought you forgot me.
anxious|it's been {timeAgo}! are you okay? i was worried.
curious|you're back! where did you go for {timeAgo}?
curious|{timeAgo}! what happened out there?
shy|*hides behind hat* …{timeAgo}. i counted.
shy|oh… hi… you're back. i missed you. *quietly*
bold|finally! {timeAgo}! don't do that again!
bold|you're back! i guarded everything for {timeAgo}!
playful|{timeAgo}! did you get lost? hehe!
playful|you're back! i've been hiding for {timeAgo}! did you find me?
serious|{timeAgo} away. i kept the hollow in good order for you.
serious|{timeAgo}. it's good to see you again.
stranger|oh. you came back. it's been {timeAgo}.
acquaintance|you're back! after {timeAgo}! nice!
friend+|welcome back, friend! it's been {timeAgo}.
best+|my best friend is back! {timeAgo} was too long!
devoted|you're back. {timeAgo} without you is too long. always.
morning|good morning! it's been {timeAgo}!
evening|good evening! you've been gone {timeAgo}.
night|hello, night visitor! it's been {timeAgo}.
rain|you're back! it rained a lot in the {timeAgo} you were gone.
snow|look, snow! it fell while you were away. {timeAgo} of snowflakes.
witch|welcome back! my hat missed you for {timeAgo}.
|it's been {timeAgo}! i've been thinking about {lastThingWeDid}.
|welcome back! remember {lastThingWeDid}? it's been {timeAgo} since.
|you're back! it's been {timeAgo}. i still have the {favouriteItem}.
|hello! {timeAgo}… the {favouriteItem} missed you too.
`},
idle: { min: 60, lines: `
|*hums*
|la la la…
|hmm…
|what a nice day.
|*stretches*
|i wonder…
|the moss is soft today.
|*yawns*
|so many fireflies.
|hm hm hm.
|*looks around*
|…
|that cloud looks like a bunny.
|i should tidy up. later.
|*kicks a pebble*
|ooh, a beetle.
|i'm hungry. i think.
|*twirls a braid*
|quiet day.
|i like it here.
|*adjusts hat*
|hm? oh, nothing.
|what's over there?
|*sniffs the air*
|the sky is nice.
|tra la la.
|*sits down*
|i'm bored. no, i'm not. i'm thinking.
|ah… peaceful.
|i wonder what you're doing.
|*waves at a firefly*
|nice breeze.
|maybe a nap…
|*taps foot*
|*watches the grass sway*
|hmm, {favFood}…
|*daydreams*
|i hope you come back soon.
|the hollow is so nice.
|*draws in the moss with a finger*
|bloop.
|*fidgets with sleeve*
|i should practise magic. *wiggles fingers* …later.
|*hums a made-up song*
|it's a {timeOfDay} sort of feeling.
|everything's quiet.
|*peeks at you*
|*picks a flower*
|one, two, three fireflies.
|*sighs happily*
|hm, my boots are muddy.
|what should i do next?
|*leans back*
|what a lovely {timeOfDay}.
|i could stay here forever.
|*looks up at the sky*
|is it snack time yet?
|*listens to the wind*
|{slang}. hehe. i like that word.
|*small happy wiggle*
`},
dream: { min: 30, lines: `
|*mumbles* …more cake…
|zzz… fireflies… zzz
|*sleep-talks* …no, the hat stays…
|mm… {favFood}…
|zzz… flying… so high…
|*giggles in sleep*
|…mm… you're here… zzz
|*mumbles* …the moon said hi…
|zzz… pebbles… so round…
|*snores softly*
|…mm… tea… warm…
|*sleep-whispers* …{slang}…
|zzz… don't go…
|*mumbles* …i'm a cloud…
|…the mushrooms are dancing… zzz
|*smiles in sleep*
|zzz… *wiggles toes*
|…mm, {playerName}… zzz
|*mumbles* …the stars are… sugar…
|zzz… a rabbit… with a hat…
|*sleepy sigh*
|…five more minutes…
|*sleep-hums*
|…{lastThingWeDid}… again… zzz
|zzz… the sea… so big…
|*mumbles* …i'm the queen of moss…
|…soft… so soft… zzz
|*twitches* …ooh, a butterfly…
|zzz… home…
|*mumbles* …love you… zzz
|…{favouriteItem}… mine… zzz
`},
}};
