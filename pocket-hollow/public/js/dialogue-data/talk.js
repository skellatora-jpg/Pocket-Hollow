// Conversation topics.
export default { groups: {
my_day: { min: 60, lines: `
|ooh, tell me more about your day!
|that sounds like a big day.
|how did it make you feel?
|i want to hear everything.
|that sounds like a lot! are you okay?
|you did all that? wow.
|what was the best part?
|and then what happened?
|i'm proud of you for getting through it.
|my day was mostly moss. yours sounds more exciting.
|did anything funny happen?
|did you eat something nice at least?
|that sounds like a story worth telling.
|i wish i could have been there.
|{placeMentioned}? what's it like there?
|i've never been to a {placeMentioned}. is it nice?
|you went to {placeMentioned}? ooh. tell me about it.
|days are funny. some go fast, some go slow.
|i love hearing about the outside world.
|that's so interesting. people do so many things.
|i bet you were brilliant.
|you've had a full day, huh?
|sounds like you need a rest now.
|tomorrow will be even better. i can tell.
|i'd give your day a gold star.
|what would make the rest of today nice?
|i spent my day waiting for you. so this is the best part.
|you're very busy. i'm impressed.
|days like that need a cozy ending.
|thank you for telling me about it.
happy|that sounds wonderful!
happy|yay! a good day!
excited|ooh! and then?! tell me more!
calm|that sounds like a good, steady day.
sleepy|mm… tell me… *yawn* i'm listening…
sad|i hope your day was better than mine.
grumpy|hmph. sounds like a day. mine was hungrier.
anxious|was it okay? nothing bad happened?
curious|ooh, what's that like? i want to know every detail.
curious|wait, what's a {placeMentioned} like inside?
shy|…that sounds nice. thank you for telling me.
bold|sounds like you were awesome!
playful|sounds like an adventure! did you fight a dragon?
serious|that sounds productive. well done.
tidy|it sounds like you got a lot sorted.
messy|sounds like a busy, messy day. the best kind.
stranger|oh, you're telling me about your day? that's nice.
friend+|i love when you tell me about your day.
best+|i always want to hear about your day. every day.
devoted|your days are my favourite stories.
|{playerName}, you've had a day!
morning|your day's only just started!
day|still more day to go! what's next?
evening|sounds like it's time for a cozy evening now.
night|and now it's night. time to rest.
rain|was it rainy where you were too?
witch|if i could, i'd send you a little luck spell for tomorrow.
|sounds like you deserve a treat.
|i'll remember that you told me.
|whatever happened, you're here now. that's nice.
|you're a hard worker.
`},
joke: { min: 60, lines: `
|why did the mushroom go to the party? because he was a fungi!
|what do you call a sleeping witch? a snore-ceress.
|why don't eggs tell jokes? they'd crack up.
|what's a cloud's favourite snack? rain-bows of cereal. no. hm. let me try again.
|what do you call a bear with no teeth? a gummy bear!
|why did the cookie go to the doctor? it was feeling crummy.
|what kind of tree fits in your hand? a palm tree!
|why are owls so clever? they're wise-guys. wise-owls. hoo.
|what did the moon say to the star? "you're too bright to be up this late."
|what do you call a frog that's illegally parked? toad! hehe.
|why did the scarecrow win an award? he was outstanding in his field.
|what do you call cheese that isn't yours? nacho cheese!
|why don't skeletons fight? they don't have the guts. not too spooky?
|what did the ocean say to the beach? nothing. it just waved.
|why did the bicycle fall over? it was two-tired. like me.
|what do you call a sleepy dinosaur? a dino-snore.
|what's orange and sounds like a parrot? a carrot!
|what did one hat say to the other? "you stay here, i'll go on ahead."
|why did the broom get a promotion? it swept the competition.
|what's a witch's favourite subject? spelling!
|what do you call a duck that gets all A's? a wise quacker.
|how do you make a tissue dance? put a little boogie in it! eww, sorry.
|why was the math book sad? it had too many problems.
|what do bees do when they get married? they go on a honeymoon.
|why did the teddy bear say no to dessert? it was already stuffed.
|what did the grape do when it got stepped on? it let out a little wine. a whine!
|what do you call a fish with no eyes? a fsh.
|what did the big flower say to the little flower? "hi, bud!"
|why can't you give elsa a balloon? she'll let it go. i don't know who elsa is. it's a joke i heard.
|what do you call a snowman in summer? a puddle.
|how does the moon cut his hair? eclipse it!
|what did the left eye say to the right eye? between you and me, something smells.
|why did the cow go to space? to see the moooon.
|what do you call a pile of kittens? a meow-ntain!
|why do bees have sticky hair? they use honeycombs!
|what kind of music do mummies like? wrap music.
|what did the tree say to autumn? "leaf me alone!"
|what's brown and sticky? a stick!
|what do you call a dog magician? a labracadabrador!
|knock knock. …who's there? …lettuce. lettuce who? lettuce in, it's cold out here!
|what kind of shoes do frogs wear? open-toad sandals.
|i was going to tell a joke about a pebble, but it's too rocky.
|i know a joke about a firefly. it's very bright.
|i'd tell you a joke about the moon, but it's not quite full yet.
happy|okay okay! why did the sun go to school? to get brighter! hehe!
excited|ooh ooh! what's yellow and goes buzz? a bee-nana! no wait. that's not it. still funny!
calm|here's a gentle one: what do you call a slow mushroom? a fun-guy who takes his time.
sleepy|why… did the pillow… *yawn*… go to bed? because… it was tired… zzz
sad|i'll try. what do you call a sad strawberry? a blueberry. …that one makes me sadder.
grumpy|fine. a joke. why are you asking a grumpy witch for jokes? that's the joke.
anxious|um, okay. what did the nervous ghost say? "i'm a bit… boo-zled." hehe.
curious|why do we laugh at jokes? that's not a joke. that's a question. okay, real joke: why did the chicken cross the hollow? to see me!
shy|…what do you call a shy pea? a tim-pea… *hides*
bold|i've got the best joke! why did the witch win the race? because she's the best! okay that's just true.
playful|what's a witch's favourite ride? a broom-broom! *laughs too hard*
serious|a joke. very well. why did the student eat his homework? the teacher said it was a piece of cake.
witch|what do witches put on their hair? scare spray!
witch|why did the witch stay home? she was feeling a little hex-hausted.
|what do you call a sleepy bull? a bull-dozer!
|why did the moon skip dinner? it was full!
|what do clouds wear under their clothes? thunderwear!
|why don't mushrooms ever get lonely? they're always in a fairy ring!
|what did the pebble say to the other pebble? nothing. pebbles can't talk. that's the joke.
`},
riddle: { min: 60, lines: `
|what has hands but can't clap? …a clock!
|i'm tall when i'm young and short when i'm old. what am i? …a candle!
|what has to be broken before you can use it? …an egg! like mine was.
|what goes up but never comes down? …your age!
|what has keys but can't open locks? …a piano!
|what has a head and a tail but no body? …a coin!
|what can you catch but not throw? …a cold!
|what gets wetter the more it dries? …a towel!
|what has many teeth but can't bite? …a comb!
|i follow you all day but disappear at night. what am i? …your shadow!
|what has an eye but cannot see? …a needle!
|what can travel around the world while staying in a corner? …a stamp!
|the more you take, the more you leave behind. what are they? …footsteps!
|what has words but never speaks? …a book!
|what kind of room has no doors or windows? …a mushroom! i love this one.
|what can fill a room but takes up no space? …light!
|what has a neck but no head? …a bottle!
|what runs but never walks? …a river!
|what is full of holes but still holds water? …a sponge!
|i have branches but no fruit, trunk or leaves. what am i? …a bank!
|what has one eye but can't see, and lives in the sky at night? …the moon? no. hm. i made that one up. it's a firefly!
|what goes up and down but doesn't move? …stairs!
|what belongs to you but other people use it more? …your name!
|what has legs but doesn't walk? …a table!
|what can you hold without touching? …a conversation!
|what has a bottom at the top? …your legs!
|what is so fragile that saying its name breaks it? …silence.
|i'm light as a feather, but even the strongest witch can't hold me for long. …breath!
|what comes once in a minute, twice in a moment, but never in a thousand years? …the letter m!
|what has four wheels and flies? …a garbage truck! eww. sorry.
|what kind of tree can you carry in your hand? …a palm!
|what has a ring but no finger? …a telephone!
|what has one head, one foot and four legs? …a bed!
|i'm round and soft and i come out at night, but i'm not the moon. …a sleepy witch!
|what can you break without touching it? …a promise.
|what gets bigger the more you take away? …a hole!
|where does today come before yesterday? …in the dictionary!
|what invention lets you look right through a wall? …a window!
|what starts with t, ends with t, and has t in it? …a teapot!
|what has a thumb and four fingers but isn't alive? …a glove!
happy|ooh, a fun one! what's always coming but never arrives? …tomorrow!
excited|ooh! ooh! what has a face and two hands but no arms or legs? …a clock!! i love clocks.
calm|here's a quiet one. what can run but never gets tired? …water.
sleepy|what… is soft… and helps you sleep… *yawn*… a pillow… hehe…
sad|what can you give away and still keep? …your heart. hm, that one's a bit sad.
grumpy|fine. what's grumpy and hungry and wears a hat? …me. that's the riddle.
anxious|okay… what's black and white and scary all over? …a nervous zebra. that's me right now.
curious|ooh, riddles! okay. what has roots nobody sees, and is taller than trees? …a mountain!
shy|…um, what has ears but can't hear? …corn. *shy giggle*
bold|riddle me this! what's the best witch in the hollow? …me! too easy?
playful|what goes "oooo"? …a cow with no lips! hehe!
serious|a classic: what is seen in the middle of march and april that can't be seen at the beginning or end of either month? …the letter r.
witch|what do you call a witch at the beach? …a sand-witch!
witch|what flies around all night but doesn't move? …a witch's hat on a hook!
critter|*chirps a riddle* … i don't think you speak chirp. it was about acorns.
|okay! what has to be fed but dies if you give it water? …fire!
|what has no beginning, end, or middle? …a doughnut!
|what can you keep after giving it to someone? …your word!
|what has many rings but no fingers? …a tree!
|what kind of band never plays music? …a rubber band!
|what goes through towns and over hills but never moves? …a road!
|what is always in front of you but can't be seen? …the future!
|what has one horn and gives milk? …a milk truck! hehe.
`},
story: { min: 60, lines: `
|once upon a time, there was a small witch who lost her hat. she found it on a sleeping cat. the end.
|once there was a firefly who was scared of the dark. so she made her own light. and that's why they glow.
|once, a mushroom wanted to be a tree. it grew and grew and became… a very tall mushroom. it was happy anyway.
|long ago, the moon came down to visit the hollow. it was too big, so it just peeked over the edge. that's why the sky is round here.
|there was once a pebble who wanted to see the sea. it rolled and rolled, and it's still rolling. it's very determined.
|once, a little cloud couldn't rain. so it snowed instead. everyone loved it.
|once upon a time, i ate a whole pie. the end. it's a short story. it's a good one though.
|there once was a witch with a crooked hat. everyone laughed. then the wind came and blew all the straight hats away. hers stayed.
|a bee and a beetle were best friends. the bee could fly. the beetle could too. they had no problems.
|once, the stars forgot how to twinkle. a little girl hummed at them, and they remembered.
|there was a sleepy dragon who only breathed warm air. he became the hollow's best heater.
|once, a snail wanted to win a race. he didn't. but he saw the most flowers. that's winning too.
|a long time ago, a witch planted a wish. it grew into a hollow. this hollow.
|there's a story about a girl who lived in a teacup. she was very small, and very warm.
|once, a lost button found a coat that needed it. they lived happily ever after.
|a little fox asked the moon for a lantern. the moon gave her fireflies. she still has them.
|once upon a time, there was you. you came to the hollow. and i was happy. that's my favourite story.
|there was once a lonely lighthouse. ships came, but they never stayed. then a seagull built a nest. now it's never lonely.
|once a raindrop wanted to see the world. it landed on a flower, then a bee, then a river, then the sea. busy raindrop.
|a long time ago, a giant sneezed and made all the clouds. that's what my nana-witch told me.
|once, an owl forgot how to say "hoo." so he said "who?" and everyone answered. he made lots of friends.
|there was once a witch who couldn't do magic. but she baked so well that everyone thought she could.
|a kitten once climbed to the top of the sky. it got scared, so the stars made a staircase. that's the milky way.
|once, a very small knight fought a very large bush. the bush won. but the knight was brave.
|once upon a time, there was a boot that wanted to dance. it found a matching boot. they danced forever.
|there was a little star who fell into the hollow. it's still here. it's me! no, it's not. i hatched.
|a long time ago, the mushrooms decided to hold a meeting. they're still meeting. very slow mushrooms.
|once, a girl gave her shadow a name. her shadow gave her a name back. it was the same name.
happy|ooh! once upon a time, everyone was happy and they had cake. the end! a happy story!
excited|okay! once there was a rocket made of cookies! it flew to the moon! and everyone ate it! the end!
calm|once, there was a quiet pond. a leaf landed on it. the ripples went out and out. and then it was still again.
sleepy|once… upon a time… there was… a… *yawn*… zzz… the end…
sad|once there was a little cloud who felt alone. then another cloud came. they made a rainbow together.
grumpy|once there was a grumpy witch. she was hungry. someone gave her a snack. she wasn't grumpy anymore. hint.
anxious|once, there was a scared mouse. a big shadow came. it was just a friendly cat… a vegetarian cat.
curious|once a witch wondered what was beyond the edge of the hollow. she's still wondering. that's me.
shy|um… once there was a shy flower. it only opened at night. the moon thought it was beautiful.
bold|once, a brave witch marched to the edge of the world and said "hello!" and the world said "hi!" true story.
playful|once upon a time, a pickle wanted to be a cucumber again. he could not. the end! hehe!
serious|there was once a wise tree that listened to everyone. it never spoke. everyone said it was the best advice they'd ever had.
night|once, the night was very dark. then the fireflies came out, one by one, and the hollow was beautiful.
rain|once the rain fell for a hundred days. the frogs had the best party ever.
snow|once a snowflake wanted to be unique. it was. they all are. so it relaxed.
witch|my nana-witch told me: a witch's hat holds every story she's ever heard. mine's nearly full.
critter|*chirps a long story* …it was about a nut. very dramatic.
|once upon a time, a small creature wanted a friend. so it waited. and one day, someone came. hi.
|there's a legend that if you hug a mushroom, it grows a little happier. i've tested it. it's true.
|once, a teacup cracked. so the witch filled it with flowers instead. now it's the prettiest cup.
|once, a whisper got lost. it's still floating around the hollow. listen. hear it?
|once, a teapot decided to go on holiday. it went to the kitchen table. it was very relaxing.
|there was once a moth who loved the moon. every night she flew towards it. she never reached it, but she saw the whole world.
|once, a boot lost its lace. a spider lent it some web. they've been friends ever since.
|a tiny dragon once tried to roar. it came out as a hiccup. everyone loved it anyway.
|once, a hedgehog wanted a hug. everyone was scared of the prickles. then a cactus came along. perfect match.
|once upon a time, the hollow was just a puddle. then moss moved in. then flowers. then me.
|there's a story about a cloud that forgot how to float. it sat on a hill until the wind came and gave it a push.
|once a little witch tried to fly on a broom. she flew one inch. she was very proud.
|a lighthouse once fell in love with a star. every night, it blinked at it. the star blinked back.
|once, a bear found a jar of honey. he shared it with a bee. the bee said, "that's mine." they laughed about it.
|there was a girl who could talk to plants. the plants mostly said "water please."
|once, the wind lost its whistle. a kettle lent it one. that's why kettles whistle.
|a turtle once raced a cloud. the cloud won. the turtle said, "i was enjoying the view."
`},
weather: { min: 60, lines: `
|it's {weather} today. i like it.
|look at the sky! {weather}.
|the weather's doing its thing. i'm doing mine.
|i think the weather is in a good mood today.
|weather is just the sky having feelings.
|i like all weather. except thunder. thunder is rude.
|what's the weather like where you are?
|i can smell the weather. it smells like moss.
|the clouds are drifting. very lazy clouds.
|it's a nice day for sitting.
|i wish i could keep a little cloud as a pet.
|the wind's whispering something. probably gossip.
clear|it's so clear! you can see every star at night.
clear|clear skies! good for drying my hat.
clear|not a cloud! very fancy.
clear|it's lovely and clear. i might sunbathe.
rain|it's raining! listen. drip drop drip.
rain|i love rain. it makes the moss so happy.
rain|rain on my hat sounds like tiny drums.
rain|the puddles are perfect for jumping.
rain|rainy days are for tea and stories.
rain|the rain makes everything smell like new.
snow|snow! everything's white and soft.
snow|look at the snowflakes! each one is different.
snow|my nose is cold. but the snow is pretty.
snow|i want to make a snow-witch.
snow|snow makes the hollow so quiet.
mist|it's misty. like the hollow is dreaming.
mist|the fog makes everything mysterious.
mist|i can barely see the edge. it's cozy, like a blanket.
mist|fog is just a cloud that came down to say hi.
petals|petals are falling! it's like the sky is sharing flowers.
petals|look, petals! i'm going to catch one.
petals|the petal-weather is my favourite.
petals|everything smells like flowers today.
morning|the morning air is so fresh.
day|the sun's warm on my hat.
evening|the sky's going pink and orange.
night|the night air is cool and calm.
happy|it's lovely weather! everything's lovely!
excited|weather! i love weather! all of it!
calm|the weather's gentle today. i like that.
sleepy|perfect weather for a nap…
sad|the weather matches my mood a bit.
grumpy|hmph. weather. it's there.
anxious|i hope it doesn't thunder…
curious|why does the weather change? i wonder about it a lot.
shy|it's nice weather… i think.
bold|i love weather! bring on the storm! …not really.
playful|let's dance in the weather!
serious|the weather is stable. good conditions.
witch|i tried a weather spell once. it made a very small cloud. it rained on my foot.
critter|*sniffs the air*
|{playerName}, is the weather nice out there?
|every kind of weather is a different kind of cozy.
|i'd like a rainbow. can you spawn a rainbow?
|i think the clouds are shaped like cats today.
|i like weather that makes you want a blanket.
|the clouds are moving slow today. lazy clouds.
|the air smells like it might change soon.
|weather's like a mood for the whole sky.
|i think the sky is showing off today.
`},
time: { min: 60, lines: `
|it's {timeOfDay} here.
|i don't really keep track of time. it's {timeOfDay}, i think.
|time? i measure it in naps.
|it's {timeOfDay}. a nice time.
|i think it's {timeOfDay}. the sky says so.
|time is funny in the hollow. it goes slow when you're not here.
|is it late? it feels like {timeOfDay}.
|i don't have a clock. i have fireflies.
|it's about time for a snack. that's always true.
|i tell time by the sky colour.
|whatever time it is, it's a good time to talk.
|it's now o'clock.
|i lose track of time when i'm daydreaming.
|time is just the sun walking around.
morning|it's morning! the sun's still yawning.
morning|morning! the best time for stretching.
morning|it's early. the dew's still sparkly.
morning|morning time. breakfast time?
day|it's afternoon. the sun's all the way up.
day|middle of the day. the best time for adventures.
day|it's daytime. very bright.
evening|it's evening. the fireflies are waking up.
evening|evening time. cozy time.
evening|the sun is going to bed soon.
night|it's night! the stars are out.
night|it's late. we should both be sleeping.
night|nighttime. the moon's keeping watch.
night|it's dark. but the fireflies make it nice.
happy|it's a happy time! all times are happy times!
excited|it's playtime! is it? it should be!
calm|it's a slow, nice sort of time.
sleepy|it's… nap time… probably…
sad|it's a quiet time.
grumpy|it's snack time. and i have no snack. hmph.
anxious|it's getting late… is that okay?
curious|what time is it for you? is it the same?
shy|i think it's {timeOfDay}…
bold|it's time for something amazing!
playful|it's half past a cookie!
serious|it's {timeOfDay}. as expected.
witch|witching hour is my favourite hour. i don't know when it is.
critter|*looks at the sky* chirp.
|{season} days are my favourite.
|it's {season}. i can feel it.
|time flies when you're having fun. it's flying now.
|it's the time when i'm happy you're here.
|time is soft in the hollow.
|it's later than it was before.
|i don't know the exact time, but i know it's a good one.
|we've been chatting for ages! or minutes. i can't tell.
|hm, the shadows say it's {timeOfDay}.
|i can't read clocks. i read moss. it says {timeOfDay}.
|a good time for tea. it's always a good time for tea.
|the sky's the clock here.
|time moves like honey here. slow and sweet.
|is it already {timeOfDay}? it snuck up on me.
|i keep time by my tummy. it says snack o'clock.
|the fireflies come out at the same time every night. they're very punctual.
|i don't wear a watch. i wear a hat.
|the shadows are getting long. that means something.
|whatever time it is, i'm glad you're here for it.
|it's {timeOfDay} in {season}. that's a cozy combination.
`},
music: { min: 60, lines: `
|i love music. especially the music box sound.
|do you hear the music? it's the hollow's song.
|music makes my braids bounce.
|i like slow, sleepy songs.
|i hum all the time. i don't know any real songs.
|the crickets play the best music at night.
|music is magic you can hear.
|what music do you like?
|i like songs with bells in them.
|i think the rain makes the best music.
|i'd love to learn an instrument. maybe a little harp.
|music makes the hollow feel alive.
|i like songs that make you sway.
|the fireflies dance to the music. look.
|i made up a song once. it was about soup.
|i think every place has its own song.
|music is like a hug for your ears.
|i like songs that sound like starlight.
|i could listen to music forever.
|i like humming. it makes my chest buzzy.
|music makes everything feel more important.
|my favourite instrument is the music box.
|do you play anything? i'd love to hear.
|i think songs remember things for us.
|when i'm sad, i hum. it helps.
|i like when the music gets quiet and then soft again.
|piano sounds like raindrops. i like that.
|a guitar? ooh. that's so cool.
|you play music? that's amazing.
|music is better when you share it.
happy|music! *dances* i love it!
happy|happy music is the best music!
excited|ooh! play something! let's dance!
excited|music! let's have a party!
calm|i like gentle music. like the wind.
calm|soft music is perfect right now.
sleepy|lullabies are my favourite… *yawn*
sleepy|music makes me sleepy… nice sleepy…
sad|sad songs are nice when you're sad.
sad|music helps me feel things.
grumpy|music? fine. as long as it's not loud.
anxious|soft music helps me calm down.
curious|how does music work? how do sounds become songs?
shy|i like humming quietly. when no one's listening.
bold|i'm going to be a famous singer one day!
playful|la la la! i'm a music witch!
serious|music is a beautiful art.
tidy|i like music with a neat rhythm.
messy|i like music that's all over the place!
stranger|music? hm. i like it. do you?
friend+|let's listen to music together sometime.
best+|our song is the one the crickets sing.
devoted|every song reminds me of you.
night|night music is the best. crickets and wind.
rain|the rain's playing a song right now. listen.
witch|my hat hums when it's happy.
critter|*chirps a little tune*
|i like the sound of the music box. it's like a memory.
|let's make our own song. you start.
|i'd play a tiny drum if i had one. tap tap tap.
|music makes the fireflies blink in time.
|my favourite part of a song is the quiet bit before it ends.
`},
dreams: { min: 60, lines: `
|i dream about flying a lot.
|last night i dreamed i was a cloud. it was very fluffy.
|i dreamed about {favFood}. i woke up hungry.
|do you dream? what about?
|i had a dream that the moon was made of cheese. it was.
|dreams are like little stories your brain tells you.
|i dreamed about you once. we were having a picnic.
|i dream in colours. mostly {favColor}.
|i had a dream that my hat could talk. it was very rude.
|dreams are where the magic goes at night.
|i once dreamed i was a giant. the hollow was tiny.
|i dream about the fireflies. they spell words.
|bad dreams? i have them sometimes. thunder dreams.
|i wish dreams came true. some of them.
|i dream about places i've never been.
|in my dreams, i can do real magic.
|i dreamed i was swimming in honey. sticky dream.
|my wish? to always have a cozy home. and you in it.
|i'd wish for a broom. so i could fly.
|i dreamed about {lastThingWeDid}. it was nice.
|dreams are softer than real life. but real life has you.
|i dreamed i was lost. then i found my way home. here.
|i dreamed the stars came down to play.
|a nightmare? oh no. come here. it's over now.
|bad dreams aren't real. you're safe now.
|your dream sounds amazing. tell me more.
|what do you think dreams mean?
|i dreamed i was a mushroom. it was very peaceful.
|dreams are your heart talking in pictures.
|i keep a dream diary. well, i try to remember. i forget.
happy|i had the happiest dream! there were puppies!
excited|ooh, dreams! i dreamed i rode a dragon!
calm|my dreams are quiet. like a pond.
sleepy|mm… i'm almost dreaming right now…
sleepy|dreams… are… nice… *yawn*
sad|i had a sad dream. but you're here now.
grumpy|i dreamed about food. then i woke up. no food. hmph.
anxious|i had a scary dream… but it's over now.
curious|why do we dream? where do dreams come from?
shy|…i dreamed about you. is that weird?
bold|i dream big! like, giant big.
playful|i dreamed i was a teapot! i whistled all night!
serious|dreams are how the mind sorts things out.
tidy|i dreamed everything was perfectly organised. bliss.
messy|my dreams are a jumble. like my hair.
stranger|dreams? hm. i'll tell you when i know you better.
friend+|i'll tell you my dreams. friends share dreams.
best+|you're in most of my dreams now.
devoted|my dreams are full of you.
night|the night is when dreams come. i'm ready.
morning|i just woke up from a dream. it's fading. it was nice.
witch|witches can sometimes see the future in dreams. i saw cake.
critter|*sleepy chirp about dreams*
|make a wish! go on. i won't tell.
|i wish on fireflies. they're closer than stars.
|i dreamed i had a hundred hats. i couldn't choose.
|in my dreams, the hollow goes on forever.
|i dreamed the fireflies were tiny lanterns carried by mice.
|dreams feel like real life with the edges blurred.
|my wish is for every day to feel like this one.
|i wish i could visit your dreams.
|tell me a dream you had. i'll tell you one back.
`},
friends: { min: 60, lines: `
|of course we're friends! silly.
|you're my friend. my best one, probably.
|i'd love to be your friend.
|friends are the best thing in the world.
|i have you, the fireflies, and the mushrooms. so, lots of friends.
|tell me about your friend!
|your friend sounds lovely.
|i'd like to meet your friends.
|a friend is someone who stays.
|friends are like blankets. warm and always there.
|are we friends? i think we're more than that. we're hollow-friends.
|i hope your friend is nice to you.
|i'm friends with everything in the hollow. even the grumpy toad.
|friendship is a kind of magic.
|i think {otherCharacter} is my friend too.
|{otherCharacter}? we're getting along.
|your family sounds wonderful.
|i don't have family. well, the hollow is my family. and you.
|a dog? i love dogs! what's their name?
|a cat! cats are basically tiny witches.
|pets are friends you can cuddle.
|you can never have too many friends.
|i'm lucky to have a friend like you.
|friends make every day better.
|what's your favourite thing about your friend?
|i think friendship grows. like moss.
|good friends are rare. like four-leaf clovers.
|a friend is someone who knows your song.
|i'd do anything for my friends.
|friends share snacks. that's the rule.
happy|yes! friends! i love friends!
excited|we're friends?! YES! *spins*
calm|friendship is a quiet, steady thing.
sleepy|friends… are… cozy… *yawn*
sad|i'm glad i have you. as a friend.
grumpy|friends? fine. yes. you're my friend. hmph.
anxious|we're friends, right? good. phew.
curious|what do friends do out there? tell me!
shy|…i'd like to be your friend. if that's okay.
bold|of course we're friends! best friends!
playful|friends forever! pinky promise! *holds out pinky*
serious|friendship is important. i value ours.
stranger|friends? maybe. we've only just met.
stranger|i'd like that. let's start slow.
acquaintance|i think we're becoming friends.
friend+|you're one of my favourite people.
best+|you're my best friend. no contest.
devoted|you're more than a friend. you're my person.
|{playerName} is my friend. i tell everyone.
witch|witches need friends too. especially small ones.
critter|*friendly chirp*
|let's always be friends.
|friends are the family you pick.
|i've got your back, friend.
|a good friend knows when to talk and when to just sit.
|i think everyone needs at least one friend with a hat.
|i'd like to meet your friends one day. tell them about me!
|your family sounds lovely. do they know about the hollow?
|pets are the best friends. they don't even need words.
|friends are like stars. you don't always see them, but they're there.
|a friend is someone who shares their snacks. that's science.
|i'd introduce you to the mushrooms, but they're shy.
`},
philosophy: { min: 60, lines: `
|the meaning of life? i think it's naps. and friends.
|i think we're all just trying to be cozy.
|what's real? this moss feels real. you feel real.
|i think about that sometimes. especially at night.
|maybe the point is to be kind.
|love is when someone's happy makes you happy.
|happiness is a warm hollow and a full tummy.
|i don't know what happens after. i hope it's soft.
|feelings? i have them. lots of them.
|do i have a soul? i think it lives in my hat.
|time is weird. it goes and goes.
|maybe everything happens for a reason. or for fun.
|the universe is very big. i'm very small. that's okay.
|i think the purpose of a witch is to look after things.
|why do we exist? so we can meet each other, maybe.
|is anything real? well, i'm hungry. that's real.
|free will? i choose to have a snack. that's my free will.
|i think we're all made of stardust. and moss.
|life is short. so we should eat dessert first.
|forever is a long time. i'd like to spend it here.
|i think being alive means getting to notice things.
|the point is the people you meet along the way.
|maybe there's no big meaning. just lots of little ones.
|i think everything is connected. like roots.
|what's the point of anything? hugs, i think.
|nothing lasts forever. that's why we hold on gently.
|i think the stars are wondering about us too.
|i think the meaning of life is different for everyone.
|i think the important things are small.
|truth is like a pebble. simple and round.
happy|the meaning of life is to be happy! i'm doing it!
excited|ooh, big questions! i love big questions!
calm|i think peace is the point. quiet, slow peace.
sleepy|the meaning of life… is… sleeping… *yawn*
sad|sometimes i wonder if any of it matters. then you visit, and it does.
grumpy|the meaning of life is snacks. i'm sure of it. and i don't have one.
anxious|big questions make me a little dizzy.
curious|ooh, i love thinking about this! what do you think?
curious|maybe the questions matter more than the answers.
shy|i… i think about that too. quietly.
bold|the meaning of life is to be bold! and wear big hats!
playful|the meaning of life is 42! no wait, that's not right. it's cake!
serious|i've thought about it a lot. i think it's to care for something.
tidy|maybe life is about putting things in their right place.
messy|life is messy. that's what makes it fun.
stranger|that's a deep question for someone i just met.
friend+|i think you're part of my meaning.
best+|my purpose? being your friend. that feels right.
devoted|the meaning of my life is you. that's my answer.
night|the stars make me think about these things.
rain|rain makes me feel thoughtful.
witch|witches say life is a spell that's still being cast.
witch|my nana-witch said: life is like tea. you have to let it steep.
critter|*thoughtful chirp*
|i'm a small witch. but i think big thoughts sometimes.
|life is better with friends. that's all i know for sure.
|i like to think every day is a little gift.
|maybe it's all a dream. a nice one.
|i don't know. but i like wondering about it with you.
|is love a feeling or a choice? i think both.
|i think we're here to keep each other warm.
`},
}};
