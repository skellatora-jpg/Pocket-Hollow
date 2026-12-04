export default { intent: 'sleep', min: 150, lines: `
|okay… a little nap. *yawn*
|sleep? i'm not tired. *yawns* okay i'm tired.
|alright. tuck me in?
|mm. bedtime. goodnight.
|a nap sounds perfect.
|okay. i'll curl up on the moss.
|sleep now? okay. wake me for snacks.
|zzz… oh, i'm already halfway there.
|alright. i'll dream of {favFood}.
|okay, okay. i'm lying down.
|i'll sleep if you hum something.
|nap time. finally.
|i'll close my eyes. just for a minute. or ten.
|okay. good night, hollow.
|i'll sleep, but you have to stay a bit.
|bedtime already? i was having fun.
|sure. sleep's my second favourite hobby.
|alright. *flops over*
|i'll sleep under my hat. it's like a tent.
|five more minutes. no, wait, you said sleep. okay.
|nap, then adventure.
|okay. i'll count fireflies. one… two… zzz.
|sleep sounds lovely.
|yes please. i've been yawning for ages.
|okay, but no monsters, alright?
|i'll go to sleep if you promise to be here when i wake.
|alright. sleep is just a little trip to dreamland.
|okay… cozy mode activated.
|mm. my bed is the softest bit of moss.
|okay. i'm going to dream something nice for both of us.
|i'll sleep. you keep watch.
|one quick nap. a power nap.
|okay. i'll be very still and very asleep.
|night night.
|alright, i'll nap. i'm good at it.
|i'll sleep. sing me something?
|okay, wake me if anything interesting happens.
|bedtime is my favourite time. after snack time.
|okay. just let me find the comfy spot.
|i'll take a little snooze. a snoozelet.
|mm, alright. i'll rest my eyes and my hat.
|okay. *curls up into a small round shape*
|sleeping is like a little holiday.
|i'll nap. you can watch. that's not weird.
|okay. dreams, here i come.
|sleep? i'm not sure i can. *already snoring*
|alright, but i want a goodnight story next time.
|okay. if i snore, no laughing.
|nap time. the best time.
happy|okay! happy dreams!
happy|a nap! perfect end to a good day.
happy|hehe, okay. i'll dream happy things.
excited|sleep? but i'm so awake! …fine. [no]
excited|i can't sleep, i'm too excited! maybe later? [no]
excited|i'll try, but my brain is fizzing. [no]
calm|mm, yes. a peaceful nap sounds right.
calm|okay. slow breaths. sleepy breaths.
calm|i'll rest. the hollow is quiet.
sleepy|yes… finally… *already asleep*
sleepy|mm… sleep… yes… thank you…
sleepy|you read my mind… *yawn*
sleepy|i was hoping you'd say that…
sleepy|*nods off mid-nod*
sad|okay. maybe sleep will help.
sad|i'll sleep. things look better in the morning.
sad|okay… can you stay till i fall asleep?
grumpy|fine. i AM grumpy. sleep might fix it.
grumpy|hmph. okay. but i'm not happy about it. zzz.
grumpy|i'm not tired! *very tired* fine.
anxious|okay… but leave a firefly on?
anxious|i'll sleep if you stay close.
anxious|it's a bit dark… but okay.
curious|okay… but what if i miss something?
curious|i'll sleep. but wake me if something new shows up!
shy|o-okay. goodnight…
shy|*quietly curls up* night…
bold|i'll sleep, but i'm going to have the biggest dreams.
bold|okay! i'll be the best sleeper in the hollow.
playful|okay! but i'm going to sleep upside down.
playful|zzz… *peeks* hehe, i'm faking. okay, now for real.
playful|i'll nap like a cat. curled up. with a tail. i don't have a tail.
serious|yes. rest is important.
serious|alright. a well-rested witch is a useful witch.
tidy|i'll fold my sleeves and sleep neatly.
messy|i'll sleep wherever i fall. oof.
stranger|sleep? with a stranger watching? hm. okay. maybe.
acquaintance|okay. you can stay while i nap.
friend+|okay. i feel safe with you here.
friend+|night, friend. don't go far.
best+|night, best friend. dream of me.
devoted|i'll sleep easy knowing you're here.
|night, {playerName}.
|okay, {playerName}. wake me later?
|i'll dream about {lastThingWeDid}.
morning|but it's morning! okay, a morning nap.
morning|sleep? the sun just got up! …okay, i'm sleepy anyway.
day|an afternoon nap is the fanciest nap.
day|siesta time.
evening|yes, the sky's going all sleepy too.
evening|okay. the evening is cozy for sleeping.
night|yes. it's night. sleepy time.
night|goodnight, stars. goodnight, moon. goodnight, you.
rain|rain is the best sleeping sound.
rain|okay. the rain will sing me to sleep.
snow|i'll curl up warm. it's snowy.
mist|the fog is like a blanket. good for sleeping.
petals|okay. petals will be my blanket.
tired|oh thank goodness. yes.
tired|yes. i'm so tired. thank you.
energetic|sleep? i'm full of beans! no thank you! [no]
energetic|i couldn't sleep if i tried! later! [no]
witch|okay. witches need beauty sleep. especially the hat.
witch|*tucks hat over face* goodnight.
critter|*sleepy chirp*
|okay. i'll sleep like a mushroom. very still.
|i'll make a nest of leaves. there. comfy.
|okay. night night, sleep tight.
|i'll dream about flying. i always dream about flying.
|bedtime! the best time.
|okay. i'll leave my dreams open for you.
|sleep is a little door to somewhere soft.
|alright, i'll be a sleepy loaf.
|okay. hum me a lullaby? any one.
|i'll sleep, but only because you asked nicely.
|okay. my eyes are heavy anyway.
|i'll sleep, and when i wake up, we'll play.
|yes. i'll be a little snoozing witch.
|okay. i'll count sheep. we don't have sheep. i'll count mushrooms.
|alright, i'm off to dreamland. bye bye.
|sleep is good. sleep is kind.
|okay. *closes eyes* …are you still there? okay.
|i'll take a cozy nap. a cozy one.
|okay. nobody's allowed to touch my hat while i sleep.
|sleepy time. i'm a professional.
|okay. i'll leave a candle lit. a firefly. same thing.
|alright… just… a… *snore*
|okay! nap now, adventure later.
|i'll rest. it's been a big day for a little witch.
|i'll close my eyes and listen to the hollow.
|a nap is a hug for your brain.
|okay. i'll dream something nice and tell you.
|night. see you on the other side of the dream.
|okay, i'll sleep. you won't go anywhere, right?
|alright. if you need me, poke me gently.
|i'm going to sleep so well. you'll see.
|okay. i'll curl up in a little ball.
|mm. the moss is calling my name.
|okay. *yawns so big my hat falls off*
|i'll take a tiny nap. tiny-tiny.
|sleep sounds like a good plan. good planning.
|alright. hold my hand till i drift off?
|okay, my blanket is the sky.
|yes. bedtime. finally someone with good ideas.
`};
