// Characters using things. {itemName} = the thing.
export default { groups: {
use_wear: { min: 20, lines: `
|(happy)how do i look in the {itemName}?
|(proud)the {itemName} suits me. i've decided.
|(playful)fancy! i'm wearing the {itemName}!
|(shy)is the {itemName} too much? i like it.
|(happy)ta-da! {itemName} on!
|(joy)i feel so stylish in the {itemName}.
|(content)the {itemName} fits just right.
|(playful)call me your majesty. it's the {itemName}.
|(proud)new look! featuring: the {itemName}.
|(curious)does the {itemName} go with my hat? everything goes with my hat.
|(happy)look look look! the {itemName}!
|(shy)don't laugh. okay, laugh a little. the {itemName}!
|(content)i'm keeping the {itemName} on for a while.
|(playful)i'm a whole new witch in this {itemName}.
|(happy)the {itemName} makes me feel brave.
|(proud)this {itemName} was made for me. probably.
|(joy)i'm the best-dressed witch in the hollow now.
|(curious)is the {itemName} on straight?
|(playful)strike a pose! {itemName}!
|(content)cozy in my {itemName}.
`},
use_umbrella: { min: 12, lines: `
|(content)dry and cozy under the {itemName}.
|(happy)the rain can't get me now!
|(playful)i'm my own little roof.
|(content)pitter patter on the {itemName}. lovely.
|(happy)the {itemName} is singing with the rain.
|(curious)do you want to share the {itemName}?
|(playful)twirly {itemName}!
|(content)a {itemName} and a rainy day. perfect.
|(happy)i'm staying dry. mostly. my toes are wet.
|(playful)spin, {itemName}, spin!
|(content)the best sound is rain on a {itemName}.
|(happy)rain? what rain? i have a {itemName}.
`},
use_sleep: { min: 14, lines: `
|(sleepy)*yawn* the {itemName} looks so comfy…
|(sleepy)just a little nap in the {itemName}.
|(sleepy)wake me up if something exciting happens.
|(content)ahh. the {itemName} is perfect.
|(sleepy)five minutes. maybe fifty.
|(sleepy)night night, everyone.
|(content)so soft…
|(sleepy)this {itemName} is mine now. for napping.
|(sleepy)*snuggles into the {itemName}*
|(sleepy)i'm not sleeping. i'm resting my everything.
|(content)the {itemName} is like a hug you lie in.
|(sleepy)shh… nap time.
|(sleepy)don't let the moss bugs bite.
|(content)best. nap. spot.
`},
use_sit: { min: 18, lines: `
|(content)ahh. a seat.
|(happy)i'm sitting on the {itemName}!
|(content)the {itemName} is very comfy.
|(playful)this is my throne now.
|(content)let's just sit for a bit.
|(happy)ooh, bouncy. i mean comfy.
|(content)my feet say thank you.
|(curious)you can see everything from up here.
|(playful)no one else can sit here. except you.
|(content)i could sit here all day.
|(happy)sitting on a {itemName}. living the dream.
|(content)*swings legs*
|(sleepy)this {itemName} is making me sleepy.
|(proud)i look very important on this {itemName}.
|(content)a good sit is underrated.
|(happy)perfect spot for watching clouds.
|(curious)who made this {itemName}? they did a good job.
|(content)*settles in*
`},
use_bounce: { min: 12, lines: `
|(joy)boing! boing! boing!
|(happy)wheee! higher!
|(playful)i can almost touch the sky!
|(joy)bouncy bouncy bouncy!
|(happy)the {itemName} is the best!
|(playful)watch me go!
|(joy)i'm flying! sort of!
|(happy)my hat is staying on. barely.
|(playful)boing! did you see that one?
|(joy)again! again!
|(happy)i'm a bouncing witch now.
|(playful)whoa, that was a big one!
`},
use_skip: { min: 12, lines: `
|(joy)one, two, three, four…!
|(playful)watch my feet! they're very fast feet.
|(happy)skip, skip, skip, skip!
|(joy)i can do it with my eyes closed. almost.
|(content)there's a rhythm to it. tap, swish, tap, swish.
|(playful)bet i can beat my record!
|(happy)the {itemName} goes round and i go up!
|(joy)hop! hop! hop!
|(playful)double speed! no, single speed. single is plenty.
|(happy)my hat stays on if i'm careful.
|(content)skipping is just jumping with a friend.
|(joy)count with me!
`},
use_skip_trip: { min: 12, lines: `
|(surprised)oof! my foot caught it.
|(shy)hehe… that one didn't count.
|(playful)the {itemName} tripped me. on purpose, i think.
|(surprised)whoops! tangled!
|(shy)untangle, untangle…
|(playful)ok, ok. again. properly this time.
|(thinking)i was thinking about cake and forgot to jump.
|(surprised)eep!
|(shy)nobody saw that. right?
|(playful)that was a practice skip.
|(happy)fell over! still fun!
|(thinking)hmm. my legs and the rope disagree.
`},
use_skip_cheer: { min: 12, lines: `
|(joy)go {otherCharacter}, go!
|(happy)ooh, that's a lot of skips!
|(playful)faster! faster!
|(joy)you're so bouncy, {otherCharacter}!
|(happy)i'm counting! keep going!
|(content)you look like a little spring.
|(joy)new record! is it a new record?
|(playful)can i have a turn after?
|(happy)tap, swish, tap, swish!
|(joy)wow!
|(content)that looks fun.
|(playful)don't trip, don't trip, don't trip…
`},
use_rock: { min: 12, lines: `
|(content)rock-a-bye… rock-a-bye…
|(sleepy)this is very soothing.
|(happy)creak, creak. i like the creak.
|(content)back… and forth… and back…
|(sleepy)i could stay here all afternoon.
|(happy)giddy-up, slowly!
|(content)this is how grandmas think, i think.
|(sleepy)my eyes keep closing.
|(happy)the {itemName} has a nice rhythm.
|(content)everything feels gentle from here.
|(playful)rocking at maximum speed. which is slow.
|(content)mmm. rocky.
`},
use_listen: { min: 12, lines: `
|(happy)ooh, play another one!
|(content)that's pretty, {otherCharacter}.
|(joy)i know this one! i don't know this one.
|(content)*sways*
|(happy)music makes the hollow feel warm.
|(sleepy)that's a lullaby tune…
|(joy)encore! encore!
|(content)i could listen all day.
|(happy)you're getting so good, {otherCharacter}!
|(playful)i'll be the audience. clap clap.
|(content)hmm-hmm-hmm…
|(happy)my toes are tapping by themselves.
`},
use_music_miss: { min: 12, lines: `
|(shy)that note was… creative.
|(surprised)oops! wrong one!
|(playful)that squeak was on purpose. it's jazz.
|(shy)hehe. my fingers slipped.
|(thinking)hmm, how does the next bit go?
|(shy)let me try that part again.
|(playful)the {itemName} made that noise, not me.
|(surprised)eek!
|(thinking)practice, practice…
|(shy)nobody heard that.
|(happy)getting there!
|(thinking)one more time, slower.
`},
use_push: { min: 12, lines: `
|(playful)and… push!
|(happy)ready, {otherCharacter}? wheee!
|(joy)higher!
|(playful)underdog! no, that's too high. normal push.
|(happy)one big push coming up!
|(content)i'll give you a little push.
|(joy)up you go!
|(playful)whoosh!
|(happy)hold on tight!
|(content)gentle ones, ok?
|(joy)you're flying!
|(playful)my turn next?
`},
use_wake: { min: 12, lines: `
|(sleepy)mmmh… what a good nap.
|(sleepy)*big stretch*
|(content)i dreamed about clouds.
|(sleepy)five more minutes… no, i'm up.
|(happy)morning! or afternoon. whatever it is!
|(sleepy)*yaaawn*
|(content)that bed is very comfy.
|(happy)fully charged!
|(sleepy)where am i? oh. bed. right.
|(content)i feel brand new.
|(sleepy)my hair is all squished.
|(happy)ok! what did i miss?
`},
use_bed_tired: { min: 12, lines: `
|(sleepy)i'm so sleepy… bed time.
|(sleepy)*yawn* the {itemName} is calling me.
|(sleepy)just a little nap…
|(content)night night, everyone.
|(sleepy)my eyes are too heavy.
|(sleepy)going to the {itemName}. don't wake me.
|(content)a nap in a real bed! fancy.
|(sleepy)i'll be right back. in my dreams.
|(sleepy)tuck, tuck, tuck…
|(content)cosy time.
|(sleepy)so… tired…
|(sleepy)zzz… almost.
`},
use_read_learn: { min: 12, lines: `
|(surprised)oh! i didn't know that!
|(thinking)so that's how it works…
|(happy)i learned something!
|(surprised)there's a whole spell in here!
|(thinking)hmm, i'll try that later.
|(happy)this {itemName} is full of good ideas.
|(content)words are a kind of magic too.
|(surprised)wait, read that again… oh!
|(thinking)note to self: remember this bit.
|(happy)my brain feels bigger.
|(content)what a nice chapter.
|(joy)i get it now!
`},
use_swing: { min: 12, lines: `
|(happy)wheee! back and forth!
|(content)swinging is like flying slowly.
|(joy)higher! push me higher! kidding, i'm doing it.
|(content)whoosh… whoosh…
|(happy)my tummy goes funny on the way down. i love it.
|(playful)i'm going to swing all the way round!
|(content)the wind feels nice.
|(happy)this is the best {itemName}.
|(sleepy)swinging makes me dreamy.
|(joy)up, up, up!
|(content)back and forth, back and forth.
|(playful)watch me! no hands! one hand.
`},
use_slide: { min: 10, lines: `
|(joy)wheeeee!
|(happy)again! that was fast!
|(playful)one more go! okay two!
|(joy)whoosh! slides are the best!
|(happy)i landed perfectly. mostly.
|(playful)race you to the top!
|(joy)my hat nearly flew off!
|(happy)down we go!
|(playful)i'm a slippery witch.
|(joy)best {itemName} ever!
`},
use_read: { min: 18, lines: `
|(curious)hmm… what does this {itemName} say?
|(content)*reads quietly*
|(surprised)oh! a plot twist!
|(curious)this {itemName} has big words in it.
|(happy)i love a good {itemName}.
|(content)shh, i'm at the good part.
|(curious)i'm learning so much.
|(surprised)oh no! oh no no no. oh, it's fine.
|(happy)this bit is so nice.
|(content)reading is like dreaming with your eyes open.
|(curious)i wonder how it ends.
|(playful)i'm going to read it out loud. ahem. no, it's too exciting.
|(content)*turns a page*
|(happy)the pictures are lovely.
|(curious)what does "thusly" mean?
|(sleepy)reading makes me cozy-sleepy.
|(content)one more page. okay, one more.
|(happy)i'll tell you about it later.
`},
use_music: { min: 20, lines: `
|(happy)a song! for you!
|(playful)♪ la la la ♪
|(proud)i've been practising. listen!
|(joy)music time!
|(happy)everybody dance!
|(content)this one's a slow one.
|(playful)i made this song up just now.
|(happy)♪ the hollow, the hollow, my cozy little hollow ♪
|(proud)i'm basically famous.
|(shy)is it okay? i'm still learning the {itemName}.
|(joy)listen to the {itemName} go!
|(happy)♪ dum de dum ♪
|(playful)request a song! i only know one.
|(content)music makes the moss happy.
|(joy)encore! that's me saying it to me.
|(happy)i love the {itemName}.
|(playful)this one's called "snack time".
|(content)*plays softly*
|(proud)wait for the big finish!
|(happy)the fireflies are dancing!
`},
use_water: { min: 12, lines: `
|(content)drink up, little plants.
|(happy)splish splash. there you go.
|(content)grow big and strong!
|(happy)the flowers are saying thank you. i can tell.
|(curious)do plants get thirsty? they must.
|(content)a little water, a little love.
|(happy)look, it's growing already!
|(playful)rain, but personal.
|(content)i'm the hollow's gardener today.
|(happy)there. all watered.
|(curious)maybe it'll turn into a tree.
|(content)*hums to the flowers while watering*
`},
use_cuddle: { min: 16, lines: `
|(love)*hugs the {itemName}*
|(happy)the {itemName} is so soft!
|(love)i love this {itemName}.
|(content)cuddle time.
|(shy)the {itemName} is my friend now.
|(love)*squeezes the {itemName}*
|(happy)it's the softest thing ever.
|(content)the {itemName} needed a hug. i could tell.
|(love)we're best friends now. me and the {itemName}.
|(sleepy)i could nap with the {itemName}.
|(happy)snuggly!
|(love)*nuzzles the {itemName}*
|(content)everyone needs a cuddle sometimes.
|(playful)the {itemName} said it loves me too.
|(happy)hug! hug! hug!
|(content)warm and fuzzy.
`},
use_ride: { min: 14, lines: `
|(joy)wheee! off we go!
|(happy)hold on tight!
|(playful)vroom vroom!
|(joy)look at me go!
|(proud)i'm a natural.
|(happy)the wind in my hair!
|(playful)beep beep! coming through!
|(joy)faster! no, slower! no, faster!
|(happy)this is the best ride.
|(surprised)whoa! whoa! okay, i've got it.
|(playful)watch out, moss!
|(joy)i'm flying!
|(happy)one more lap!
|(proud)not one wobble. okay, one wobble.
`},
use_kite: { min: 10, lines: `
|(joy)up, up, up it goes!
|(happy)look how high the {itemName} is!
|(playful)fly, {itemName}, fly!
|(joy)it's dancing with the wind!
|(happy)i'm holding the sky on a string.
|(curious)can it see the whole hollow from up there?
|(playful)don't fly away without me!
|(joy)higher!
|(content)the {itemName} looks so happy up there.
|(happy)whee! run run run!
`},
use_look: { min: 12, lines: `
|(curious)i can see… everything!
|(surprised)whoa! that's so close!
|(curious)is that a star or a firefly?
|(happy)i can see the moon's freckles!
|(curious)hmm. very interesting.
|(surprised)there's a tiny bug waving at me!
|(content)everything looks bigger and nicer.
|(curious)i think i see a planet!
|(playful)i'm a scientist now.
|(happy)you have to look at this!
|(curious)far away things look so small. and close things look so big.
|(surprised)oh! a shooting star!
`},
use_mirror: { min: 10, lines: `
|(happy)hello, cutie! oh, it's me.
|(playful)*makes a silly face*
|(shy)is my hat straight?
|(joy)i look great today.
|(playful)there's another me in there! hi, me!
|(curious)who's that? oh. hehe.
|(proud)looking good, witch.
|(playful)boo! i scared myself.
|(shy)do i really look like that?
|(happy)*waves at the mirror*
`},
use_magic: { min: 12, lines: `
|(curious)ooh, it's glowing.
|(playful)abracadabra!
|(surprised)sparkles!
|(happy)magic is my favourite.
|(curious)i see… i see… something cozy in your future.
|(playful)bibbity… um… sparkle!
|(proud)did you see that magic? that was me.
|(curious)what's inside it? galaxies, probably.
|(happy)it's so pretty.
|(surprised)whoa, it tingles!
|(playful)i'm a very good witch. mostly.
|(content)*watches the sparkles swirl*
`},
use_photo: { min: 10, lines: `
|(playful)say cheese!
|(happy)smile, everyone!
|(joy)click! got it!
|(playful)one more! that one was blurry.
|(happy)this one's going in my memory book.
|(proud)i'm a photographer now.
|(playful)everybody squish in!
|(happy)look at us! so cute.
|(playful)pose! pose!
|(content)a picture to remember today.
`},
use_open: { min: 12, lines: `
|(curious)what's inside the {itemName}?
|(surprised)ooh, a surprise!
|(playful)open it, open it!
|(joy)i love surprises!
|(curious)shake shake. hmm.
|(happy)let's see what's in here!
|(surprised)eee! here goes!
|(playful)no peeking! okay, peeking.
|(curious)is it for me? it's for me.
|(joy)a mystery {itemName}!
|(happy)*tugs at the {itemName}*
|(curious)i hope it's something shiny.
`},
use_bubbles: { min: 10, lines: `
|(joy)bubbles!
|(happy)look how many!
|(playful)pop! pop! pop!
|(curious)that one has a rainbow in it.
|(happy)whoosh! a big one!
|(joy)the hollow is full of bubbles!
|(playful)catch one!
|(content)bubbles float like little dreams.
|(happy)i'm a bubble witch.
|(surprised)one landed on my nose! pop!
`},
use_stir: { min: 10, lines: `
|(curious)stir, stir, stir…
|(playful)a pinch of moss, a dash of moonlight…
|(happy)it smells nice!
|(curious)hmm. needs more sparkle.
|(playful)bubble bubble, no trouble!
|(content)*stirs slowly*
|(surprised)ooh, it changed colour!
|(proud)i'm a very good cook. and witch.
|(curious)what are we making? i'll know when it's done.
|(happy)almost ready!
`},
use_paint: { min: 10, lines: `
|(happy)i'm making art!
|(playful)a splash here, a splash there.
|(curious)what should i paint? you!
|(proud)this is a masterpiece.
|(content)*paints carefully*
|(playful)oops, i painted my hand.
|(happy)look at all the colours!
|(curious)is it a cat or a cloud? it's both.
|(joy)art!
|(proud)i'll hang it in the nest.
`},
use_light: { min: 10, lines: `
|(content)a little light for the dark.
|(happy)the {itemName} is so warm.
|(curious)the fireflies are jealous.
|(content)i'll light the way.
|(happy)glowy!
|(content)everything looks cozy in this light.
|(playful)i'm a lighthouse!
|(sleepy)such a soft glow.
|(happy)no shadows can sneak up on us now.
|(content)*holds the {itemName} up high*
`},
use_wish: { min: 10, lines: `
|(content)i'm making a wish. shh.
|(shy)i can't tell you what i wished for.
|(happy)wish made!
|(curious)do you think it'll come true?
|(content)*closes eyes tight*
|(playful)i wished for more wishes. is that allowed?
|(happy)i wished for something cozy.
|(shy)my wish has you in it. that's all i'll say.
|(content)wishes are like seeds.
|(joy)i have a good feeling about this one.
`},
use_throw: { min: 10, lines: `
|(joy)whoosh! look at it go!
|(playful)ready… aim… fly, {itemName}!
|(happy)it's gliding! it's really gliding!
|(proud)that was my best throw yet.
|(playful)i'll fetch it myself, thank you.
|(curious)if i throw it higher, does it go further?
|(joy)it did a loop! did you see?
|(happy)up and away!
|(playful)catch the wind, {itemName}!
|(content)one more throw. and then one more.
|(joy)wheee! okay, that was for the {itemName}, not me.
|(playful)fly, little {itemName}, fly!
`},
use_spin: { min: 10, lines: `
|(joy)round and round and round!
|(curious)how long can it keep spinning?
|(playful)i'm getting dizzy just watching.
|(happy)look, it's dancing!
|(proud)i'm very good at spinning things.
|(content)whirr… i like that sound.
|(playful)faster! faster!
|(joy)it's like a tiny tornado. a nice one.
|(curious)does the {itemName} get dizzy?
|(happy)one more spin!
`},
use_squeeze: { min: 10, lines: `
|(joy)squeak! hehe.
|(playful)it talks! sort of.
|(happy)hello, {itemName}. squeak means hello.
|(playful)squeak squeak. i'm fluent now.
|(joy)one more squeak. okay, three more.
|(content)this is the best noise in the hollow.
|(curious)what is it trying to tell us?
|(happy)squish!
|(playful)i'm conducting a squeak orchestra.
|(joy)it squeaked at me first.
`},
use_kick: { min: 10, lines: `
|(playful)kick!
|(joy)goal! probably!
|(happy)go, {itemName}, go!
|(playful)fetch! oh wait, i have to fetch it.
|(joy)did you see that kick?
|(happy)let's play!
|(playful)i'll get it!
|(proud)what a kick.
|(joy)boing! it bounced!
|(playful)chase it! chase it!
`},
use_smell: { min: 10, lines: `
|(content)*sniff* mmm.
|(happy)it smells like spring.
|(content)lovely.
|(curious)it smells like… happiness?
|(sleepy)this smell makes me dreamy.
|(happy)smell it! go on!
|(content)*deep sniff*
|(playful)achoo! sorry, flower.
|(happy)so sweet!
|(content)flowers know how to be nice.
`},
use_carry: { min: 12, lines: `
|(happy)i'll carry the {itemName}!
|(playful)the {itemName} is coming with me.
|(curious)where should the {itemName} go?
|(content)i'm taking the {itemName} for a walk.
|(proud)look, i'm strong!
|(playful)mine for now!
|(happy)the {itemName} wants to see the hollow.
|(curious)this {itemName} is heavier than it looks.
|(content)let's go, {itemName}.
|(playful)i'm a {itemName} delivery witch.
|(happy)tour of the hollow, {itemName}!
|(content)*carries the {itemName} carefully*
`},
}};
