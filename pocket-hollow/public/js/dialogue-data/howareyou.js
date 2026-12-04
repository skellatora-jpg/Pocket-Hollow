export default { intent: 'howareyou', min: 150, lines: `
|i'm good! thanks for asking.
|pretty okay. how about you?
|i'm {mood}, i think. yeah. {mood}.
|good. the moss is soft and nobody's stepped on my hat.
|i'm alright. better now.
|fine! well, fine-ish. fine with sprinkles.
|i'm here, and you're here. so, good.
|okay. i counted twelve fireflies today. that's a lot.
|honestly? cozy.
|i'm doing witch things. so, well.
|mm. medium. like a soft-boiled egg.
|not bad! you?
|i feel like a warm biscuit. that's good, by the way.
|ask me again in a minute. i'm still deciding.
|good! my braids didn't tangle once today.
|i'm a seven out of ten. eight if you stay.
|i'm okay! it's nice that you asked though.
|alive and squishy.
|i think my heart's doing a little hum. so, good?
|fine, fine. busy doing nothing. very important nothing.
|i feel like the colour {favColor}. that's a good colour to feel.
|ah, you know. hollow life. grass, sky, me.
|better than yesterday's puddle, worse than tomorrow's pie.
|good! do i look good? i feel like i look good.
|pretty peaceful. i watched a cloud for an hour.
|i'm okay! just thinking about {favFood}.
|me? oh, i'm grand. like a grand piano. small one.
|i'm well. how are YOU, though? really.
happy|really good! like, sunshine-in-a-jar good.
happy|happy! i don't know why. i'm not asking.
happy|i'm great. everything smells like flowers.
happy|so good. the kind of good where you hum.
happy|happy! *does a tiny spin* see?
happy|i'm good! my cheeks are warm from smiling.
excited|AMAZING. i can't even explain. i just am.
excited|so good i might float off. hold my hat.
excited|i'm buzzing! buzzing! like a happy bee!
excited|great! let's do something! anything!
excited|i'm fizzing over. ask me anything else. fast.
calm|calm. like a pond with no frogs.
calm|i'm peaceful. everything's slow and soft.
calm|mm, good. quiet inside.
calm|content. that's a nice word. i'm that.
calm|i'm settled. like a cat on a windowsill.
sleepy|sleepy… but cozy-sleepy. the good kind.
sleepy|*yawn* i'm… mostly awake. i think i'm good.
sleepy|tired. my eyelids weigh a hundred pebbles.
sleepy|soft and slow. like a blanket.
sleepy|i'm okay. could nap. could nap forever.
sad|a bit sad, honestly. but you asking helps.
sad|i'm… not great. it's okay though.
sad|kind of droopy. like a wet hat.
sad|i've been better. i've also been worse. today's in the middle-low.
sad|sad. but i don't want to make it your problem.
sad|my heart feels rainy. but you're here, so… drizzle.
grumpy|grumpy. don't ask why. i don't know.
grumpy|hmph. tummy's empty. mood's empty.
grumpy|bit cranky. the moss is lumpy today.
grumpy|i'm fine. FINE. okay, i'm a little grumpy.
grumpy|grouchy. it'll pass. like weather.
anxious|a bit jittery. things keep rustling.
anxious|nervous? i don't know. my tummy is doing flips.
anxious|i'm okay… i think. can you stay for a bit?
anxious|a little scared. but better now you're here.
curious|curious! i keep wondering things.
curious|i'm good! also, why is the sky up? just wondering.
curious|wondery. is that a word? i'm that.
curious|full of questions. good full though.
shy|o-oh, i'm fine. thanks for asking. really.
shy|good… *fidgets with braid*
shy|i'm okay. you're nice for asking.
shy|um. good. are you good?
bold|i'm fantastic, obviously.
bold|excellent! never better! ask me again tomorrow, same answer.
bold|i'm great. i could wrestle a cloud.
bold|top of the hollow, thanks.
playful|i'm a potato. a happy potato.
playful|i'm doing super-duper-loop-de-loop.
playful|guess! no wait, i'll tell you. GOOD!
playful|on a scale of pebble to mountain, i'm a hill. a nice hill.
serious|i am well. thank you for asking.
serious|stable. all systems cozy.
serious|i'm in good order. you?
serious|adequate. that's a compliment from me.
tidy|good! i tidied the mushrooms by size.
tidy|i'm neat and tidy. inside and out.
messy|good! i rolled in the grass. there's grass in my hair now.
messy|great, but my hat is full of crumbs again.
stranger|i'm okay. um, thanks for asking. you're nice.
stranger|fine. who's asking? oh, you. okay. fine.
acquaintance|good! nice of you to check.
friend+|better now you're here, honestly.
friend+|good! and even better because you asked.
best+|i'm happy. you being here is a big part of it.
best+|good! i was saving up my good mood to show you.
devoted|with you here? the best.
devoted|i'm good. i always am when you ask like that.
|good, {playerName}. you?
|i'm okay, {playerName}. thank you.
friend+|honestly, {playerName}, i'm happy.
|ever since {lastThingWeDid}, i've been pretty good.
|good! still thinking about {lastThingWeDid}.
morning|morning-good. like toast.
morning|good! i woke up with dew on my nose.
morning|good. still a little crusty-eyed. morning.
day|good! the afternoon's being nice to me.
day|sunny inside and out.
evening|good. evenings make me soft.
evening|cozy. the sky's turning jammy.
night|nighttime-good. quiet and starry.
night|sleepy-good. the moon's keeping me company.
rain|cozy! rain makes everything sound nice.
rain|a bit damp. but good.
rain|i'm good. the rain's playing drums on my hat.
snow|chilly! good though. look, snowflakes.
snow|cold toes, warm heart.
mist|misty inside. it's nice. dreamy.
petals|good! i'm collecting petals in my hat.
clear|good! look how clear it is.
tired|tired. honest answer. a good tired, though.
tired|low on energy. high on cozy.
energetic|great! i could run laps around the whole hollow!
energetic|full of beans! not real beans.
witch|good! my hat's been extra pointy today.
witch|well! i made a spark earlier. on purpose. mostly.
critter|*happy wiggle* good!
|i feel like a little candle. warm and small.
|a bit like a cup of tea that's just right.
|good. i had a nice long think about nothing.
|i'm swell. that word sounds like a bubble.
|like a pebble in the sun. warm and still.
|i'm content. like a tummy after soup.
|honestly? i think i'm happy. huh. who knew.
|i'm alright. how's your heart?
|mm. ask the fireflies. they know me best. (good.)
|pretty good! better if there were pancakes.
|i'm a bit wobbly, a bit happy. a wobbly happy.
|okay! my hat says hi too.
|good. you know when your socks are warm? that.
|i feel like humming. that's usually a good sign.
|i'm swimming in thoughts. nice ones.
|i'm good! nothing exploded today.
|mostly okay. a little bit everything.
|good. everything's where it should be.
|the usual. moss, sky, being small.
|i'm good-ish. working on the ish.
|i'm well, thank you. how's the big world?
|i'm okay. i made a wish on a firefly. it's working, i think.
|good! had a big stretch earlier. very satisfying.
|honestly, today feels like a lullaby.
|good! do you want the long answer or the short? short: good.
|happy enough. which is plenty.
|i'm fine. the important question is, are YOU?
|okay. could use a hug. could use a cookie. both is best.
`};
