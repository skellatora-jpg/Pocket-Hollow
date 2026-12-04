// Characters talking to each other (Phase 7). {otherCharacter} is the one being spoken to.
// "_reply" pools answer the line before them.
export default { groups: {
chat_greet: { min: 40, lines: `
|hi, {otherCharacter}.
|oh. {otherCharacter}. hello.
|{otherCharacter}! there you are.
|hello hello, {otherCharacter}.
morning|good morning, {otherCharacter}.
evening night|you're still up, {otherCharacter}?
|hey {otherCharacter}. nice day for standing around.
|{otherCharacter}. i was just thinking about you. a bit.
|oh! it's {otherCharacter}!
shy|…hi.
shy|um. hello, {otherCharacter}.
bold|{otherCharacter}! come here! no reason.
|psst. {otherCharacter}.
|hi {otherCharacter}. your hat looks very… hat today.
|{otherCharacter}, did you sleep well?
|hello, neighbour.
|there's my favourite {otherCharacter}.
|oh good, it's you.
|i saw you over here and came over. that's all.
|hi. i'm bored. hi.
playful|tag. you're it. hello.
|{otherCharacter}! guess what. nothing. hi.
rain|hi {otherCharacter}. are you damp too?
snow|{otherCharacter}, your hat has snow on it.
petals|{otherCharacter}, a petal landed on you. it suits you.
|have you been here long, {otherCharacter}?
|we keep bumping into each other. it's nice.
|hello again.
|oh. we match today. sort of.
|hi! what are you doing? can i do it too?
friend+|{otherCharacter}! i missed you. it's been minutes.
friend+|my friend {otherCharacter}. hello.
sleepy|*yawn* …oh. hi {otherCharacter}.
grumpy|hm. hi, {otherCharacter}.
happy|{otherCharacter}! today is good. i've decided.
curious|{otherCharacter}, can i ask you something? hi first.
|{otherCharacter}. hello. let's stand here together.
|i brought you a hello. here.
|good to see you, {otherCharacter}.
|you look nice today, {otherCharacter}.
|hey. you. {otherCharacter}. hi.
|oh, hello. i didn't hear you walk up.
`},
chat_greet_reply: { min: 40, lines: `
|hi!
|oh, hello!
|hi hi.
|hello, you.
|hiii.
|oh! hello. i was miles away.
|hello! what's new?
|hi. nothing's new. hi.
shy|oh. h-hi.
shy|…hello.
bold|hello! obviously!
|i was hoping you'd come over.
|hey! you found me.
|hello! i'm doing nothing. join me.
|hi! you smell like moss. nice.
|oh good, company.
|hi. i was just about to say hi.
|hello hello.
|hi! did you see the fireflies?
|me? hello!
|hi! is it a good day for you?
|oh, it's you. yay.
sleepy|mm. hi. *yawn*
grumpy|hmph. hi. okay. hi.
happy|hi!! i'm so glad it's you.
|ah. hello there.
|hello, friend.
|yes, hello, i'm here.
|hi! i was counting clouds. lost count.
|oh! you startled me. hello.
|hi. let's be quiet together.
|hello. you're my favourite interruption.
|hey! i was going to come find you.
|hi. same as usual?
|oh hi! did something happen?
|hello! you look rested.
|hi. i saved you a spot.
|hey you.
|hi. your timing is perfect.
|hello hello hello.
|hi! everything is fine. probably.
|ah, my favourite neighbour.
`},
chat_play: { min: 40, lines: `
|(playful){otherCharacter}! tag! you're it!
|(playful)race you to the mushrooms!
|(playful)bet you can't catch me.
|(playful)chase me, {otherCharacter}!
|(playful)let's play! i'll be the fast one.
|(playful)you're it. no take-backs.
|(playful)bet i can spin longer than you.
|(playful)catch me if you can!
|(playful)last one to the edge is a soggy biscuit!
|(playful){otherCharacter}! game! now!
|(playful)let's run around for no reason.
|(playful)i challenge you. to running.
|(playful)hide and seek? i'll hide behind you.
|(playful)follow the leader! i'm the leader.
|(playful)let's be zoomies.
|(playful)tag! hehe.
|(playful)let's jump on every flower. carefully.
|(playful)first one to touch the moss wins. the moss is everywhere.
|(playful)i'm a dragon. run!
|(playful)you can't catch the wind. i am the wind.
|(playful)let's play chase but slowly.
|(playful)come on, {otherCharacter}, run!
|(playful)tag, and also hello.
|(playful)i'll count to three. one. go!
|(playful)wanna race? loser picks the next game.
|(playful)let's practice running away from nothing.
|(playful)you're it! i'm already gone!
|(playful)catch me before i get dizzy.
|(playful)let's do laps around the island.
|(playful)i bet you can't find me. i'm right here.
|(playful)zoom zoom.
|(playful)tag! you're it forever!
|(playful)come play, {otherCharacter}! please?
|(playful)games! games! games!
|(playful)let's chase the fireflies. or each other.
|(playful)i'll give you a head start. no i won't.
|(playful)ready, steady… go!
|(playful)catch! no, me. catch me.
|(playful)let's run in a circle until we fall over.
|(playful)you be the cat. i'll be the mouse.
|(playful)let's play the game where we run.
|(playful)tag, you're it. it's the law.
`},
chat_play_reply: { min: 40, lines: `
|(playful)oh you're on!
|(playful)no fair! wait for me!
|(playful)hehe, okay!
|(playful)i'm coming for you!
|(playful)you can't escape!
|(playful)i'm faster than i look!
|(playful)okay okay okay!
|(playful)ahh! ready or not!
|(playful)wait, which way are we going?
|(playful)i'll get you!
|(playful)race on!
|(playful)wheee!
|(playful)you'll never catch me!
|(playful)hey! come back here!
|(playful)i accept your challenge.
|(playful)i'm the fastest witch alive. probably.
|(playful)tag accepted.
|(playful)you asked for this!
|(playful)hehehe here i come!
|(playful)eek!
|(playful)ha! too slow!
|(playful)i was born for this.
|(playful)give me one second. okay go!
|(playful)my legs are short but brave.
|(playful)i'm counting! one! two! ten!
|(playful)watch out, i'm zooming!
|(playful)oh, it's ON.
|(playful)yes! finally, a game!
|(playful)i'll be the dragon then. rawr.
|(playful)catch me? catch YOU.
|(playful)hold my hat. no, don't.
|(playful)aaa! okay!
|(playful)okay but no running near the flowers.
|(playful)ready!
|(playful)i'm already winning.
|(playful)i'll let you win. just kidding.
|(playful)my hat's going to fly off. worth it.
|(playful)zooming now!
|(playful)ha! you'll have to try harder.
|(playful)best game ever.
|(playful)i'm so in.
|(playful)you're on, {otherCharacter}!
`},
chat_opinion_ask: { min: 40, lines: `
|{otherCharacter}, do you like {itemName}?
|what do you think of {itemName}?
|have you tried {itemName}? what's it like?
|be honest. {itemName}. good or bad?
|i've been thinking about {itemName}. have you?
|do you have feelings about {itemName}? i do.
|is {itemName} nice, do you think?
|{otherCharacter}. {itemName}. thoughts?
|tell me about {itemName}.
|i like {itemName}. do you?
|{itemName}. yes or no?
|quick question. {itemName}?
|do you ever think about {itemName}?
|what would you say {itemName} is like?
|{itemName}. is it just me?
|is {itemName} your kind of thing?
|i need a second opinion on {itemName}.
|{otherCharacter}, settle something. {itemName}: lovely?
|have you met {itemName}? it's around.
|can i tell you about {itemName}? first, do you like it?
|what's your opinion on {itemName}? mine's big.
|{itemName}… cute or suspicious?
|would you keep {itemName} if you could?
|did you see {itemName}? what did you think?
|i want to know what you think about {itemName}.
|{otherCharacter}, rate {itemName}. out of ten.
|is {itemName} good to eat, or good to look at?
|{itemName}: friend or foe?
|honest opinion. {itemName}.
|do you think {itemName} likes us?
|is it weird that i think about {itemName} a lot?
|you seem like you'd have thoughts on {itemName}.
|what does {itemName} make you feel?
|tell me a secret. about {itemName}.
|so. {itemName}. hm?
|{itemName}. discuss.
|do you like {itemName} as much as me?
|pop quiz! {itemName}?
|i keep coming back to {itemName}. do you?
|you and {itemName}. friends?
|be real with me. {itemName}.
|have an opinion about {itemName}. i'll wait.
`},
chat_opinion_yes: { min: 40, lines: `
|(happy)oh, i love {itemName}!
|(happy)yes! {itemName} is great.
|(happy){itemName}? the best.
|(happy)ten out of ten. no notes.
|(happy)it makes me happy just thinking about it.
|(happy)i'd keep {itemName} forever.
|(happy)yes. very yes.
|(happy)honestly? one of my favourites.
|(happy){itemName} is lovely. like you.
|(happy)i'm a big fan.
|(happy)oh yes. we're close, {itemName} and me.
|(happy)i think about it at bedtime.
|(happy)love it. obviously.
|(happy)it's good. it's so good.
|(happy)you have excellent taste.
|(happy)yes! finally someone asks.
|(happy){itemName} is a treasure.
|(happy)i would write a song about {itemName}.
|(happy)it's my kind of thing.
|(happy)good. warm. important.
|(happy)i like it a normal amount. which is a lot.
|(happy)we agree. that's nice.
|(happy)i'd share it with you.
|(happy)oh, it's wonderful.
|(happy)it's cute and i'm right.
|(happy)five stars. six, even.
|(happy)i like it more every day.
|(happy)it's exactly what it should be. that's a compliment.
|(happy)good! like, really good!
|(happy)it's the best thing on this island. after us.
|(happy)i'm always happy when it's around.
|(happy)yes yes yes.
|(happy){itemName} is perfect and i won't hear otherwise.
|(happy)i'd say yes even if you didn't ask.
|(happy)it reminds me of a nice day.
|(happy)it's lovely. you should try it too.
|(happy)it's my favourite. this week.
|(happy)oh, absolutely.
|(happy)i'm fond of it. very fond.
|(happy)it's nice. like a warm sock.
|(happy)you get it. we get it.
|(happy)i'm on {itemName}'s side. always.
`},
chat_opinion_no: { min: 40, lines: `
|(thinking)hm. {itemName} is not for me.
|(thinking)i'm not sure about {itemName}.
|(thinking)it's fine. just fine.
|(thinking){itemName} makes me a bit nervous.
|(thinking)honestly? i'll pass.
|(thinking)it's okay. i like other things more.
|(thinking)i don't trust it. sorry, {itemName}.
|(thinking)mm. not my favourite.
|(thinking)i think it looked at me funny.
|(thinking)i'm still deciding. it's been a while.
|(thinking)it's nice for you. not for me.
|(thinking)i like you more than {itemName}.
|(thinking)it's… a lot.
|(thinking)i'd rather have a nap.
|(thinking)three out of ten. but a nice three.
|(thinking)we're not friends yet. me and {itemName}.
|(thinking)it's a bit too much for me, honestly.
|(thinking)i'll be polite and say nothing.
|(thinking)maybe one day.
|(thinking)it's not bad. it's just not good.
|(thinking)i respect it from a distance.
|(thinking)no thank you. politely.
|(thinking)hmm. ask me tomorrow.
|(thinking)i feel nothing. is that bad?
|(thinking)it's fine if you like it. i won't tell.
|(thinking)it gives me a funny feeling.
|(thinking)i prefer moss, honestly.
|(thinking)it's a bit much for me.
|(thinking)i keep my distance from {itemName}.
|(thinking)not really. but i like that you like it.
|(thinking)we got off on the wrong foot.
|(thinking)i don't get it. but okay.
|(thinking)i'm neutral. very neutral.
|(thinking)it's alright. it's not a hug.
|(thinking)i'm more of a tea person.
|(thinking)it's not my cup of tea. literally.
|(thinking)i'll leave {itemName} to you.
|(thinking)hm. no. but hm.
|(thinking)maybe it grows on you?
|(thinking)let's agree to like different things.
|(thinking)it made a sound once. never again.
|(thinking)honestly i forgot it existed.
`},
chat_agree: { min: 30, lines: `
|(happy)see? we agree!
|(happy)i knew i liked you.
|(happy)great minds.
|(happy)same! same same same.
|(happy)we should start a club.
|(happy)yay, matching opinions.
|(happy)you're so right.
|(happy)exactly what i was going to say.
|(happy)okay, now i like it even more.
|(happy)high five. carefully.
|(happy)we're the same, you and me.
|(happy)i'll tell everyone we agree.
|(happy)our first agreement. memorable.
|(happy)correct answer!
|(happy)that's why we're friends.
|(happy)yes! finally!
|(happy)good. good good good.
|(happy)you have taste.
|(happy)that's the right opinion.
|(happy)oh, that makes me happy.
|(happy)together forever. about this.
|(happy)i thought so too!
|(happy)we should share it then.
|(happy)i'm so glad you said that.
|(happy)let's like it together.
|(happy)we're a team now. us and {itemName}.
|(happy)i'm writing this down.
|(happy)exactly!
|(happy)agreed, agreed.
|(happy)a perfect match.
|(happy)knew it.
|(happy)you and me. right again.
`},
chat_disagree: { min: 30, lines: `
|(thinking)oh. well, i still like it.
|(thinking)that's okay. more for me.
|(thinking)we can like different things.
|(thinking)hm. you'll come round.
|(thinking)interesting. wrong, but interesting.
|(thinking)oh! i didn't expect that.
|(thinking)that's fair. i guess.
|(thinking)i'll love it enough for both of us.
|(thinking)you're still my friend.
|(thinking)huh. okay.
|(thinking)i respect that. barely.
|(thinking)maybe you just need to meet it properly.
|(thinking)oh well. it's not for everyone.
|(thinking)you're missing out. kindly.
|(thinking)hmm. i'll think about that.
|(thinking)wait, really?
|(thinking)well, i'll never change.
|(thinking)let's not fight. let's sit.
|(thinking)i'll change your mind one day.
|(thinking)okay! different is good.
|(thinking)we're allowed to disagree. it's in the rules.
|(thinking)you have a point. i'm ignoring it.
|(thinking)hm. maybe you're right. maybe.
|(thinking)i'll keep liking it quietly then.
|(thinking)oh. then {itemName} is all mine.
|(thinking)that's a brave opinion.
|(thinking)i still think you're lovely though.
|(thinking)hmph. fine.
|(thinking)noted. respectfully.
|(thinking)okay but give it another chance.
|(thinking)we'll talk about this later.
|(thinking)oh. that's okay.
`},
chat_wonder: { min: 40, lines: `
|do you ever wonder where the clouds go, {otherCharacter}?
|i think the moss is listening.
|what do you think is past the edge?
|the sky's doing that colour again.
|i had a dream about a teapot. it was me.
|do fireflies get tired?
|if you were a mushroom, which one would you be?
|i think it's going to be a nice day. or night.
|do you think the island likes us?
|i counted the flowers. i lost count. again.
|what's your favourite sound?
|i think stars are just very far away lanterns.
|sometimes i hum and the grass hums back.
|do you ever just… stand?
rain|the rain sounds like tiny feet.
rain|do you think puddles have bottoms?
snow|every snowflake is different. like hats.
snow|i caught a snowflake. it left.
petals|the petals are falling up today. i think.
mist|the mist is cosy. like a blanket made of air.
night|the moon looks sleepy.
night|do you think the stars can see us?
morning|the morning smells green.
evening|the sky's going pink. it's showing off.
|what's the nicest thing that happened today?
|if you could have any spell, what would it be?
|i think i could learn to fly. a little.
|i wonder what the sky tastes like.
|what do you think dreams are made of?
|i like it here. do you?
|i think we're lucky, {otherCharacter}.
|have you noticed the wind has moods?
|i tried to talk to a beetle. it was busy.
|do you think the person up there likes us?
|i like when nothing happens. it's peaceful.
|which is better, mornings or nights?
|i found a pebble that looks like a frog.
|what's your favourite colour today?
|if you could be any animal, which one?
|i think the hills are sleeping.
|tell me something you've never told anyone.
|do you think tomorrow will be like today?
`},
chat_wonder_reply: { min: 40, lines: `
|hmm. i've never thought about it.
|oh, good question.
|i think about that all the time!
|maybe. probably. who knows.
|i'd say yes.
|i'd say no. gently.
|that's very deep, {otherCharacter}.
|oh, me too.
|i don't know, but i like that you asked.
|let's find out one day.
|that's the kind of thing i think about at night.
|you're probably right, you know.
|mm. maybe a little.
|i've wondered that exact thing.
|probably something lovely.
|we should ask the moon.
|that's a question for tea time.
|i like how your head works.
|ooh. let me think. still thinking.
|my answer is: yes, but quietly.
|that's beautiful, actually.
|i'll dream about it and tell you.
|hmm, i'd guess something soft.
|i think it's a secret.
|i don't know but i'm happy here.
|that's very you.
|i once thought the same thing!
|definitely. definitely maybe.
|oh, you'd be the nice kind.
|maybe the answer is snacks.
|let's sit and think about it together.
|mine would be something with sparkles.
|you always ask the best things.
|i have no idea. isn't it nice?
|that made me smile.
|mm. i'd have to say the quiet one.
|i'll tell you when i know.
|the clouds would know.
|honestly? same.
|wow. okay. that's a big one.
|hehe. maybe!
|let's wonder about it some more.
`},
chat_comfort: { min: 40, lines: `
|(love)hey, {otherCharacter}. you okay?
|(love)you look a little sad. want a hug?
|(love)i'm here, {otherCharacter}.
|(love)come sit with me.
|(love)it is okay. i have you, {otherCharacter}.
|(love)do you want to talk about it? or not. both are fine.
|(love)here. this is a hug. it's yours.
|(love)you're not alone, okay?
|(love)whatever it is, it'll be smaller tomorrow.
|(love)i'll stand next to you for a bit.
|(love)want me to hum something?
|(love)you're my friend. even on sad days.
|(love)let's breathe together. in. and out.
|(love)i saved you some sunshine.
|(love)hey. i like you a lot.
|(love)it's okay to be sad. i'll wait with you.
|(love)i brought you a quiet moment.
|(love)do you need a nap? i'll keep watch.
|(love)you're doing your best. i can tell.
|(love)i'll be brave for both of us.
|(love)shh. it's okay.
|(love)let's watch the clouds until it's better.
|(love)you can lean on me. i'm small but sturdy.
|(love)i am staying right here with you.
|(love)you're very important to me.
|(love)everything feels heavy sometimes.
|(love)we can be sad together. it's cosier.
|(love)tomorrow we'll do something fun. promise.
|(love)i made you a pretend tea. drink up.
|(love)you look like you need a friend. here i am.
|(love)i'll tell you a joke. what's green and cosy? moss.
|(love)it's okay. the hollow still loves you.
|(love)come here, {otherCharacter}.
|(love)i don't like seeing you sad.
|(love)we'll fix it. or wait for it to pass.
|(love)you're safe here.
|(love)your hat still looks great, if that helps.
|(love)i'm right here.
|(love)want to hold my hand? only if you want.
|(love)sad days end. like naps.
|(love)let's sit by the flowers.
|(love)you have me. always and always.
`},
chat_comforted: { min: 30, lines: `
|(shy)…thank you, {otherCharacter}.
|(shy)that helps. a lot.
|(shy)you're kind.
|(shy)okay. i feel a bit better.
|(shy)thanks for staying.
|(shy)i needed that.
|(shy)you always know.
|(shy)mm. okay.
|(shy)that was a good hug.
|(shy)i'm really glad you came over.
|(shy)it's smaller now. the sad.
|(shy)you're my favourite.
|(shy)thank you. really.
|(shy)okay. i'm okay.
|(shy)hehe. moss. that's silly.
|(shy)that's the nicest thing.
|(shy)i feel warmer.
|(shy)let's stay like this a little.
|(shy)you're a good friend.
|(shy)i'll be brave tomorrow.
|(shy)thanks for noticing.
|(shy)i'm lucky to have you.
|(shy)that made my chest feel soft.
|(shy)okay. one more hug?
|(shy)you make it easier.
|(shy)i'll remember this.
|(shy)it's a bit better already.
|(shy)thank you, friend.
|(shy)i like your pretend tea.
|(shy)you're right. it'll pass.
|(shy)i'm okay now. mostly.
|(shy)you're warm.
`},
chat_goodnight: { min: 30, lines: `
|(sleepy)goodnight, {otherCharacter}.
|(sleepy)sleep well. dream of soft things.
|(sleepy)night night.
|(sleepy)see you in the morning.
|(sleepy)i'll sleep right here. near you.
|(sleepy)don't let the moss tickle you.
|(sleepy)sweet dreams, {otherCharacter}.
|(sleepy)*yawn* night.
|(sleepy)wake me if something fun happens.
|(sleepy)i'm going to dream about clouds.
|(sleepy)goodnight. you were nice today.
|(sleepy)nap time. join me?
|(sleepy)shh. sleepy time.
|(sleepy)the stars are on. goodnight.
|(sleepy)i'll keep my eyes closed. not sleeping. resting.
|(sleepy)night, friend.
|(sleepy)see you in a dream maybe.
|(sleepy)i'm so sleepy my hat is sleepy.
|(sleepy)rest well.
|(sleepy)let's sleep near each other. it's cosier.
|(sleepy)nighty night.
|(sleepy)goodnight, hollow. goodnight, {otherCharacter}.
|(sleepy)i'll dream you a present.
|(sleepy)time to be a little loaf.
|(sleepy)zzz. sorry. goodnight.
|(sleepy)tuck in. it's cold out.
|(sleepy)goodnight, see you soon.
|(sleepy)today was nice. goodnight.
|(sleepy)close your eyes. i'll close mine.
|(sleepy)the moon says goodnight too.
|(sleepy)sleep tight, {otherCharacter}.
|(sleepy)mm. night.
`},
chat_bump: { min: 30, lines: `
|(surprised)oof! sorry, {otherCharacter}.
|(surprised)oops! didn't see you there.
|(surprised)bonk.
|(surprised)whoops! hello.
|(surprised)ah! you're very solid.
|(surprised)sorry! my legs are new.
|(surprised)oh! excuse me.
|(surprised)hey! watch the hat!
|(surprised)bump! hehe.
|(surprised)we collided. it was nice.
|(surprised)oops. that's twice today.
|(surprised)whoa, hi!
|(surprised)i was looking at a cloud. sorry.
|(surprised)you're in my spot. it's okay.
|(surprised)ow. no. not ow. fine.
|(surprised)sorry sorry sorry.
|(surprised)we bumped! it's a sign.
|(surprised)eep!
|(surprised)oh, pardon me.
|(surprised)you came out of nowhere.
|(surprised)oops, almost stepped on you.
|(surprised)bonk! friends now.
|(surprised)that was my fault. probably.
|(surprised)my hat went wonky.
|(surprised)oh! hello, solid friend.
|(surprised)sorry, i'm a bit wobbly.
|(surprised)we should get bells.
|(surprised)oops. hi.
|(surprised)hehe, sorry!
|(surprised)whoopsie.
|(surprised)we have to stop meeting like this.
|(surprised)oh! i was thinking about you and then bonk.
`},
}};
