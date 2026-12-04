// Item reactions, part 1: noticing something new, eating, playing.
// Spoken by the character about a spawned item; {itemName} is always filled ("the rubber duck" style names are avoided — it's the bare noun).
export default { groups: {
react_new: { min: 100, lines: `
|what's that?
|oh. a {itemName}.
|…? a {itemName}?
|where did that come from?
|huh. that wasn't there before.
|is that… a {itemName}?
|what's that? what's that?
|something new!
|oh! hello, {itemName}.
|a {itemName} just appeared. normal day.
|did you do that?
|ooh. what is it?
|wait. what.
|hm? a {itemName}?
|there's a {itemName} now.
|i blinked and there was a {itemName}.
|who ordered a {itemName}?
|it just… popped.
|that's new.
|a {itemName}. for me?
|oh! oh! a {itemName}!
|i didn't see that coming. literally.
|is it alive?
|it's very {itemName}-shaped.
|hello? are you new here?
|the moss made a {itemName}. or you did.
|one {itemName}, fresh from nowhere.
|…i'm going to look at it.
|can i go see?
|is that for me or for the hollow?
|a {itemName}! i've read about those.
|that's the most {itemName} thing i've ever seen.
|it smells like magic. and {itemName}.
|um. hi?
|what do we have here…
|a wild {itemName} appears.
|did a {itemName} just fall out of the sky?
|i'll investigate. professionally.
|something sparkled and now there's a {itemName}.
|is it supposed to be here?
|ooh, mystery object.
|i should name it. later.
|eep! oh. it's just a {itemName}.
|it's so… there.
|a {itemName}. noted.
|was that you? that was you.
|you made a {itemName}! how?
|my hat tingled. that means something's arrived.
|a present? maybe a present.
|i'm not scared. just looking. from here.
|ooh. let me see let me see.
|is that a real {itemName}?
|i've never met a {itemName} before.
|there's a new friend. it's a {itemName}.
|it came with a little pop!
|that was a good pop.
|i heard a pop. now: {itemName}.
|what does a {itemName} do?
|hm. i have questions for that {itemName}.
|wow.
|(surprised)…! a thing!
|(surprised)hm? what now?
|oh, neat.
|okay. a {itemName}. sure.
|a {itemName}? here? now?
|everybody look, a {itemName}.
|that {itemName} wasn't in my plans today.
|it looks like it's waiting for me.
|i think it's looking at me.
|i'll walk over. slowly. casually.
|you know what this hollow needed? a {itemName}.
|my notebook says nothing about {itemName}s.
shy|…oh. a {itemName}. i'll look from here.
shy|um… is it friendly?
shy|*peeks* …what is that?
bold|a {itemName}! out of my way, i'm inspecting!
bold|ha! i'll handle this {itemName}.
playful|ooh, is it a game? is the {itemName} a game?
playful|tag! the {itemName} is it.
serious|interesting. a {itemName}. let me examine it.
serious|hm. origin unknown. inspecting.
tidy|oh. where does a {itemName} go? does it have a spot?
messy|ooh, more stuff! i love more stuff.
curious|what IS that? i need to know.
curious|a {itemName}! what's it made of? how heavy? why?
happy|ooh, a {itemName}! today keeps getting better.
excited|A {itemName}?! oh my gosh!
calm|oh. a {itemName}. how nice.
sleepy|mm? …a {itemName}? …okay…
sleepy|*squints* is that a {itemName} or a dream?
sad|…oh. a {itemName}. that's kind of nice.
grumpy|hmph. a {itemName}. fine. i'll look.
anxious|w-what is that? is it okay?
anxious|eep. a {itemName}. is it safe?
stranger|oh. is that yours?
friend+|you brought a {itemName}! you always bring fun things.
best+|a {itemName}! you know me so well.
devoted|you made a {itemName} appear just for me, didn't you.
night|a {itemName}, glowing in the dark. or not glowing. still nice.
morning|a morning {itemName}! fresh.
rain|a {itemName} in the rain. it'll get all drippy.
snow|a {itemName} in the snow. brr, little guy.
witch|a {itemName}! did my spell do that? no. you did.
witch|hm. that's not one of my spells.
critter|*sniff sniff* {itemName}?
`},
react_food: { min: 100, lines: `
|(eat)nom.
|(eat)mm! {itemName}!
|(eat)this {itemName} is so good.
|(eat)*munch munch*
|(eat)yum. thank you.
|(eat)ooh, crunchy.
|(eat)that was a good {itemName}.
|(eat)i love {itemName}.
|(eat)the best {itemName} i ever had. also the only one today.
|(eat)nom nom nom.
|(eat)*happy chewing*
|(eat)is it okay if i eat all of it? too late.
|(eat){itemName}. my favourite flavour of {itemName}.
|(eat)mmmh. warm tummy.
|(eat)that hit the spot.
|(eat)i was SO hungry.
|(eat)mm. tastes like a good day.
|(eat)i saved none for you. sorry.
|(eat)you can't have any. it's in me now.
|(eat)*crumbs everywhere*
|(eat)perfect. ten out of ten {itemName}s.
|(eat)that's my snack. mine.
|(eat)ooh, it's still warm.
|(eat)so good i forgot to breathe.
|(eat)*chomp* …delicious.
|(eat)food! the best kind of thing.
|(eat)i will remember this {itemName} forever.
|(eat)you're the best snack-maker.
|(eat)mm. needs more {itemName}.
|(eat)thank you for the {itemName}!
|(eat)that was so yummy my hat wiggled.
|(eat)i ate it too fast. no regrets.
|(eat)nibble. nibble. gone.
|(eat)hehe, crumbs on my nose.
|(eat)i'll have seconds. if there are seconds.
|(eat)mmm. cozy.
|(eat)this {itemName} tastes like friendship.
|(eat)all gone!
|(eat)*licks fingers* sorry. manners.
|(eat)oh, that's good. that's really good.
|(eat)i'm putting this {itemName} on my list of favourite things.
|(eat)the {itemName} was very brave. and tasty.
|(eat)*contented sigh*
|(eat)i feel like a new witch.
|(eat)my tummy says thank you.
|(eat)mm, sweet.
|(eat)mm, salty. or… mm.
|(eat)it melted in my mouth.
|(eat)i was going to share. then i didn't.
|(eat)happy belly, happy hollow.
|(eat)food is magic you can eat.
|(eat)ah. that's better.
|(eat)food tastes better when someone gives it to you.
|(eat)hm. eating a {itemName} at a time like this. perfect.
|(eat)i'll eat slowly. *eats quickly*
|(eat)crunchy outside, cozy inside.
|(eat)is there a {itemName} club? i'd join.
|(eat)you know what goes well with {itemName}? more {itemName}.
|(eat)my compliments to the chef. you.
|(eat)*hums while eating*
happy|(eat)mm! i'm so happy and so full!
excited|(eat)OMNOMNOM. sorry. so good!
calm|(eat)mm. slow bites. nice.
sleepy|(eat)*sleepy munching* … mm …
sleepy|(eat)snack… then nap…
sad|(eat)…this helps. thank you.
grumpy|(eat)hmph. …okay, it's good. thank you.
grumpy|(eat)i'm less grumpy now. food does that.
anxious|(eat)eating makes me feel calmer. thank you.
curious|(eat)i wonder how they make {itemName}. mm.
shy|(eat)…*small nibbles*… thank you.
bold|(eat)i ate it in three bites! new record!
playful|(eat)i'm a {itemName} monster. rawr. nom.
serious|(eat)a well-balanced snack. thank you.
tidy|(eat)i'll eat neatly. mostly. a crumb escaped.
messy|(eat)*crumbs absolutely everywhere* worth it.
stranger|(eat)oh. thank you. that's kind.
friend+|(eat)you always know when i'm hungry.
best+|(eat)my best friend makes the best snacks.
devoted|(eat)you feed me and talk to me and i just… thank you.
morning|(eat)breakfast {itemName}! a good start.
night|(eat)a midnight snack! shh.
evening|(eat)dinner time? dinner time.
rain|(eat)snack in the rain. cozy.
snow|(eat)warm food on a snowy day. perfect.
witch|(eat)a witch needs her snacks. for magic reasons.
critter|(eat)*happy squeaks while munching*
|(eat){playerName}, this is so good.
|(eat)thank you, {playerName}. my tummy is happy.
|(eat)a {itemName} a day keeps the grumpies away.
|(eat)i'm going to tell the moon about this {itemName}.
|(eat)that was the right amount of {itemName}. which is all of it.
|(eat)i might be part {itemName} now.
|(eat)ahh. snack complete.
|(eat)okay, i'm ready for adventures again.
|(eat)i think that {itemName} was made with love.
|(eat)that {itemName} didn't stand a chance.
|(eat)chewing noises. sorry. happy chewing noises.
|(eat)if i had a tail it would wag.
|(eat)i'd write a poem about this {itemName} but my mouth is full.
|(eat)every bite was better than the last one.
|(eat)tiny feast for a tiny witch.
|(eat)i think i just became a {itemName} expert.
|(eat)is it rude to hum while eating? *hums anyway*
`},
react_toy: { min: 100, lines: `
|(playful)a {itemName}! let's play!
|(playful)boing!
|(playful)catch! no wait, i catch.
|(playful)i'm play!
|(playful)wheee!
|(playful)again! again!
|(playful)this {itemName} is the best toy.
|(playful)look what i can do!
|(playful)hehe! it moved!
|(playful)watch this!
|(playful)i'm very good at {itemName}.
|(playful)*bonk* hehe.
|(playful)best. toy. ever.
|(playful)play with me!
|(playful)you play too! come on!
|(playful)i invented a game. it's called {itemName}.
|(playful)the rules are: there are no rules.
|(playful)ha! i win!
|(playful)i don't know the rules but i'm winning.
|(playful)round two!
|(playful)faster! faster!
|(playful)*giggle* it tickles.
|(playful)i could do this all day.
|(playful)okay one more time. and one more.
|(playful)this is so fun.
|(playful)it went boing and i went boing.
|(playful)i'm a {itemName} champion.
|(playful)you throw, i fetch? no wait.
|(playful)look, a trick!
|(playful)that was a good one.
|(playful)hehe. again?
|(playful)the {itemName} likes me.
|(playful)okay, this {itemName} is my new best friend. after you.
|(playful)i'm going to play until i'm dizzy.
|(playful)whoa. whoa. okay. i'm fine.
|(playful)it ran away! i'll get it!
|(playful)come back here, {itemName}!
|(playful)ha, gotcha.
|(playful)that's the most fun i've had all day.
|(playful)i'm getting really good at this.
|(playful)i need a team. you're on my team.
|(playful)it's my turn. it's always my turn.
|(playful)i bet i can do it with my eyes closed. oof.
|(playful)*tumbles* i'm okay!
|(playful)ready? set? play!
|(playful)toys are just friends who don't talk.
|(playful)i play, therefore i am.
|(playful)you make the best toys.
|(playful)let's play {itemName} forever.
|(playful)best game in the hollow.
|(playful)i made up a dance for the {itemName}.
|(playful)you can play too! i'll let you win. maybe.
|(playful)hop! hop! hop!
|(playful)this is serious business. very serious. hehe.
|(playful)the {itemName} and i are a team now.
|(playful)i'm keeping score. i'm at a hundred.
|(playful)that one counted!
|(playful)ha! did you see that?
|(playful)okay, okay, i'm getting tired. one more.
|(playful)i love it when things bounce.
happy|(playful)this is the happiest i've been since… earlier!
excited|(playful)AGAIN! AGAIN! AGAIN!
calm|(playful)a gentle game. nice and easy.
sleepy|(playful)…play… a little… *yawn*
sleepy|(playful)one round. then a nap.
sad|(playful)…okay. playing helps a bit.
grumpy|(playful)fine. one game. …okay, it's fun.
anxious|(playful)is it okay if i play? okay. hehe.
curious|(playful)how does it bounce like that? again!
shy|(playful)…can i play with it? …hehe.
bold|(playful)stand back. i'm a professional.
playful|(playful)toy! toy! toy! best day!
serious|(playful)i'm studying it. through play. it's science.
tidy|(playful)we'll put it back after. promise.
messy|(playful)i'm going to roll it everywhere!
stranger|(playful)um… can i play with this?
friend+|(playful)play with me, friend!
best+|(playful)you and me and the {itemName}. perfect.
devoted|(playful)every game is better with you watching.
night|(playful)night games are the best games.
morning|(playful)morning play! good for the legs.
rain|(playful)splashy play!
snow|(playful)snow play! it's slippy!
witch|(playful)i could magic it to bounce higher. but no. fair play.
critter|(playful)*excited squeaks and tumbling*
|(playful){playerName}! look! look at me!
|(playful){playerName}, are you watching?
|(playful)i'll teach the {itemName} a trick.
|(playful)okay, the {itemName} teaches me a trick.
|(playful)it doesn't get tired. i do. a little.
|(playful)a toy! you know me so well.
|(playful)i'm going to give it a little kick. gently.
|(playful)you can't catch me! i'm not running. but you can't.
|(playful)*victory pose*
|(playful)that was my best one yet.
|(playful)catch me if you can, {itemName}!
|(playful)i'm going to chase it around the whole hollow.
|(playful)whoopsie! it got away. again!
|(playful)ten points for that bounce.
|(playful)it's like the {itemName} knows the game.
|(playful)my legs are tired but my heart says play.
|(playful)hehe, it boinked my hat.
|(playful)the {itemName} rolls, i roll. it's a dance now.
|(playful)this is officially playtime.
`},
}};
