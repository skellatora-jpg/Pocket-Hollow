// Phase 15: magic. Casting, fizzles, backfires, bright casts, asking for spells, pranks and how friends
// take them, the pranks war (always ending in making up), and teaching each other spells.
// {spellName} = the spell, {otherCharacter} = the other friend involved, {itemName} = a new treasure.
export default { groups: {
spell_cast: { min: 20, lines: `
|(proud){spellName}! did you see that?
|(happy)there. {spellName}, just like the book says.
|(proud)ta-da. i've been practising that one.
|(content)mm. that one came out nice and round.
|(playful)a little {spellName} for the hollow.
|(proud)my wand hand is getting steadier, i think.
|(happy)every time it works i feel fizzy inside.
|(proud)and that's how you do {spellName}. probably.
|(joy)it worked! i mean. of course it worked.
|(content)magic is mostly breathing and believing.
|(happy){spellName}, served warm.
|(proud)i didn't even need to look at the page that time.
|(playful)abraca-done.
|(content)the moss always hums a bit after a spell. listen.
|(happy)that one smelled like warm sugar. magic smells, did you know?
|(proud)i think the fireflies were watching. good.
|(joy)hehe. my fingers are still tingly.
|(content)little spells are the best spells.
|(proud)one more for my practice book.
|(happy)i said the words just right that time.
|(playful)do you want an encore? i might have one.
`},
spell_fizzle: { min: 20, lines: `
|(shy)…pfft. that was supposed to sparkle.
|(sad)oh. it went fizzle instead of whoosh.
|(shy)the words came out in the wrong order.
|(grumpy)my wand sneezed. it's not my fault.
|(shy)let's pretend that was a warm-up.
|(thinking)hmm. i think i held it upside down.
|(sad)only a puff of smoke. a very small puff.
|(shy)don't look! i'll try again in a bit.
|(thinking)i forgot the wiggle at the end.
|(shy)the magic got shy. like me sometimes.
|(grumpy)fizzled. typical.
|(sad)that one fell asleep halfway through.
|(shy)it's harder when someone's watching. hi.
|(thinking)i need to breathe slower. in… out…
|(shy)wh- that wasn't supposed to smell like burnt toast.
|(sad)not even a sparkle. how rude.
|(thinking)practice. that's what the book says. practice.
|(shy)my focus wandered off somewhere.
|(grumpy)the spell said no. i'll ask it nicer next time.
|(shy)oops. the magic tripped over its own feet.
|(sad)hmph. a dud. a dud dud.
`},
spell_backfire: { min: 20, lines: `
|(surprised)…why is my hat quacking?
|(surprised)that is NOT what i was aiming for!
|(shy)well. that went backwards.
|(surprised)eek! the spell bounced right back at me!
|(joy)hahaha okay that was actually funny.
|(shy)please nobody tell the other witches about this.
|(surprised)is it supposed to do that? it's not supposed to do that.
|(playful)i meant to do that. obviously. totally.
|(surprised)my hat has opinions now. duck opinions.
|(shy)the magic got tangled and landed on me.
|(joy)hehe, i'm a walking surprise.
|(grumpy)why does this always happen to ME.
|(surprised)quack?? QUACK??
|(shy)it'll wear off. it always wears off. probably.
|(playful)new look! very fashionable. very… feathery.
|(surprised)the spell went in a circle and came home.
|(joy)okay, okay, write that one in the funny book.
|(shy)i think i said the words in a mirror.
|(surprised)oh no oh no oh no. oh. it's kind of cute?
|(grumpy)backfired. like a sneeze you can't stop.
|(playful)well, at least nobody else got turned into anything.
`},
spell_crit: { min: 20, lines: `
|(joy)WHOA. did you see how bright that was?!
|(proud)that was the best one i've ever done.
|(joy)the whole hollow lit up! eee!
|(proud)i think the stars clapped.
|(surprised)that was much bigger than i planned!
|(joy)sparkles everywhere! everywhere!!
|(proud)a perfect cast. write it down somewhere.
|(joy)my wand is still glowing. look!
|(surprised)wow. i didn't know i could do that.
|(proud)textbook. no, better than textbook.
|(joy)that felt like hugging the sun.
|(happy)even the fireflies are impressed. i can tell.
|(proud)i'm going to remember this one forever.
|(joy)extra shiny! the extra shiny kind!
|(surprised)my hat almost flew off!
|(proud)all that practice. all of it. for that.
|(joy)did my whole body just sparkle? it felt like it did.
|(happy)the magic was in a really good mood today.
|(proud)i'd like that one framed, please.
|(joy)again! no, wait, i'll never top that.
|(surprised)bigger! brighter! how?!
`},
spell_low_mana: { min: 20, lines: `
|(sleepy)i'm all out of sparkle right now. later?
|(sleepy)my magic needs a little nap first.
|(sad)nothing left in the tank. sorry.
|(sleepy)my wand feels heavy. i need a rest.
|(shy)i tried, but the magic's still refilling.
|(sleepy)mana is low. tummy is also low, maybe.
|(content)let me sit in the moss a while and fill back up.
|(sleepy)my fingers are out of fizz.
|(sad)i used it all up being fancy earlier.
|(sleepy)give me a minute. magic comes back like tea cooling.
|(content)a little rest and i'll be sparkly again.
|(sleepy)the well is dry. it'll rain magic soon.
|(shy)i'd love to, but i'm a bit spell-tired.
|(sleepy)yawn. even my spells are yawning.
|(sad)not enough mana. that one's a big one.
|(content)i'm saving up. good things take a little wait.
|(sleepy)if i cast now it'll come out as a hiccup.
|(thinking)a happy friend fills up faster, you know. hint hint.
|(sleepy)maybe after a snack and a sit.
|(shy)i'm running on empty sparkles.
|(content)let the magic come back on its own. it always does.
`},
spell_request_ok: { min: 20, lines: `
|(playful)ooh, a request! leave it to me.
|(happy)okay! let me find the right words.
|(proud)i know just the spell. stand back a bit.
|(playful)magic, coming right up.
|(happy)for you? of course.
|(thinking)hmm, how does that one go… oh! yes.
|(playful)wand ready. hat on. here goes!
|(happy)i've always wanted to try that.
|(proud)watch closely, this is the good part.
|(playful)hold onto something soft.
|(happy)ooh yes, that's a fun one.
|(thinking)let me just roll up my sleeves.
|(playful)one sprinkle of magic, as ordered.
|(happy)you ask, i swish.
|(proud)easy! well. probably easy.
|(playful)hehe, okay okay okay.
|(happy)i'll give it my sparkliest try.
|(thinking)deep breath, wiggle, words. right.
|(playful)abracadabra-ing in three, two…
|(happy)magic for my favourite person.
|(proud)this is what i practise for!
`},
spell_refuse: { min: 20, lines: `
|(shy)i don't think i should cast that one.
|(thinking)hmm, no. that's not a cozy kind of magic.
|(shy)my wand says no, very politely.
|(content)let's do something sparkly instead?
|(shy)that doesn't feel kind. how about flowers?
|(thinking)the book says only gentle spells here.
|(shy)i'd rather not. but i can make it snow!
|(content)not that one. but i know lots of nice ones.
|(shy)magic should make people smile. that wouldn't.
|(thinking)nope, that's not hollow magic.
|(shy)can we pick a softer spell?
|(content)i'll pass on that, but i'll do a twinkle for you.
|(shy)hmm… my hat is shaking its head.
|(thinking)that one's not in any book i'd read.
|(content)how about hearts instead? hearts are always good.
|(shy)not today. not any day, actually.
|(thinking)i only know nice spells. on purpose.
|(content)let's keep the magic gentle, okay?
|(shy)i'd get a funny feeling doing that.
|(thinking)that's a no from me, but a yes to rainbows.
|(shy)sorry. i'm a cozy witch.
`},
spell_unknown: { min: 20, lines: `
|(thinking)hmm. i don't know that spell. yet.
|(curious)is that a real spell? i'll look it up.
|(thinking)that's not in my book. maybe in a bigger book.
|(shy)i don't know the words for that one.
|(curious)ooh, a mystery spell. i'll try something close.
|(thinking)my wand looked confused. like me.
|(curious)can you describe it? rain? sparkles? flowers?
|(thinking)i know a spell that's a bit like that, maybe.
|(shy)i haven't learned that one. teach me someday?
|(curious)that's a new one! how does it go?
|(thinking)i'll have to invent it. give me a moment.
|(shy)i only know the spells in the book so far.
|(curious)hmm, try asking for rain, or a tiny hat?
|(thinking)the spell went "huh?" in my head.
|(curious)i'd love to learn that. is it a star spell?
|(thinking)not sure. i'll do my best guess.
|(shy)my magic didn't recognise that.
|(curious)a spell like that would be lovely. one day.
|(thinking)hmm. hm. hmmmmm. nope.
|(curious)is that a sparkle spell or a nature spell?
|(thinking)let me improvise. improvising is half of magic.
`},
spell_watch: { min: 20, lines: `
|(surprised)whoa, {otherCharacter}! how'd you do that?
|(joy){otherCharacter}'s magic is so pretty.
|(curious)can you teach me that one, {otherCharacter}?
|(surprised)ooh! {otherCharacter} is getting good.
|(happy)that was lovely, {otherCharacter}.
|(curious)what words did you use? say them slower!
|(joy)sparkles! {otherCharacter} made sparkles!
|(surprised)i felt that one from over here.
|(proud)that's my friend {otherCharacter}. they're amazing.
|(curious)was that from the book or did you make it up?
|(happy)more! do more, {otherCharacter}!
|(surprised)my hat tingled. that was strong.
|(joy)i want to do that too!
|(curious)how do you keep your wand so steady?
|(happy){otherCharacter}'s spells always smell like flowers.
|(surprised)wow. just… wow.
|(curious)i saw a rune float by! did you see it?
|(joy)bravo, {otherCharacter}!
|(happy)you're the best at that one.
|(surprised)i didn't know you could do that, {otherCharacter}.
|(curious)can we practise together later?
`},
spell_gift: { min: 20, lines: `
|(joy)the {itemName}?! for me?! eee!
|(love)i'll take such good care of the {itemName}.
|(proud)how do i look with the {itemName}? magical?
|(joy)i feel sparklier already.
|(happy)thank you! i'm never taking it off. well. maybe for baths.
|(love)this is the nicest thing anyone's given me.
|(proud)my spells are going to be SO good now.
|(joy)look look look! the {itemName}!
|(happy)it fits perfectly. like it was waiting for me.
|(shy)you didn't have to… but i'm so glad you did.
|(joy)it hums! does it hum for you too?
|(proud)a real witch's {itemName}. a real one.
|(happy)i'll cast my very best spell with this.
|(love)every time i use it i'll think of you.
|(joy)i'm going to show everyone. everyone!
|(shy)it's so pretty i'm almost scared to use it.
|(happy)the {itemName} and i are going to be best friends.
|(proud)watch out, hollow. new {itemName} in town.
|(joy)it's even better than i imagined.
|(love)thank you, thank you, thank you.
|(happy)i feel like a proper grown-up witch now.
`},
prank_laugh: { min: 20, lines: `
|(joy)hahaha! {otherCharacter}! you got me!
|(joy)okay, that was really good. i'm stealing it.
|(playful)hehe, i look ridiculous. i love it.
|(joy){otherCharacter}, you sneaky little star.
|(playful)i didn't even see it coming!
|(joy)my tummy hurts from laughing.
|(playful)fine, fine, you win this one.
|(joy)that's the silliest thing ever. again!
|(happy)you're lucky you're my friend, {otherCharacter}.
|(playful)okay but how did you aim that so well?
|(joy)pffft! hahaha!
|(happy)this is the best day.
|(playful)i'm going to remember this. forever. hehe.
|(joy){otherCharacter}! you menace! a cute menace!
|(happy)i can't stop giggling.
|(playful)ten out of ten prank. very professional.
|(joy)it tickles! it tickles!
|(happy)somebody take a picture, quick.
|(playful)now we're even. no wait, now you're ahead.
|(joy)hehehe, i'm wobbly AND happy.
|(happy)okay, that was cute. you're cute.
`},
prank_sulk: { min: 20, lines: `
|(grumpy){otherCharacter}… that wasn't very funny.
|(sad)hmph. i was having a nice quiet moment.
|(grumpy)i'm not talking to you. for a minute.
|(sad)why me? i didn't do anything.
|(grumpy)my hat was perfect before that.
|(sad)i'm going to sit over here now.
|(grumpy){otherCharacter}, please stop.
|(sad)that made me feel a bit silly. not the good silly.
|(grumpy)i don't like being surprised like that.
|(sad)hmph. hmph hmph.
|(grumpy)i'll remember this, {otherCharacter}.
|(sad)can't a witch just be left alone?
|(grumpy)not funny. okay, a tiny bit funny. but no.
|(sad)i'm sulking. this is me sulking.
|(grumpy)you could have asked first.
|(sad)it's okay. i'm just a bit grumpy now.
|(grumpy)i was about to have a nap, too.
|(sad)my feelings are a little bit wobbly.
|(grumpy)why is it always me, {otherCharacter}?
|(sad)i need a moment.
|(grumpy)i'm not laughing. you're laughing.
`},
prank_tell: { min: 20, lines: `
|(sad){otherCharacter} put a spell on me…
|(sad)did you see what {otherCharacter} did?
|(shy)um. {otherCharacter} pranked me. just so you know.
|(sad)can you tell {otherCharacter} to stop? nicely?
|(shy)i'm telling. not in a mean way. just telling.
|(sad){otherCharacter} keeps doing pranks on me.
|(shy)i don't know what to do about {otherCharacter}'s magic.
|(sad)look what happened. it was {otherCharacter}.
|(shy)you're the grown-up here. i think.
|(sad)i don't want to prank back. i just want it to stop.
|(shy){otherCharacter} was being a bit much.
|(sad)can i stand next to you for a while?
|(shy)it wasn't that bad. but still.
|(sad)will you give me a pat? i got pranked.
|(shy)i'm not crying. it's the sparkles in my eyes.
|(sad){otherCharacter} didn't even say sorry.
|(shy)i'll be brave about it. after a hug.
|(sad)hmm. i wish i were better at shield spells.
|(shy)psst. {otherCharacter} did a prank.
|(sad)does {otherCharacter} still like me?
|(shy)i'm okay. i just wanted to tell someone.
`},
prank_retaliate: { min: 20, lines: `
|(playful)oh, it's ON, {otherCharacter}.
|(playful)you want to play? let's play.
|(grumpy)two can play that game!
|(playful)hehe. revenge is a dish best served sparkly.
|(proud)watch this, {otherCharacter}. watch.
|(playful)uno reverse. magic edition.
|(grumpy)right. that's it. wand out.
|(playful)you'll never see it coming. except now you will.
|(proud)prepare to be pranked back!
|(playful)i've been saving a good one for you.
|(grumpy)nobody tiny-hats me and gets away with it.
|(playful)fair's fair, {otherCharacter}!
|(proud)my turn, my turn!
|(playful)hold still, this won't hurt one bit.
|(grumpy)oh you're gonna get it.
|(playful)a prank for a prank. those are the rules.
|(proud)i'm a much better prankster, actually.
|(playful)heh. heh heh. here it comes.
|(grumpy)you started it!
|(playful)eye for an eye, hat for a hat.
|(proud)let the prank-off begin.
`},
prank_witness: { min: 20, lines: `
|(joy)hahaha! poor {otherCharacter}!
|(surprised)did that just happen to {otherCharacter}?
|(playful)oh no. oh yes. oh no.
|(joy){otherCharacter}, you look amazing like that.
|(surprised)i didn't see a thing. nope.
|(playful)hehe, i'm staying out of this one.
|(joy)i'm going to laugh about that all week.
|(curious)who did it? was it magic?
|(surprised)eep! hope i'm not next!
|(happy)it suits you, {otherCharacter}. honestly.
|(playful)tee-hee. witnesses get front row seats.
|(joy)the giggles are catching!
|(surprised)uh oh. {otherCharacter} has That Look.
|(playful)this is better than a puppet show.
|(happy)don't worry, {otherCharacter}, it'll wear off.
|(joy)hahahaha i can't breathe.
|(curious)how do you even do a prank like that?
|(surprised)wow. that was quick.
|(playful)i saw nothing. i heard nothing. i giggled a bit.
|(happy)poor little {otherCharacter}. cute though.
|(joy)again! wait, no, be nice.
`},
prank_proud: { min: 20, lines: `
|(playful)heh. got you, {otherCharacter}.
|(proud)nailed it.
|(playful)that's what you get for being so pokeable.
|(proud)i've been practising that one in secret.
|(playful)a perfect prank. not too big, not too small.
|(joy)hehehe. hehe. heh.
|(playful)don't be cross, {otherCharacter}! it's just a little magic.
|(proud)prankster of the year, right here.
|(playful)worth it.
|(joy)your face! your FACE!
|(playful)i'll say sorry later. maybe.
|(proud)textbook mischief.
|(playful)it wears off. promise. mostly.
|(joy)i'm so good at this.
|(playful)that's for the time you ate my cookie.
|(proud)nobody saw me. except everyone.
|(playful)be honest, it was a little bit funny.
|(joy)tee-hee. mischief managed.
|(playful)sorry, {otherCharacter}! not sorry. a little sorry.
|(proud)i should write a book about pranks.
|(playful)peek-a-boo, {otherCharacter}!
`},
prankwar_start: { min: 20, lines: `
|(playful)that's it, {otherCharacter}. this means pranks war.
|(grumpy)fine! pranks war! right now!
|(playful)i declare a pranks war. a cozy one.
|(proud)prepare yourself, {otherCharacter}.
|(playful)no more mister nice witch.
|(grumpy)you've pranked me three times. my turn. many turns.
|(playful)let the great prank battle begin!
|(proud)wands at the ready!
|(playful)ready or not, here come the pranks.
|(grumpy)i'm not losing this one, {otherCharacter}.
|(playful)everyone stand back. it's prank time.
|(proud)this is going in the history books.
|(playful)no hard feelings. just hard pranks. soft ones, actually.
|(grumpy)it's war! a giggly, sparkly war!
|(playful)rule one: no crying. rule two: lots of giggling.
|(proud)may the best prankster win.
|(playful)it's me. i'm the best prankster.
|(grumpy)okay {otherCharacter}, you asked for this.
|(playful)operation tiny hat is a go!
|(proud)i've got a whole spellbook of mischief.
|(playful)let's settle this the witch way.
`},
prankwar_makeup: { min: 20, lines: `
|(love)okay, {otherCharacter}… truce? i miss being friends.
|(shy)sorry about all the pranks. you're my favourite.
|(love)let's call it a draw and have a hug.
|(happy)that was fun, but you're more fun when we're on the same side.
|(shy)i didn't really mind. i just wanted to win.
|(love)friends again? friends forever?
|(happy)let's prank somebody else together next time. kidding! sort of.
|(shy)i'm sorry i made your hat a duck.
|(love)c'mere, {otherCharacter}. hug.
|(happy)peace, sparkles and cookies?
|(shy)i was being a bit much. sorry.
|(love)i like you way more than i like winning.
|(happy)best pranks war ever. now, tea?
|(shy)can we pinky promise no more surprise hats?
|(love)you're my best friend, {otherCharacter}. even after all that.
|(happy)okay, okay. you win. let's be friends.
|(shy)i forgive you if you forgive me.
|(love)let's sit together and watch the fireflies.
|(happy)deal. no more pranks. until next time.
|(shy)i'm glad we're okay, {otherCharacter}.
|(love)group hug! well, two-person hug.
`},
spell_teach: { min: 20, lines: `
|(proud){otherCharacter}, want to learn {spellName}? watch my hands.
|(happy)it's easy! you just wiggle like this… see?
|(content)slowly, {otherCharacter}. breathe first.
|(proud)this is my favourite spell. i'll show you.
|(happy)don't worry if it fizzles. mine did for ages.
|(content)keep your wand soft. like holding a baby bird.
|(happy)say the words like you're humming.
|(proud)watch the runes. they tell you when it's ready.
|(content)you nearly had it! a little more wiggle.
|(happy)try again, {otherCharacter}. you're so close.
|(proud)i learned {spellName} from a book with a stain on it. you'll learn it from me.
|(content)the trick is not trying too hard.
|(happy)close your eyes and imagine it working.
|(proud)ready, {otherCharacter}? copy me.
|(content)it's okay. magic likes patience.
|(happy)ooh, that one sparkled a bit! good!
|(proud)you're a natural, i can tell.
|(content)elbow up, fingers loose. there.
|(happy)i'll do it once more, slower.
|(proud)every great witch fizzles first.
|(content)almost! almost almost.
`},
spell_learn_try: { min: 20, lines: `
|(shy)like this? oh. no. not like that.
|(thinking)wiggle… words… why didn't it work?
|(shy)it went pfft. again.
|(thinking)am i holding it wrong?
|(shy)one more try. one more.
|(sad)i'm not very good at this yet.
|(thinking)hmm, the runes went all wobbly.
|(shy)did that count? that didn't count.
|(thinking)i think i said it too fast.
|(shy)my wand is being stubborn today.
|(sad)fizzle. fizzle fizzle.
|(thinking)okay, slower this time.
|(shy)sorry! i'm trying!
|(thinking)i felt it… almost.
|(shy)it sparked a teeny bit! did you see?
|(thinking)deep breath. again.
|(sad)maybe i'm not a {spellName} kind of witch.
|(thinking)no, wait, i think i've got it now.
|(shy)is it supposed to smell like that?
|(thinking)hands steady. heart steady.
|(shy)nearly…
`},
spell_learned: { min: 20, lines: `
|(joy)i did it! {otherCharacter}, i did {spellName}!
|(proud)i know {spellName} now! thank you, {otherCharacter}!
|(joy)it worked! it actually worked!
|(love)you're the best teacher, {otherCharacter}.
|(proud)look at me! a real {spellName}!
|(joy)eeee! sparkles! my sparkles!
|(happy)i'm going to practise it every day.
|(proud)i'm a {spellName} witch now.
|(joy)did you see? DID YOU SEE?
|(love)thank you for being so patient with me.
|(happy)i'll teach someone else one day too.
|(proud)new spell! new spell!
|(joy)it felt like a warm blanket inside.
|(happy){otherCharacter}, we should do it together sometime.
|(proud)write it in the book: i learned {spellName}!
|(joy)all those fizzles were worth it.
|(love)this is my favourite spell now. because you taught me.
|(happy)my wand finally listened!
|(proud)i'm so proud of me. is that allowed?
|(joy)again! i want to do it again!
|(happy)thanks, teacher {otherCharacter}.
`},
} };
