// Combinatorial fragments. Openers go before a reply, closers after it, and cores are complete
// standalone lines used to build a fresh reply when every template has been used recently.
// Personal quirks (pre: / post: / solo:) are dealt out to each character, 45 per character.
export default {
groups: {
openers: { min: 60, lines: `
|oh!
|hm.
|ooh.
|ah.
|well,
|hehe.
|huh.
|mm.
|oh, hey.
|wait.
|okay, so…
|hmm, let me think.
|*tilts head*
|*blinks*
|*tips hat*
|*fidgets with braid*
|*small hop*
|*hums*
|eep!
|aha.
|oh my.
|ooh, okay.
|right, right.
|*taps chin*
|honestly?
|you know what?
|psst.
|listen.
|oh, um.
|*gasp*
|alright, alright.
|hehe, okay.
|mm-hm.
|so!
|ah, yes.
|*straightens hat*
|*wiggles fingers*
|okay okay.
|oh, you.
|*leans in*
|*thinks very hard*
|whoa.
|heh.
|ohh.
|*squints*
|*nods slowly*
|*brushes moss off sleeve*
|um.
|hm hm.
|*twirls*
|ahem.
|*sniffs*
|aw.
|*rubs eyes*
|okie.
|ooh ooh.
|*kicks a pebble*
|*peeks out from under hat*
|*bounces on toes*
|*stretches*
happy|yay!
happy|hee hee!
excited|ooh ooh ooh!
excited|*bounces*
calm|mm, well.
sleepy|*yawn*
sleepy|mmnh…
sad|*sniff*
sad|ah… well…
grumpy|hmph.
grumpy|ugh.
anxious|w-wait.
anxious|*jumps a little*
curious|hmm? hmm!
curious|wait, wait.
shy|so, uh…
shy|*hides behind hat*
bold|ha!
playful|tada!
playful|boop!
serious|right.
witch|*a tiny spark pops*
critter|*chirp*
`},
closers: { min: 60, lines: `
|what do you think?
|right?
|don't you think?
|hehe.
|*happy sigh*
|anyway.
|that's what i think, at least.
|you know?
|isn't that nice?
|just saying.
|*hums*
|or maybe not. who knows.
|i think.
|probably.
|hm hm.
|*twirls braid*
|that's all.
|how about you?
|what would you do?
|tell me yours?
|*smiles*
|it's true.
|cross my heart.
|i'm pretty sure.
|i read it in a dream.
|*nods to self*
|ta-da.
|so there.
|the end.
|*wiggles*
|right? right.
|that's my opinion.
|ask the moss if you don't believe me.
|you can quote me.
|*tips hat*
|mm.
|or something like that.
|i might be wrong. i'm often wrong.
|*giggles*
|hm!
|that's the witch's truth.
|just a thought.
|… *hums again*
|anyway, how are you?
|now you know.
|*looks at you hopefully*
|i like that idea.
|okay, that's all i've got.
|isn't that funny?
|*does a tiny spin*
|isn't it?
|*pats your hand*
|that's something.
|hehe, sorry.
|i'm glad i told you.
|now i want a snack.
|*sigh*
|you get it.
|that's the plan, anyway.
|*boop*
happy|yay!
happy|*happy wiggle*
excited|isn't that amazing?!
excited|wow!
calm|mm, yes.
sleepy|*yawn*… anyway.
sleepy|zzz… sorry.
sad|*sniff*
grumpy|hmph.
anxious|is that okay?
curious|why is that, do you think?
curious|i wonder…
shy|…um, yeah.
bold|obviously!
playful|nyeh!
serious|indeed.
witch|witch's honour.
critter|*chirp chirp*
`},
cores: { min: 150, lines: `
|i like talking to you.
|you're nice to have around.
|the hollow feels cozy today.
|i was just thinking about that.
|you always say interesting things.
|i'm glad you're here.
|i think i understand.
|that makes me smile.
|i'll remember that.
|you make the day nicer.
|that's a good thought.
|i feel cozy.
|the moss agrees with you.
|i'm all ears.
|let's sit here a while.
|everything's a bit sparkly right now.
|i don't know what to say, but i'm happy.
|you're full of surprises.
|i'm listening.
|i like this.
|the fireflies are listening too.
|it's nice, just being here.
|i've been waiting to talk to you.
|that's a nice way to put it.
|my hat likes you.
|i feel warm inside.
|you're very good company.
|that's something to think about.
|i'm learning so much.
|let's keep talking.
|i'm happy you told me.
|you make me feel brave.
|i want to hear more.
|that makes sense to me.
|i'll keep it in my hat.
|i'm right here.
|we're a good team.
|that's my favourite kind of thing.
|today's a good day for it.
|i like the way you think.
|i hope you're having a nice day.
|you're very kind.
|i feel like humming.
|the sky is pretty right now.
|that's so you.
|i've never thought about it like that.
|everything's better with you here.
|i like this little moment.
|my braids are happy.
|i think you're wonderful.
|that sounds lovely.
|the hollow is peaceful.
|i'm a lucky witch.
|it's nice to be heard.
|let's do something fun soon.
|i'll think about it while i nap.
|that's a cozy thought.
|you're good at this.
|i'm happy right now.
|i like small things like this.
|my tummy says hi.
|i want to remember this.
|that's a thought with sparkles on.
|i'm keeping that one.
|you're my favourite visitor.
|i might write a song about that.
|the grass is swaying for you.
|you make the hollow brighter.
|i feel like a warm biscuit.
|i'm a little bit in awe.
|it's a {timeOfDay} sort of thought.
|i'll think about that under the stars.
|let's be cozy together.
|the mushrooms would like you.
|that tickles my brain.
|i like your words.
|it's like a little present.
|you're very thoughtful.
|i'll ask the moon about that later.
|i'm all fizzy now.
|that made my hat tilt.
|i'm glad we're friends.
|the world is full of nice things.
|let's look at the sky together.
|i've got a good feeling about today.
|you always know what to say.
|i feel very seen.
|it's like a hug made of words.
|that sounds like an adventure.
|i'm curious now.
|i'll keep you company.
|my heart's doing a little dance.
|that's good news.
|i'm proud of you.
|life is funny like that.
|you're a good egg. i was an egg once.
|let's take it slow.
|everything will be okay.
|you can tell me anything.
|i love the little things.
|that's a lovely idea.
|i'm happy to just listen.
|i think you're right.
|i think about stuff like that too.
|you're very clever.
|i want to know everything about you.
|that's worth a gold star.
|the {weather} suits today.
|i'm thinking about {favFood} now. sorry.
|i bet {favThing} would agree.
|let's make today a good one.
|i like when you visit.
|it's quiet and nice.
|we should do this more.
|you've made me curious.
|my thoughts are all fluffy.
|that's a very hollow thing to say.
|i think the hollow likes you too.
|it's the little things.
|i'll treasure that.
|i'm going to hum about this later.
|let's be silly sometime.
|that sounds like a nice plan.
|i'm a small witch, but i'm listening big.
|you have a good heart.
|that sounds just right.
|i hope the fireflies heard that.
|i'm going to smile about that later.
|the world is softer today.
|that's a good kind of strange.
|my day is better already.
|you're a bright spot.
|i'll remember you said that.
|what a nice thing.
|i'm all cozy inside.
|you make everything feel possible.
|let's keep each other company.
|i've decided that's a good thing.
|you're a puzzle. a nice one.
|it's a good day to be a witch.
|i like the way the light is.
|i'll write that on a leaf.
|everything's just right.
|i'm glad i hatched here.
|i'm happy we met.
|my hat just did a little wiggle.
happy|i'm so happy right now!
happy|everything's lovely today!
excited|i'm so excited i could pop!
excited|let's do everything!
calm|everything's calm and slow.
calm|it's peaceful here.
sleepy|i'm a little sleepy, but i'm here.
sleepy|everything's soft and dreamy.
sad|i'm a bit quiet today.
sad|it's a grey sort of day inside.
grumpy|i'm grumpy, but i'm listening.
grumpy|i could use a snack.
anxious|i'm a little jumpy today.
anxious|it's nice when you're close by.
curious|i have so many questions.
curious|i wonder about everything.
shy|i'm not very good with words.
bold|i'm ready for anything!
playful|let's be silly!
serious|i'm taking this seriously.
witch|my magic feels tingly today.
critter|*happy chirps*
`},
},
quirks: `
post: ~♪
post: , hm hm.
post: , i think.
post: … *hums*
post: , ehehe.
post: , okay?
post: ! wheee.
post: , mm-hm.
post: , honest.
post: . witch's honour.
post: , y'know?
post: … probably.
post: , tee-hee.
post: , mostly.
post: … i think so, anyway.
post: , ish.
post: ! ♡
post: , or so the moss says.
post: , cross my braids.
post: . *nods firmly*
post: , teehee.
post: , hmm hmm.
post: ~ ☆
post: , fwoo.
post: , bloop.
post: . that's that.
post: , fizz.
post: , my hat agrees.
post: , pip pip.
post: , sort of.
pre: ehehe,
pre: oho,
pre: hmmmm,
pre: oh-ho,
pre: welp,
pre: aha,
pre: ooh-hoo,
pre: soooo,
pre: well well,
pre: *snaps fingers*
pre: hm hm,
pre: listen listen,
pre: pfft,
pre: eep,
pre: ah ha ha,
pre: oh me oh my,
pre: tch,
pre: hum,
pre: oof,
pre: aaand…
pre: okie dokie,
pre: hehe, so,
pre: ooh la la,
pre: by my hat,
pre: goodness,
pre: moss and stars,
pre: heavens,
pre: fiddlesticks,
pre: oh, pumpkin,
pre: *adjusts hat importantly*
solo: *boop*
solo: {slang}!
solo: as my nana-witch says, moss before toss.
solo: *sparkle*
solo: hm hm hm~
solo: *does the little hat tip*
solo: that's very {slang} of you.
solo: *wiggles toes*
solo: mossy-mossy.
solo: tra-la.
solo: *tiny curtsy*
solo: oh, that's a {slang} if i ever heard one.
solo: *sniffs a flower*
solo: wheeze. hehe.
solo: *spins once*
solo: jinkies. that's not mine. i borrowed it.
solo: *pats hat*
solo: bloop bloop.
solo: *happy sway*
solo: by the light of the fireflies!
solo: oh, sweet {favFood}.
solo: *taps nose twice* that means yes.
solo: goodness gracious, great balls of moss.
solo: *flicks braid over shoulder*
solo: hm. very {slang}.
solo: *makes a tiny "pop" sound*
solo: *hat wobbles*
solo: pip!
solo: *small victory pose*
solo: ooh, {favColor} thoughts.
solo: *rubs hands together*
solo: witchy-witchy.
solo: *counts on fingers*
solo: *squeaks*
solo: fiddle-dee-dee.
solo: *does jazz hands*
solo: sparkle sparkle.
solo: mm, cozy.
solo: *beams*
solo: hush now, mushrooms.
solo: *straightens collar*
solo: *mouths "wow"*
solo: (that was a {slang} moment.)
solo: *thumbs up*
solo: *hums the hollow song*
solo: hehe, {learned}.
solo: *peeks at you*
solo: pom pom.
solo: bibbity.
solo: *blows a strand of hair off face*
solo: oh, crumbs.
solo: *bounces*
solo: tickety-boo.
solo: *taps hat brim*
solo: lovely-lovely.
`,
};
