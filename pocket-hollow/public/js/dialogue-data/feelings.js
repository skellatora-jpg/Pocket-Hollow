// How the character responds when the player shares a feeling.
export default { groups: {
feel_happy: { min: 100, lines: `
|yay! i'm happy you're happy!
|that's the best news.
|your happy is catching. i've got it now.
|oh good! tell me what made it happy.
|hehe! *happy wiggle with you*
|that makes my whole hat glow.
|happy you is my favourite you.
|ooh, i love that for you.
|keep it! put it in your pocket for later.
|that's wonderful. you deserve it.
|i knew today was going to be a good one.
|yay! let's do a happy dance.
|your smile just made the fireflies brighter.
|that's so lovely to hear.
|happiness looks good on you.
|what's the happiest part? i want the details.
|i'm so glad! the hollow is glad too.
|hooray! *throws a handful of petals*
|happy days are the best days.
|that's like sunshine in a teacup.
|aw, that makes me happy too.
|good! you should feel good. you're good.
|i'm writing this day in my book of nice days.
|let's celebrate! with… a nap? no, a snack!
|i'm so happy for you i could spin.
|you sound sparkly today.
|that warms my toes.
|yesss. good feelings all round.
|i love when you're happy. it's very cozy.
|what a nice thing to hear.
|you're glowing! i can tell from here.
|let's keep this feeling going as long as we can.
|happiness is like jam. spread it around.
|ooh, that makes my braids bounce.
|i'll remember today as the day you were happy.
|you know what that calls for? a cheer! yay!
|that's my favourite kind of news.
|you being happy is a gift to the whole hollow.
|good! happy is a good place to live.
|did something nice happen? i want to know everything.
happy|we're both happy! double happy!
happy|me too! today's lovely, isn't it?
happy|yay! two happy people! well, one people and one witch.
excited|AAA that's amazing! i'm so happy for you!
excited|yes yes yes! happy!!
excited|this calls for a celebration! *spins wildly*
calm|that's lovely. i'm happy for you.
calm|mm. enjoy it slowly, okay?
calm|good. let it settle in, like warm tea.
sleepy|mm… that's nice… *sleepy smile*
sleepy|yay… *tiny yawn* …happy for you.
sad|i'm glad one of us is happy. that helps me too.
sad|that's nice. it cheers me up a little.
grumpy|hmph. well. good for you. …really, i mean it.
grumpy|okay, that's nice. i'm still grumpy, but nice.
anxious|oh good. that makes me feel better too.
curious|ooh, what made you happy? tell me!
curious|what kind of happy? fizzy happy or warm happy?
shy|…that's nice. i'm happy too.
bold|of course you're happy! you're awesome!
playful|happy dance! *wiggles* join me!
playful|happy? prove it! do a twirl!
serious|i'm glad. you deserve good days.
stranger|oh, that's nice. i'm glad.
friend+|that makes my whole day, friend.
best+|your happy is my happy. that's how it works with us.
devoted|seeing you happy is everything to me.
|yay, {playerName}! that's wonderful!
|i'm so happy you're happy, {playerName}.
|happy {playerName} is the best {playerName}.
morning|what a lovely start to the day!
day|a happy afternoon! the best kind.
evening|a happy evening is a cozy evening.
night|a happy night means sweet dreams.
rain|happy even in the rain? that's the best kind.
snow|happy in the snow! like a snow-bunny.
petals|happy with petals falling! it's like a movie.
witch|happy! my hat's doing a little jig.
|that's so nice. let's save this feeling for a rainy day.
|happiness looks so good on you.
|good! i'll be happy right next to you.
|i love your happy news.
|you make happy look easy.
|tell me again, it's nice to hear twice.
|oh, i'm so glad. really.
|i'm putting a gold star next to today.
|let's sit here and be happy together.
|that sounds lovely. you sound lovely.
|you're shining like a little lantern.
|that's the kind of thing i hope for you.
|happy you, happy me, happy hollow.
|yay! that's so good to hear.
|i'm doing a happy hop for you. *hop*
|good things for good people.
|you make the hollow brighter when you're happy.
|ooh! happy is my favourite flavour.
|let's make today even better.
|i'm so glad you told me.
|tell me about the {emotionMentioned} bit!
|i'm happy you're happy. i keep saying it. it's true.
|yes! that's how it should be.
|i'll remember this when you're sad, so i can remind you.
|you deserve every bit of it.
|your happy bounced right over here.
|this is the best thing i've heard today.
`},
feel_sad: { min: 100, lines: `
|oh no. i'm sorry. i'm here.
|come sit with me. you don't have to talk.
|that sounds really hard.
|*gently holds your hand*
|it's okay to be sad. i'll stay.
|do you want to tell me about it? or should i just be quiet with you?
|i'm sorry you're feeling that way.
|sad days are heavy. let me carry a little.
|*leans against you* i'm here.
|you don't have to be okay right now.
|i wish i could make it better. can i try a hug?
|that's a lot to feel. you're doing okay.
|it's alright. let it out.
|i'm right here. not going anywhere.
|sometimes things are just sad. that's allowed.
|i'll make you a cup of pretend tea. with honey.
|*wraps my capelet around you*
|you're not alone in it. i promise.
|i'm sorry. i'm really sorry.
|can i sit closer? okay.
|rain doesn't last forever. even inside rain.
|you can be sad here. the hollow doesn't mind.
|i'll keep you company until it feels lighter.
|that's okay. we can just breathe for a bit.
|you're important to me. even sad you.
|i'd give you my best pebble if it would help.
|sad isn't forever. even when it feels like it.
|i'm listening. whenever you're ready.
|what can i do? anything.
|do you want a distraction or a hug? or both?
|i'll hum something soft for you. hmm hmm…
|you don't have to explain. i get it.
|it's okay to cry. i cry about little things all the time.
|sending you a big warm firefly hug.
|you're doing your best. that's enough.
|i'm proud of you for telling me.
|i'll be your blanket today.
|be gentle with yourself, okay?
|one step at a time. or no steps. just sitting.
|i care about you. that's all i've got, but it's real.
happy|oh… i'm sorry. let me share some of my happy with you.
happy|here, take some of my sunshine. i've got plenty today.
excited|oh! oh no. okay. calming down. i'm here for you.
calm|mm. i'm here. we can sit quietly.
calm|breathe with me. in… and out. there.
sleepy|*wakes up* oh no. i'm awake. tell me.
sleepy|i'm sleepy but i'm here. come rest with me.
sad|i'm sad too. let's be sad together. it's less lonely.
sad|we can be two raindrops on the same window.
grumpy|who made you sad? i'll be grumpy at them.
grumpy|hmph. the world should be nicer to you.
anxious|oh no. is there anything i can do? anything?
curious|what happened? only if you want to share.
shy|…i'm here. *quietly sits next to you*
shy|i'm not good with words. but i'm here.
bold|i'll fight the sad away! okay, i'll hug it away.
bold|you're tougher than you feel right now. i know it.
playful|want me to do something silly? it might help a little.
playful|i'll make a funny face. *makes the softest funny face*
serious|that's valid. it's okay to feel it.
serious|take the time you need. i'll be here.
stranger|i don't know you well, but i'm sorry. i'll stay.
friend+|you've got me. always.
friend+|friends sit with friends on sad days.
best+|you're my best friend. i'll be right next to you.
devoted|whatever it is, i love you through it.
|i'm so sorry, {playerName}.
|{playerName}, you can tell me anything.
|i'm here, {playerName}. right here.
morning|a sad morning is hard. let's take it slow.
evening|let's let the evening be soft for you.
night|sad nights are the longest. i'll keep watch.
rain|even the sky is crying with you. you're not alone.
snow|let's wrap up warm. the cold makes sad feel bigger.
witch|i'd cast a cheering spell if i knew one. i'll just hug you.
|i hope tomorrow is kinder to you.
|you're allowed to feel this.
|i'll be the little light until it's brighter.
|that sounds like it hurts. i'm sorry.
|you can stay here as long as you want.
|let's watch the fireflies for a bit. no talking needed.
|i'm saving you the softest patch of moss.
|i wish i could fix it. i can't. but i can stay.
|you're so much more than this sad moment.
|thank you for trusting me with it.
|let's be quiet together.
|*passes you a flower* for you. that's all.
|whenever you're ready, i'm still here.
|i'll be gentle. you be gentle too.
|it's okay. it's okay. it's okay.
|i'm sorry. hug? hug.
|i'm keeping you company until the grey bit passes.
|maybe we could do something tiny and nice? like look at a cloud.
|the {emotionMentioned} feeling will get smaller. i promise.
|you don't need to smile for me.
|you matter so much. remember that.
|i'll sit here and be soft for you.
|sad is heavy. let's share it.
|i've got you.
|*pats your head very gently*
|let's take a tiny break from the world.
|i'm right beside you. look, my hat's touching your shoulder.
|you did nothing wrong by feeling sad.
`},
feel_angry: { min: 100, lines: `
|oh no. what happened?
|that sounds really frustrating.
|you're allowed to be angry.
|grr! i'm angry for you too.
|want to stomp around a bit? i'll stomp with you.
|let it out. i won't mind.
|that's not fair. i'd be cross too.
|deep breaths. in through the nose, out through the hat.
|i'm on your side.
|who was it? i'll give them a stern look.
|ugh, i'm sorry. that sounds awful.
|you can be grumpy here. it's a safe place for grumps.
|let's yell into a mushroom. it won't tell.
|that would make me huffy too.
|i'll be quiet while you're cross. or loud with you. your choice.
|anger is just a feeling with its boots on.
|wanna punch a pillow? i have moss. punch the moss.
|it's okay. take your time cooling down.
|i hear you. that's really annoying.
|want me to distract you with something silly?
|that sounds like a lot. i'm sorry.
|you're not wrong to be upset.
|let's count to ten. one… two… okay i'm bored. eleven! better?
|your feelings make sense.
|hmph! on your behalf. hmph!
|i'd be fuming. fuming!
|okay. tell me everything. i'm ready to be outraged.
|i'll make a tiny angry face with you. *grr*
|you can vent. i'm a good listener.
|ugh, people. and things. and stuff.
|let the angry out so the cozy can come back in.
|i'll sit right here while you simmer down.
|cross is okay. cross is a normal feeling.
|i'm sorry it got under your skin.
|stomp stomp stomp. there, i helped.
|i'll be your little angry companion. *crosses arms*
|you don't deserve that.
|grr. bleh. phooey. there, i said it for you.
|want to talk about it or think about something else?
|that's so unfair. i'm frowning about it.
happy|oh no! okay, my happy can wait. tell me what happened.
excited|ooh, angry energy! let's turn it into running energy!
calm|breathe with me. slow. the anger can float away.
calm|it's alright. the moss is calm. let's borrow some.
sleepy|*wakes up* who made you mad? i'll be grumpy at them. sleepily.
sad|i'm sorry. angry is hard. sad is hard too.
grumpy|ooh, finally, someone grumpy like me. let's grump together.
grumpy|we can be grumpy buddies. grump grump.
anxious|oh… okay… i'm a bit scared of angry. but i'm here.
curious|what happened? i want to understand.
shy|…i'm sorry. *quietly offers a flower*
bold|let's go tell them off! …nicely. firmly.
bold|anger can be fuel! let's use it for something!
playful|want to throw pinecones at a tree? it's very satisfying.
playful|make your angriest face. *makes mine* see? mine's funnier.
serious|that's understandable. what do you need right now?
tidy|let's organise the angry thoughts. one at a time.
messy|let's make a big mess about it! then feel better!
stranger|oh. um. i'm sorry you're angry. i'll stay out of the way.
friend+|i'm with you. always on your side.
best+|whatever it is, i've got your back.
devoted|nobody gets to make my favourite person angry.
|i'm sorry, {playerName}. that's not fair.
|{playerName}, you're allowed to be mad.
morning|ugh, an angry start. let's fix the rest of the day.
evening|let's not let it follow you into the evening.
night|let it go before bed, okay? sleep's better without it.
rain|let the rain wash some of it off.
witch|i'd turn them into a frog. i can't. but i'd want to.
|anger means something mattered to you.
|let's take a big breath together. ready? hhhhhh.
|i'm proud of you for telling me instead of keeping it in.
|you're still lovely when you're angry.
|okay! now let's think of the nicest thing ever. a puppy in a teacup.
|let's walk it off. circle the hollow with me.
|i'll make you a calming tea. pretend tea, but still.
|it's okay. be cross. then be cozy.
|that would grind my gears. if i had gears.
|we can sit here until it's smaller.
|i don't like it when things upset you.
|i'll be the calm one. you be the stormy one. we'll balance.
|i'm on team you. always.
|hmph, i'd have said something too.
|i hope it gets better soon.
|okay. one big stomp. ready? STOMP. better?
|i'll hold your hat while you're angry. you don't have a hat. i'll hold your hand.
|you're not alone in being annoyed.
|let's put the angry in a jar and close the lid.
|i'm sorry. that would make anyone grumpy.
|you're allowed to be upset about upsetting things.
|that sounds like it really got to you.
|i'm sorry. you didn't deserve that.
|let's sit with it until it's smaller.
|i'll hold the grumpy for a bit. give it here.
|okay. breathe out the cross bits.
|i'd have huffed so hard my hat flew off.
|hmph! i'm on your team. fully.
|ugh. that's the worst kind of annoying.
|angry is a storm. storms pass.
|sit with me. let's watch the clouds be calm at you.
|you can be mad and still be lovely.
|i'll stand guard while you cool off.
|we could go stomp on some crunchy leaves.
`},
feel_anxious: { min: 100, lines: `
|hey. it's okay. breathe with me.
|in… two… three. out… two… three. there.
|i'm right here. you're safe in the hollow.
|that sounds scary. i'm sorry.
|you don't have to figure everything out right now.
|let's do one tiny thing at a time.
|*holds your hand* we've got this.
|worries are loud, but they're not always right.
|you've gotten through hard things before. you'll get through this.
|it's okay to be nervous. it means you care.
|look at the fireflies with me for a bit. slow ones.
|you're doing better than you think.
|i'm not going anywhere.
|let's name five things we can see. moss. sky. my hat. you. a mushroom.
|whatever happens, i'll still be here.
|your worries can sit over there. we'll sit here.
|it's alright. one breath at a time.
|you're braver than the worry says.
|i get nervous too. my braids twitch.
|let's make the world small for a minute. just this hollow.
|want me to talk about something silly? like ducks?
|you're not alone with it.
|that's a lot to carry. put some down here.
|i believe in you. a whole hat's worth.
|the scary thing is smaller than it looks. i think.
|*gently pats your back*
|let's slow everything down.
|you're okay right now. right here, right now, you're okay.
|what's the smallest next step? just that one.
|i'll be your calm friend. i'm very calm. *is wobbling* mostly.
|it'll be okay. and if it's not, i'll still be here.
|you don't have to be perfect.
|whatever it is, you've prepared more than you think.
|let's breathe like the wind. slow and long.
|worry is just your heart trying to protect you. it's being a bit much.
|you can tell me the worry. sometimes saying it makes it smaller.
|you're safe here. nobody's rushing you.
|i'll hum while you settle. hmm…
|nervous means it matters. that's a good thing, sort of.
|it's okay. i'm proud of you for trying.
happy|here, borrow some of my calm happy. it's free.
excited|oh! okay, slowing down. we're slowing down together.
calm|mm. feel how quiet the hollow is? let it in.
calm|nothing is happening right now. just us and the moss.
sleepy|it's okay… everything's slow and sleepy here… breathe…
sad|i'm feeling a bit wobbly too. let's be wobbly together.
grumpy|worries are rude. i'm grumpy at them for you.
anxious|i'm nervous too. let's hold hands and be nervous together.
anxious|okay. we'll both breathe. in… and out. better? a bit?
curious|what's worrying you? maybe we can untangle it.
shy|i get scared too… you're not alone.
bold|you can do this. i know it. i'd bet my hat on it.
bold|worry? pfft. we'll face it together.
playful|let's tell the worry a joke. maybe it'll laugh and leave.
serious|let's think it through calmly. what's in your control?
tidy|let's put the worries in a neat little list. then one at a time.
stranger|oh… i'm sorry. you can stay here a while if you like.
friend+|i'm with you. every step.
best+|you've got me. we can face anything.
devoted|i'd hold every worry for you if i could.
|{playerName}, you're going to be okay.
|i believe in you, {playerName}.
morning|it's a new morning. new chances.
evening|let's let the evening be gentle.
night|nights make worries bigger. they'll shrink by morning.
rain|listen to the rain. it's slow. let's be slow like it.
mist|even in fog, the path is still there.
witch|i'm putting a little protection charm on you. *taps your nose*
|it's going to be okay. i really think so.
|you can take a break from worrying. i'll keep an eye on things.
|nothing has to be fixed right this second.
|small steps. tiny ones. witch-sized steps.
|you're doing so well, honestly.
|look, a firefly. follow it with your eyes. slow… there.
|i'm proud of you no matter how it goes.
|let's be cozy until the worry gets bored.
|you are not your worries.
|i'll remind you later how brave you were.
|everything's softer here. stay a bit.
|whatever happens, you'll still be you. and i like you.
|i'm sending you calm. *wiggles fingers* that's calm magic.
|you don't have to carry it all alone.
|be kind to your nervous heart. it's trying.
|one breath. then another one. that's all.
|let's think of something that makes you smile.
|i believe in you more than i believe in mushrooms. that's a lot.
|it's okay. i've got you.
|you're doing better than the worry thinks.
|let's make a tiny plan. just the first step.
|feel your feet on the ground. there. steady.
|it's okay to not know how it'll go.
|i'll be your anchor for a bit.
|the worry is loud, but i'm louder. hello!
|you've handled scary things before. you can again.
|whatever happens next, you're still wonderful.
|let's breathe like the mushrooms. very slowly.
|wrap up in a blanket. pretend it's my capelet.
|worries look bigger at night. they shrink in the morning.
|i'm holding your hand. well, i'm trying.
|nothing to fix right now. just breathe.
|i'm sending calm your way. little calm sparkles.
|you are safe. you are here. you are okay.
|i'm right next to you. the whole time.
`},
}};
