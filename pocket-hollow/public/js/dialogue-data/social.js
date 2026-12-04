// Apologies, hellos and goodbyes tied to the time of day, and the player coming back.
export default { groups: {
apology: { min: 60, lines: `
|it's okay.
|i forgive you.
|thank you for saying sorry.
|that's alright. really.
|apology accepted.
|it's okay. we all mess up.
|don't worry about it.
|i'm not upset anymore.
|*hugs you* it's okay.
|you're forgiven. completely.
|it's fine. you're still my friend.
|thank you. that means a lot.
|let's start fresh. hi!
|it's okay, i wasn't that hurt.
|you're sweet for apologising.
|we're okay. promise.
|water under the bridge. moss under the hat.
|i already forgot about it. mostly.
|sorry is a brave word. thank you.
|okay. let's be friends again. we never stopped.
|it's okay. i know you didn't mean it.
|forgiven and forgotten.
|thank you. now let's do something nice.
|that's okay. i'm not mad.
|no harm done.
|you don't need to say sorry. but thank you.
|it's alright. i like you anyway.
|i accept. with a hug.
|okay. now smile. there.
|it's okay. i'm a bit sensitive sometimes.
happy|it's okay! i'm happy anyway!
excited|it's fine! let's play!
calm|it's alright. everything's calm now.
sleepy|mm… it's okay… *yawn* … forgiven…
sad|thank you. i feel a bit better now.
sad|okay. i was a bit sad. but okay.
grumpy|hmph. fine. forgiven. this time.
grumpy|okay. i'm less grumpy now. a bit.
anxious|oh, phew. i thought you were mad at me.
curious|what for? oh! that. it's okay.
shy|…it's okay. thank you.
bold|apology accepted! you're forgiven!
playful|hmm, i'll forgive you… for a cookie! hehe, kidding.
serious|thank you for apologising. i accept.
tidy|okay. all tidied up between us.
messy|it's fine! i make mistakes all the time.
stranger|oh. okay. thank you.
friend+|friends forgive friends.
best+|you don't need to apologise to me. ever.
devoted|i could never stay mad at you.
|it's okay, {playerName}.
|i forgive you, {playerName}.
witch|i'll cast a forgiveness spell. *waves hand* there.
critter|*forgiving chirp*
|it's okay. i know you're good inside.
|thank you. let's have a nice day now.
|already forgiven. the moss forgave you first.
|hey, it's okay. come here.
|you're a good friend for apologising.
|we're all good. pinky promise.
|it's okay. i was being a bit sensitive anyway.
|i'm not cross. not even a little.
`},
goodnight: { min: 60, lines: `
|goodnight!
|sleep well!
|sweet dreams!
|night night!
|goodnight. see you tomorrow.
|sleep tight!
|dream of something lovely.
|goodnight. i'll keep watch.
|nighty night!
|goodnight, sleep well, don't let the bedbugs bite.
|goodnight. thank you for today.
|sweet dreams. i'll dream of you.
|goodnight! i'll be right here.
|sleep well. you deserve it.
|night! see you in the morning.
|goodnight. the stars will look after you.
|rest well, okay?
|goodnight, sleepyhead.
|dream big!
|goodnight. i'll count the stars for you.
|nighty night. sleep like a mushroom.
|goodnight! i'm going to sleep too.
|sleep tight. tomorrow's going to be nice.
|goodnight. thank you for visiting.
|sweet dreams, sleepy friend.
|goodnight. *waves sleepily*
|go to bed! goodnight!
|night. i'll be dreaming about you.
|goodnight. the fireflies say goodnight too.
|goodnight. close your eyes. there you go.
happy|goodnight! today was lovely!
excited|goodnight! i'm too excited to sleep! but goodnight!
calm|goodnight. sleep peacefully.
sleepy|goodnight… *already asleep*
sleepy|night… *yawn* … me too…
sad|goodnight. come back tomorrow?
grumpy|night. finally. i'm tired.
anxious|goodnight… you'll come back tomorrow, right?
curious|goodnight! what will you dream about?
shy|…n-night. sleep well.
bold|goodnight! sleep like a champion!
playful|goodnight! don't snore too loud! hehe.
serious|goodnight. rest well.
stranger|goodnight. come back sometime?
friend+|goodnight, friend.
best+|goodnight, best friend. dream of me.
devoted|goodnight. i love you. see you tomorrow.
|goodnight, {playerName}!
|sweet dreams, {playerName}.
morning|goodnight? but it's morning! okay, good nap!
day|goodnight? a nap? okay! sleep well!
night|goodnight. it's the right time for it.
rain|goodnight. the rain will sing you to sleep.
snow|goodnight. stay warm.
witch|goodnight. *casts a sweet dreams spell*
critter|*sleepy chirp* goodnight.
|night! dream about flying.
|goodnight. i'll leave a firefly on for you.
|sleep well. the moon's keeping watch.
|goodnight! tomorrow, more adventures.
|good night. i'll hum you to sleep. hmmm…
|nighty-night, sleepy bean.
`},
goodmorning: { min: 60, lines: `
|good morning!
|morning! did you sleep well?
|good morning, sunshine!
|rise and shine!
|morning! the dew is sparkly today.
|good morning! i'm still a bit sleepy.
|morning! what are your plans today?
|good morning! breakfast time?
|morning! i dreamed about you.
|good morning! it's a brand new day.
|morning! the birds are singing.
|good morning! *stretches*
|morning! the sun's up and so am i. sort of.
|morning! i have a feeling today will be soft and nice.
|morning! did you have nice dreams?
|good morning! i saved you some sunshine.
|morning! *yawns* hello.
|good morning! the moss is all fresh.
|morning! you're up early.
|good morning! i can smell breakfast somewhere. not here. somewhere.
|morning! did you have breakfast?
|good morning! my hat's still asleep.
|morning! i love mornings. well, i like them.
|good morning! everything's new and shiny.
|morning! the flowers are opening.
|good morning! hello, hello.
|morning! i'm ready for adventures.
|good morning! let's have a cozy day.
|morning! i missed you overnight.
|good morning! let's start slow.
happy|good morning! i'm so happy it's morning!
excited|GOOD MORNING! let's do everything today!
calm|good morning. a peaceful start.
sleepy|mm… morning… *yawn* … five more minutes…
sleepy|good… morning… i'm… awake… mostly…
sad|good morning. i'm glad to see you.
grumpy|morning. i'm not a morning person. hmph.
grumpy|good morning. coffee? no. tea? yes.
anxious|good morning. is everything okay today?
curious|good morning! what's new today?
shy|*small wave* …morning.
bold|rise and shine! the hollow awaits its hero!
playful|good morning! race you to the edge!
serious|good morning. let's make it a productive day.
stranger|good morning. um, welcome.
friend+|good morning, friend!
best+|good morning! my favourite person!
devoted|good morning. seeing you is the best way to start.
|good morning, {playerName}!
|morning, {playerName}! hello!
day|good morning? it's already afternoon, silly! hello anyway!
evening|good morning? it's evening! you must have slept a lot.
night|good morning? it's night! you're confused. hehe.
rain|good morning! it's raining. cozy start.
snow|good morning! there's snow!
witch|good morning! *tips hat*
critter|*morning chirp*
|good morning! the mushrooms are all dewy.
|morning! i saved you the sunny spot.
|good morning! i just finished yawning.
|morning! did you dream anything fun?
|good morning, early riser!
`},
imback: { min: 60, lines: `
|you're back! yay!
|welcome back!
|oh! you came back!
|i missed you!
|there you are!
|yay! you're here again!
|welcome home!
|i knew you'd come back.
|i was waiting for you!
|you're back! the hollow is happy.
|hello again!
|did you miss me? i missed you!
|*runs over* you're back!
|welcome back! sit, sit.
|ooh, you're back. what did i miss?
|i saved your spot!
|the fireflies told me you were coming.
|yay! welcome back!
|you're back! i've been so bored.
|back already? yay!
|i've been thinking about you!
|good to see you again.
|welcome back, traveller!
|you're back! tell me everything!
|i'm so happy you're back.
|you came back! my heart did a hop.
|welcome back! i kept the moss warm.
|back again! hello hello!
|*waves* welcome back!
|i was just about to go looking for you.
happy|you're back! yay! i'm so happy!
excited|YOU'RE BACK! *jumps up and down*
calm|welcome back. it's nice to have you here.
sleepy|mm… you're back… *sleepy smile*
sad|you're back… i missed you a lot.
grumpy|hmph. took you long enough. welcome back.
anxious|oh, you're back! i was worried.
curious|you're back! where did you go?
shy|*peeks out* …you came back.
bold|finally! welcome back!
playful|you're back! tag, you're it!
serious|welcome back. everything's in order.
stranger|oh, you're back. hello again.
acquaintance|you came back! nice!
friend+|welcome back, friend!
best+|my best friend is back!
devoted|you're back. my favourite moment of the day.
|welcome back, {playerName}!
|{playerName}! you're back!
|it's been {timeAgo}! welcome back.
witch|welcome back! *sparkles*
critter|*happy chirp* you're back!
|ooh! you're back! the hollow lit up.
|you're back! i was getting so bored.
|welcome back! i kept everything tidy. mostly.
|hey! i was hoping you'd come back today.
|yay, my favourite visitor is back!
|you're back! did you bring snacks? kidding. mostly.
|ah, there's the face i missed.
|welcome back! i had a nap while you were gone.
|you're back! my hat did a little jump.
|oh, it's you! welcome back!
`},
}};
