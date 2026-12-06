// Object behaviour pass 2: lines for animals, plants, finds, toys, furniture, gadgets and the rest (use-acts2.js).
export default { groups: {
pet_notice: { min: 6, lines: `
|(happy)oh! hello, little {itemName}.
|(curious)the {itemName} came to see me.
|(joy)a visitor! hi {itemName}!
|(shy)um. the {itemName} is looking at me.
|(content)you can sit with me, {itemName}.
|(playful)are you following me, {itemName}?
|(curious)what is it, {itemName}? do you want something?
|(happy)hello, friend. yes, you, {itemName}.
|(joy)the {itemName} picked me!
|(content)we can just sit here. that's allowed.
`},
pet_cuddle: { min: 6, lines: `
|(love)come here, little {itemName}.
|(joy)it's so soft!
|(love)i'm never letting go. okay, i'll let go eventually.
|(content)the {itemName} is warm. like a tiny hot water bottle.
|(love)who's a good {itemName}? you are.
|(happy)it's doing the happy wiggle!
|(shy)it likes me. i think it likes me.
|(love)hold still, i'm giving you all the love.
|(joy)cuddle time. no arguing.
|(content)shh. the {itemName} is comfy.
|(playful)i'm keeping you. you're mine now. sort of.
|(love)tiny heartbeat. so tiny.
`},
pet_pat: { min: 6, lines: `
|(happy)good {itemName}. very good.
|(content)pat pat pat.
|(joy)it leaned into my hand!
|(love)you're the best {itemName} in the hollow.
|(curious)is this the right spot? behind the ears?
|(happy)gentle pats only. that's the rule.
|(shy)hello. may i? thank you.
|(joy)it likes it! look!
|(content)there you go. all patted.
|(playful)one more pat. okay, two more.
|(love)such a nice {itemName}.
|(happy)you're a lot bigger up close. and fluffier.
`},
pet_aww: { min: 6, lines: `
|(love)aww. {otherCharacter} has a new best friend.
|(joy)can i be next?
|(love)that's the cutest thing i've ever seen.
|(happy)the {itemName} likes you, {otherCharacter}!
|(shy)my heart did a little flip.
|(playful){otherCharacter}, share the {itemName}!
|(content)that's so sweet.
|(love)look at them. look!
`},
use_tend: { min: 6, lines: `
|(content)there. a bit of love for the {itemName}.
|(happy)grow big and strong, {itemName}.
|(curious)you look thirsty. or happy. hard to tell with plants.
|(joy)it perked up! did you see?
|(content)pat the soil, pick off the crinkly bits. done.
|(proud)this {itemName} is doing very well, thanks to me.
|(happy)i talk to it. that's the secret.
|(shy)good morning, {itemName}. i mean, hello.
|(content)plants like it when you're patient.
|(joy)a new leaf! it made a new leaf!
|(curious)i think it's a little taller than yesterday.
|(happy)you're my favourite plant. don't tell the others.
`},
use_admire: { min: 6, lines: `
|(curious)look how it catches the light.
|(joy)the {itemName} is perfect. i'm keeping it.
|(content)there's a whole tiny world in this {itemName}.
|(happy)this one's going in my scrapbook.
|(curious)i wonder how old this {itemName} is.
|(joy)ooh, it sparkles when you turn it.
|(content)some things are just nice to hold.
|(proud)best find of the day. maybe the week.
|(curious)if you squint it looks like a little moon.
|(happy)a treasure! a real one!
|(content)i'll call this one "sunday".
|(joy)look look look!
`},
use_shell: { min: 6, lines: `
|(curious)shh. i can hear the sea.
|(joy)it's whooshing! the sea's in there!
|(content)the {itemName} is singing a very slow song.
|(curious)how did the whole ocean fit in there?
|(happy)it sounds like rain far away.
|(dreamy)i'm listening to somewhere else.
|(content)waves. tiny waves.
|(curious)hello? is anyone in there?
`},
use_twig_draw: { min: 6, lines: `
|(happy)look, i drew you something in the dirt.
|(proud)it's a masterpiece. a dirt masterpiece.
|(playful)guess what it is! no, it's a cat.
|(content)drawing with a stick is very relaxing.
|(curious)is it a star or a wobbly fish? both.
|(joy)ta-da! art!
|(shy)it's not very good. it's a heart.
|(happy)i signed it. see? that squiggle is me.
`},
use_twig_wand: { min: 6, lines: `
|(playful)bibbidy... sparkle!
|(proud)this {itemName} is basically a wand.
|(happy)a stick wand! sticks count!
|(curious)did it work? it sort of worked.
|(playful)abracadabra-ish!
|(joy)sparks! from a stick!
|(shy)okay that one was mostly a fizzle.
|(content)every great witch starts with a good stick.
`},
use_snowball_hit: { min: 6, lines: `
|(joy)hey! {otherCharacter}!
|(playful)oh, it's ON now.
|(surprised)eek! cold cold cold!
|(joy)hahaha, right in the hat!
|(playful)you're going to regret that, {otherCharacter}!
|(happy)snowball fight! nobody's safe!
|(surprised)where did that come from? {otherCharacter}!
|(playful)revenge will be snowy.
|(joy)that was a good throw. i hate it. i love it.
|(surprised)it went down my collar!
`},
use_snowman: { min: 6, lines: `
|(happy)a button nose. perfect.
|(joy)hello, mister snow!
|(content)i think he needs a scarf. later.
|(proud)the best snowman in the hollow.
|(curious)do you think he gets lonely at night?
|(love)i'm giving him a hug even though he's cold.
|(playful)he looks like {otherCharacter}. a little.
|(happy)i patted his tummy round. it's round now.
`},
use_campfire: { min: 6, lines: `
|(content)toasty. so toasty.
|(happy)fire is the best kind of company.
|(curious)why do the sparks always want to go up?
|(content)crackle crackle.
|(joy)marshmallows next time. i'm putting it on the list.
|(dreamy)i could stay here till the stars come out.
|(content)my hands are warm all the way to the elbows.
|(happy)come sit, there's room by the fire.
|(curious)campfire stories? i know a spooky one. a nice spooky one.
|(content)everything smells like wood smoke and happy.
`},
use_storm: { min: 6, lines: `
|(scared)eek! that one was loud!
|(surprised)i felt that in my hat.
|(scared)i'm being brave. i'm being brave.
|(curious)the clouds are grumpy today.
|(surprised)whoa, it went flash!
|(shy)can someone hold my hand? just for a bit.
|(scared)is it going to rain on just me?
|(playful)i'm not scared. you're scared.
`},
use_gaze: { min: 6, lines: `
|(joy)look up! look!
|(curious)how far away do you think the {itemName} is?
|(content)i could watch the {itemName} all day.
|(dreamy)it makes me feel very small. in a nice way.
|(happy)hello up there, {itemName}!
|(curious)i wonder what the {itemName} thinks of us.
|(joy)it's even prettier than in books.
|(content)some things are for looking at. this is one.
|(dreamy)i'm making a wish on it. a quiet one.
|(happy)did you see? did everyone see?
`},
use_puddle: { min: 6, lines: `
|(joy)splash! splash!
|(playful)puddles are for jumping. that's the law.
|(happy)my boots are full of puddle now.
|(joy)biggest splash wins!
|(playful)did i get you? i got you.
|(content)rain makes the best toys.
|(joy)splosh! that was a good one.
|(happy)i'm all wet and i don't mind at all.
`},
use_mudpie: { min: 6, lines: `
|(proud)one mud pie, fresh from the oven. the ground oven.
|(happy)it's a pie! please don't eat it.
|(playful)i made you a pie. it's mostly dirt. with love.
|(content)patting it smooth is the best part.
|(joy)i'm a baker now!
|(curious)should i add a pebble on top? fancy.
|(proud)look at the crust on that.
|(happy)my hands are all mucky. worth it.
`},
use_puzzle: { min: 6, lines: `
|(proud)done! every piece!
|(joy)the last piece! it fit!
|(happy)it's a picture of a cat. i knew it.
|(content)puzzles make my brain feel tidy.
|(proud)i didn't even lose a corner piece.
|(joy)click! finished!
|(curious)i wonder who made this one.
|(happy)want to do it again? i'll mix it up.
`},
use_blocks_fall: { min: 6, lines: `
|(surprised)oops! it all fell down!
|(playful)that was on purpose. totally.
|(joy)crash! hahaha!
|(content)falling down is part of building.
|(playful)again! taller this time!
|(shy)i wobbled it. sorry, tower.
|(happy)the best part is knocking it down anyway.
|(surprised)it was SO tall though.
`},
use_blocks_tall: { min: 6, lines: `
|(proud)look how tall!
|(joy)it's taller than me! almost!
|(happy)one more block. careful... careful...
|(proud)i'm an architect now.
|(content)steady hands. steady.
|(joy)a tower for a tiny princess!
|(curious)how high can it go before it gets dizzy?
|(proud)nobody breathe on it.
`},
use_vroom: { min: 6, lines: `
|(playful)choo choo! all aboard!
|(happy)vroom vroom!
|(joy)round and round we go!
|(playful)next stop: the big rock!
|(content)the {itemName} is very fast. in its heart.
|(happy)beep beep, coming through!
|(playful)tickets please! one ticket for a witch!
|(joy)wheee!
`},
use_rocket: { min: 6, lines: `
|(joy)liftoff!
|(happy)to the moon! or the tree. whichever's first.
|(surprised)it really flew!
|(joy)did you see it go?!
|(proud)my rocket. the best rocket.
|(curious)i hope it comes back down.
`},
use_robot: { min: 6, lines: `
|(joy)it's walking on its own!
|(happy)hello, robot. i'm a witch.
|(curious)beep boop? does that mean hello?
|(playful)follow the robot!
|(content)it's a very polite robot.
|(joy)it did a little dance!
|(curious)what's it thinking about in there?
|(happy)we're friends now. it beeped twice.
`},
use_dice_six: { min: 6, lines: `
|(joy)a six! a six!
|(proud)i'm very lucky today.
|(happy)six! that's the biggest one!
|(playful)i'd like to see anyone beat that.
|(surprised)six! on the first try!
|(joy)lucky lucky lucky!
`},
use_slinky: { min: 6, lines: `
|(playful)boing. boing. boing.
|(joy)it's walking by itself! sort of!
|(happy)it's so stretchy!
|(curious)how does it know to go back?
|(playful)slinky, slinky, down the stairs. we don't have stairs.
|(joy)hehe, it tickles my hands.
`},
use_game_win: { min: 6, lines: `
|(proud)i won! i won!
|(joy)high score!
|(happy)i beat the big boss!
|(proud)nobody's better than me at this. except maybe someone.
|(joy)did you see that? the last jump!
|(playful)gg! that's what you say!
`},
use_game_lose: { min: 6, lines: `
|(sad)noooo, i fell in the pit again.
|(playful)the game cheated. probably.
|(sad)i lost. one more try?
|(shy)i got distracted by a butterfly.
|(playful)that boss is too mean.
|(content)i'll get it next time. i almost had it.
`},
use_typing: { min: 6, lines: `
|(proud)i wrote a poem. it's about moss.
|(happy)tap tap tap. writing is fun.
|(content)i'm writing down everything that happened today.
|(curious)how do you spell "marvellous"? oh well.
|(proud)a story! it has a dragon in it. a nice one.
|(happy)the keys go clicky. i love clicky.
|(content)dear diary... no, that's too fancy.
|(joy)done! it's three lines long and it's perfect.
`},
use_tv: { min: 6, lines: `
|(joy)ooh, it's the one with the dancing frogs!
|(surprised)oh no! oh no! oh, phew.
|(happy)ooh, this is my favourite bit coming up.
|(content)one more episode. just one.
|(curious)why is the little bear sad? oh, it's fine now.
|(joy)hahaha, he fell in the soup!
|(shy)i'm hiding behind my hat for the scary bit.
|(happy)come watch! there's room!
`},
use_phone: { min: 6, lines: `
|(happy)hello? hi! it's me!
|(joy)grandma witch! how are you?
|(playful)hello, is this the moon? can i speak to the stars?
|(curious)hello? hello? oh, it's a wrong number. a nice wrong number.
|(happy)yes, i'm eating my vegetables. mostly.
|(content)i'm just calling to say the hollow is lovely today.
|(playful)no, YOU hang up. no, YOU.
|(joy)they said hi back!
`},
use_tea: { min: 6, lines: `
|(content)a nice cup of tea fixes most things.
|(happy)pinky out. very fancy.
|(content)ahh. just right.
|(curious)is it chamomile? it tastes like a sleepy flower.
|(happy)tea time is the best time.
|(content)sip. sip. sigh.
|(shy)i blew on it so it wouldn't be hot. it's cold now.
|(joy)more tea, please! oh, it's pretend. still yes.
`},
use_teaparty: { min: 6, lines: `
|(joy)tea party! everyone gets a cup!
|(happy)would you like one lump or two? they're pretend lumps.
|(content)this is the best tea party ever.
|(playful)i'm the queen of the tea party today.
|(happy)pass the biscuits, please. the pretend ones.
|(content)good friends and warm tea.
|(joy)cheers! clink!
|(curious)what shall we talk about? clouds? clouds.
`},
use_potion: { min: 6, lines: `
|(surprised)whoa! i feel funny!
|(joy)it worked! something happened!
|(playful)i'm a little bit magic now. more than usual.
|(surprised)hic! oh no.
|(happy)it tasted like strawberries and thunder.
|(curious)was that supposed to happen?
|(joy)sparkly! i'm sparkly!
|(shy)i don't think i read the label.
`},
use_table: { min: 6, lines: `
|(content)a table is just a place for good conversations.
|(happy)i saved you all a seat.
|(curious)what shall we do at the table? oh! chat.
|(content)elbows off the table. that's the rule.
|(happy)this is a nice table. sturdy. friendly.
|(playful)i call the head of the table!
`},
use_den: { min: 6, lines: `
|(playful)you can't see me! i'm in the {itemName}!
|(happy)peekaboo!
|(content)it's cozy in there. i'd live in it.
|(joy)i'm back! did you miss me?
|(playful)the {itemName} is my secret base now.
|(shy)i just needed a minute. all better.
|(happy)there's a little nook in there just my size.
|(curious)did anyone notice i was gone?
`},
use_door: { min: 6, lines: `
|(surprised)nobody there.
|(curious)hello? hello? just air.
|(playful)knock knock. who's there? nobody. nobody who?
|(content)it's a door to nowhere. my favourite kind.
|(curious)i was sure someone knocked back.
|(shy)i'll close it again quietly.
`},
use_door_surprise: { min: 6, lines: `
|(joy)there was something behind the door!
|(surprised)a present! from nobody!
|(happy)the door had a secret!
|(joy)thank you, door!
|(curious)who left this here?
|(joy)surprise! for me!
`},
use_window: { min: 6, lines: `
|(curious)what's out there?
|(content)a window is a picture that changes.
|(dreamy)i can see the clouds going home.
|(happy)i spy with my little eye... a bird!
|(curious)is that the moon already?
|(content)watching the world go by.
|(dreamy)someone's having a nice day out there.
|(curious)hmm, i think it's going to rain later. or not.
`},
use_alarm: { min: 6, lines: `
|(surprised)AAH. who set that?!
|(playful)wake up, everybody! it's... some o'clock!
|(shy)sorry! sorry! i didn't know it would be that loud.
|(surprised)my ears are ringing!
|(playful)i definitely meant to do that.
|(content)there. it's quiet now. phew.
`},
use_hourglass: { min: 6, lines: `
|(curious)watch the sand go. it's very slow.
|(content)time's falling down, grain by grain.
|(dreamy)it's soothing, isn't it?
|(curious)what happens when it runs out? i flip it.
|(happy)i'm timing how long a cuddle takes.
|(content)shh. we're watching time.
`},
use_clock: { min: 6, lines: `
|(curious)it's {timeNow}!
|(happy)the clock says {timeNow}.
|(content){timeNow}. that's a nice time.
|(curious)tick tock. it's {timeNow}.
|(playful)it's {timeNow}. time for... something!
|(content)oh, {timeNow} already? the day's going by.
|(happy){timeNow}! almost snack time. it's always almost snack time.
|(curious)i looked. it's {timeNow}.
`},
use_gather: { min: 6, lines: `
|(proud)all tidy! {count} things in a neat pile.
|(happy)i gathered {count} little things. look!
|(content)everything in one place. so much better.
|(proud)tidying is magic too.
|(happy)here, a nice pile. you're welcome, hollow.
|(content)a place for everything.
|(joy){count} treasures in my basket!
|(proud)the hollow is a bit tidier now.
`},
use_puppet: { min: 6, lines: `
|(playful)the sock says hello! hello!
|(joy)his name is sir socks.
|(playful)what's that, sir socks? you're hungry? for feet?
|(happy)the sock thinks you're very nice.
|(playful)i'm not talking, the sock is.
|(joy)hahaha, the sock told a joke!
|(curious)do you think socks dream?
|(shy)the sock is braver than me.
`},
use_bath: { min: 6, lines: `
|(joy)bubbles! so many bubbles!
|(content)ahh. this is the life.
|(playful)splash attack!
|(happy)i'm going to be so clean.
|(content)a bath fixes everything.
|(dreamy)i might just stay here forever. or ten minutes.
|(joy)bubble beard! look!
|(content)warm water and nobody needs me. bliss.
`},
use_groom: { min: 6, lines: `
|(content)scrub scrub. sparkly clean.
|(happy)all fresh!
|(proud)minty teeth! ha!
|(content)brushing my hair makes it shine.
|(playful)i'm so clean i squeak.
|(happy)fluffy and dry!
|(content)a tidy witch is a happy witch.
|(proud)look how shiny!
`},
use_key_open: { min: 6, lines: `
|(joy)it opened!
|(proud)the {itemName} was waiting for me.
|(surprised)click! it worked!
|(happy)i knew this key belonged somewhere.
|(curious)what's inside? what's inside?
|(joy)unlocked! i'm a key genius!
`},
use_key: { min: 6, lines: `
|(curious)what does this key open?
|(curious)there must be a door somewhere for this.
|(content)every key has a lock. i'll find it.
|(dreamy)maybe it opens a secret room.
|(curious)it's a very old key. look at the twirly bit.
|(playful)i'll just keep it. for later. for mysteries.
`},
use_compass: { min: 6, lines: `
|(proud)this way!
|(curious)the arrow's pointing... over there!
|(playful)follow me! i'm an explorer!
|(happy)north is that way. probably.
|(joy)adventure, here i come!
|(curious)what's that way? let's find out.
`},
use_trophy: { min: 6, lines: `
|(proud)i'm a champion!
|(joy)for me? for me!
|(proud)i'd like to thank my hat.
|(happy)it's so shiny i can see my face.
|(proud)i'll put it somewhere everyone can see.
|(joy)winner winner!
`},
use_flag: { min: 6, lines: `
|(joy)hooray for the hollow!
|(playful)march! march! left right left!
|(proud)a parade! everyone join in!
|(happy)wave it high!
|(joy)the hollow is the best place!
|(playful)this flag means fun is happening.
`},
use_sign: { min: 6, lines: `
|(curious)it says... this way to adventure.
|(happy)the sign points home. nice sign.
|(curious)hmm. someone wrote "beware of cuddles".
|(content)signs are very helpful. this one says hello.
|(playful)it says "no witches allowed". i'm ignoring it.
|(curious)that way to the moss, this way to the moon.
`},
use_mail_yes: { min: 6, lines: `
|(joy)there's a letter! for me!
|(surprised)mail! real mail!
|(happy)someone wrote to me!
|(joy)ooh, a letter! i wonder who it's from.
|(happy)the mailbox had a surprise in it today.
|(curious)a letter with a little star on the envelope. ooh.
`},
use_mail_no: { min: 6, lines: `
|(content)nothing today. maybe tomorrow.
|(curious)empty. just a spider. hi spider.
|(shy)no letters. that's okay.
|(content)i'll check again later.
|(playful)dear mailbox, please have letters next time. love, me.
|(curious)nothing but a leaf. a nice leaf, though.
`},
use_feeder: { min: 6, lines: `
|(happy)seeds for the birds!
|(content)come eat, little birds. it's free.
|(joy)i hope someone comes to live here.
|(curious)do birds like sunflower seeds? everyone does.
|(happy)a tiny restaurant for birds.
|(content)filled to the top.
`},
use_skeleton: { min: 6, lines: `
|(playful)rattle rattle! dance with me!
|(joy)he's got rhythm!
|(surprised)he's spooky but he can boogie!
|(playful)bones are just a really thin costume.
|(happy)a spooky dance party!
|(joy)clickety clack! clickety clack!
`},
use_dig: { min: 6, lines: `
|(thinking)right. digging. how hard can it be?
|(happy)dig, dig, dig, little hole!
|(curious)i wonder what's under the hollow. more hollow?
|(playful)if i dig far enough do i come out the bottom of the island?
|(content)the soil smells like rain.
|(thinking)every good treasure starts as a hole.
|(happy)scoop and toss! scoop and toss!
|(curious)there's something down here. i can feel it in my boots.
`},
use_dig_find: { min: 6, lines: `
|(surprised)ooh! a {itemName}! the ground was keeping it for me.
|(joy)i dug up a {itemName}! look look look!
|(happy)a {itemName}. buried treasure, sort of.
|(curious)how did a {itemName} get all the way down there?
|(joy)found one! a muddy little {itemName}.
|(playful)the hole gave me a {itemName}. fair trade.
|(happy)hello, {itemName}. you can come out now.
`},
use_dig_shard: { min: 6, lines: `
|(joy)a star shard was sleeping in the soil!
|(surprised)something sparkly! it's a shard!
|(happy)the island was hiding a little star. i found it.
|(joy)shiny shiny! dug up a shard for you!
|(content)see? digging is magic, really.
|(playful)i'm a treasure witch now.
`},
use_dig_nothing: { min: 6, lines: `
|(sleepy)just dirt. very nice dirt, though.
|(thinking)hmm. a hole. a good hole. nothing in it.
|(content)no treasure, but my arms feel strong.
|(shy)i'll fill it back in so nobody trips.
|(playful)i found... more ground.
|(happy)a worm waved at me. that counts.
`},
use_rake: { min: 6, lines: `
|(content)swish, swish. leaves into a heap.
|(happy)a leaf pile! for jumping in later!
|(thinking)every leaf to its proper place.
|(joy)crunchy ones and soft ones, all together now.
|(content)raking is like brushing the island's hair.
|(playful)i'm making a leaf mountain.
`},
use_tinker: { min: 6, lines: `
|(thinking)tap tap tap. making something!
|(happy)measure twice, hammer once. or the other way.
|(thinking)this bit goes... here. probably.
|(content)i like the sound it makes. tink, tink.
|(curious)what am i building? i'll know when it's done.
|(playful)stand back. genius at work.
|(thinking)nearly... nearly...
|(happy)a little wood, a little hope.
`},
use_tinker_ouch: { min: 6, lines: `
|(sad)ow! my thumb!
|(surprised)eep! missed the nail, found my finger.
|(shy)that didn't happen. nobody saw that.
|(sad)owie. i'm okay. it's a small owie.
|(playful)hammer one, me zero.
|(thinking)ouch. back to work, though.
`},
use_tinker_made: { min: 6, lines: `
|(joy)i made a {itemName}! with my own hands!
|(proud)ta-da! one {itemName}, slightly wonky, very loved.
|(happy)look! a {itemName}! it's even mostly straight.
|(joy)it's finished! a {itemName} for the hollow!
|(proud)i'm basically a carpenter now. a {itemName} carpenter.
|(happy)made a {itemName}. you can use it, if you like.
`},
use_tinker_practice: { min: 6, lines: `
|(thinking)hmm. not quite a thing yet. more practice.
|(content)i didn't make anything, but i made it better.
|(shy)it's... a lump. a practice lump.
|(thinking)next time it'll be something real.
|(happy)getting the hang of it!
|(thinking)a few more goes and i'll build something proper.
`},
use_snip: { min: 6, lines: `
|(content)snip, snip, snip.
|(thinking)careful... careful... round the corner.
|(happy)paper is so brave. it lets me cut it.
|(curious)what if i fold it first? ooh.
|(playful)snippity snip!
|(thinking)a little cut here, a little one there.
`},
use_sew: { min: 6, lines: `
|(content)in and out, in and out.
|(thinking)tiny stitches. tiny, tiny stitches.
|(happy)sewing is like drawing with thread.
|(thinking)this colour, or that colour? both.
|(shy)don't watch, i'm not very good yet.
|(content)a quiet job for a quiet minute.
`},
use_craft_made: { min: 6, lines: `
|(joy)i made a {itemName}!
|(happy)look! a {itemName}, just for the hollow.
|(proud)one handmade {itemName}, coming up.
|(joy)it's a {itemName}! i didn't even know it would be.
|(love)i made you a {itemName}. well, us. the hollow.
|(happy)crafted with care. a {itemName}!
`},
use_mop: { min: 6, lines: `
|(thinking)tidy time!
|(content)swish and swoosh. clean floors make happy feet.
|(happy)bubbles everywhere!
|(thinking)where does all this dust come from? the sky?
|(playful)i'm a mop witch. fear my sparkle.
|(sleepy)tidying is nice. tidying is... a lot.
|(content)everything in its place.
`},
use_mop_done: { min: 6, lines: `
|(proud)all neat! i put the stray things in a pile.
|(happy)sparkly clean. well, cleaner.
|(content)there. now it looks like somebody loves it here.
|(joy)tidy hollow, happy hollow!
|(sleepy)done. i need a little sit down.
|(proud)look how shiny!
`},
use_dressup: { min: 6, lines: `
|(happy)how do i look?
|(joy)ooh, it's my colour!
|(playful)twirl test!
|(shy)is it too much? it's a little bit much.
|(curious)does it suit me? be honest.
|(joy)i feel fancy!
|(love)i'm keeping this forever. or for an afternoon.
|(happy)a {itemName}! for me? for the moment, yes.
`},
use_dressup_friend: { min: 6, lines: `
|(joy)you look lovely!
|(happy)ooh, that's very you.
|(playful)fancy! are we going somewhere?
|(love)so pretty! spin again!
|(curious)can i try it after?
|(happy)it suits you better than the sky suits the moon.
|(playful)very dashing. ten out of ten.
`},
potion_brew_start: { min: 6, lines: `
|(happy)right! into the cauldron you go, little {itemName}.
|(thinking)a pinch of this… a splash of that…
|(playful)bubble bubble, no trouble. probably.
|(curious)i wonder what this one does.
|(happy)potion time!
|(thinking)stir clockwise. or was it the other way?
|(playful)stand back, i'm doing science. witch science.
`},
potion_brew_done: { min: 6, lines: `
|(joy)it worked! {itemName}! into my bag it goes.
|(proud)one bottle of {itemName}. perfect colour, too.
|(playful)hehe. {itemName}. i know exactly who this is for.
|(happy)done! {itemName}, still warm.
|(proud)another potion for the collection!
|(playful)ooh, this {itemName} is going to be fun.
`},
potion_brew_mystery: { min: 6, lines: `
|(surprised)hm. it's a funny colour. i'll call it a mystery.
|(curious)what did i just make?
|(playful)nobody knows what this does. not even me. perfect.
|(thinking)i think it's a potion. it's definitely wet.
|(shy)it went a bit muddy. it's fine. it's probably fine.
|(curious)a new recipe! or a soup. we'll see.
`},
potion_drink: { min: 6, lines: `
|(playful)bottoms up!
|(curious)let's see what this does…
|(happy)gulp!
|(thinking)tastes like… purple?
|(playful)here goes nothing!
|(joy)for science!
`},
potion_prank: { min: 6, lines: `
|(playful)hey {otherCharacter}! catch!
|(playful)sorry, {otherCharacter}! not sorry!
|(playful)hehe. this one's for you, {otherCharacter}.
|(joy)surprise, {otherCharacter}!
|(playful){otherCharacter}, hold still a moment…
|(playful)ready, {otherCharacter}? no? too late!
|(playful)a little present, {otherCharacter}! splash!
`},
potion_victim: { min: 6, lines: `
|(surprised){otherCharacter}! what did you do?!
|(grumpy){otherCharacter}! oh, you're going to get it.
|(surprised)whaaat? {otherCharacter}!!
|(playful)okay, {otherCharacter}. that was a good one.
|(shy)why does everyone always do this to me…
|(joy)hahaha! again! do it again!
|(surprised)i feel… different. {otherCharacter}?!
`},
potion_unfrog: { min: 6, lines: `
|(surprised)ribb— oh! i'm me again!
|(happy)back to normal. i kind of miss the hopping.
|(playful)being a frog was fun, honestly.
|(shy)nobody saw that. ribbit. i mean, hello.
|(happy)phew. my hat came back.
|(curious)do i still smell like pond?
`},
tree_shake: { min: 6, lines: `
|(surprised)whoa! the old tree's shaking!
|(happy)petals everywhere! it's snowing pink.
|(playful)did you just shake the tree? do it again.
|(curious)something rustled up there… was that you?
|(joy)leaf confetti! the tree likes you.
|(content)shh, it's whispering. old trees do that.
|(surprised)eep, a leaf landed on my hat.
|(playful)careful, apples bonk.
|(happy)it smells like spring when it shakes.
|(thinking)i think the tree was ticklish.
`},
tree_sit: { min: 6, lines: `
|(content)the shade under here is the best shade.
|(sleepy)i could stay under this tree all day.
|(calm)listen… the leaves sound like soft rain.
|(happy)this tree has seen every one of our days.
|(thinking)i wonder how old it is. older than tea, probably.
|(content)a little sit. just a little one.
|(curious)a blossom just landed in my lap.
|(sleepy)mm. dappled light. very sleepy light.
`},
fw_cake_hold: { min: 5, lines: `
|(excited)i saved you the best slice!
|(happy)this cake is SO good. you have to try it.
|(proud)look! cake! for you!
|(playful)catch!
|(joy)i made this one specially. here it comes!
|(excited)ready? hands out!
`},
fw_cake: { min: 5, lines: `
|(shy)i like it so much i tried throwing it to you… but i realise you have no arms. sorry.
|(blush)oh. oh no. you don't have arms, do you. sorry about the screen.
|(surprised)it… stuck to the glass. i'll bake you another one. a flatter one.
|(shy)in my head you caught it. in my head it went really well.
|(thinking)note to self: the person behind the glass cannot catch. noted.
|(sad)i just wanted you to have some… now it's on your window.
|(playful)well. now your screen smells like strawberries. you're welcome?
|(blush)sorry sorry sorry. it looked tastier before it hit the glass.
`},
fw_cake_wipe: { min: 5, lines: `
|(happy)oh good, you wiped it. phew.
|(shy)thank you for cleaning that. i'm so embarrassed.
|(playful)did you lick it first? i won't tell.
|(content)all clean. the sky looks nicer without frosting on it.
|(blush)you didn't have to tidy up after me… thank you.
|(curious)where did it go? did you eat it after all?
`},
fw_tap: { min: 5, lines: `
|(curious)tap tap. hello? is anyone in there?
|(playful)knock knock. it's me. from the inside.
|(curious)is this thing on?
|(thinking)this window is very clean. suspiciously clean.
|(happy)hello out there! tap once if you can hear me.
|(curious)i can see a big shape out there. is that you?
`},
fw_tap_after: { min: 5, lines: `
|(happy)i think it heard me. hi!
|(thinking)no answer. maybe you're shy too.
|(content)it's okay. i know you're there.
|(playful)i'll knock louder next time.
|(curious)you blinked. i saw. that counts as hello.
|(shy)sorry, was that too loud? i'll stop.
`},
fw_wave: { min: 5, lines: `
|(joy)hiiii! hello! over here!
|(excited)i see you! i see you seeing me!
|(happy)hello, sky person!
|(playful)wave back! go on!
|(love)just wanted to say hi. that's all. hi.
|(excited)hello hello hello!
`},
fw_wave_after: { min: 5, lines: `
|(happy)okay. that was nice. carry on.
|(content)i'll go back to being normal now.
|(shy)did you wave back? i'm going to pretend you did.
|(joy)best wave of the day.
|(playful)same time tomorrow?
|(love)you're my favourite person on the other side.
`},
fw_fog: { min: 5, lines: `
|(playful)hahhh.
|(curious)let me fog up the glass a bit… hahhh.
|(content)wait, wait. watch this.
|(playful)this is my canvas now.
|(happy)i'm drawing you something.
`},
fw_fog_after: { min: 5, lines: `
|(love)a heart. for you. it'll fade, but i meant it.
|(blush)it came out a bit wonky. it's still a heart.
|(happy)there. now the screen likes you too.
|(shy)don't wipe it… okay you can wipe it.
|(proud)my best window drawing yet.
`},
fw_note_say: { min: 5, lines: `
|(excited)i wrote you something! hold on!
|(shy)i made you a note. don't laugh.
|(playful)incoming mail!
|(happy)paper plane delivery for the person outside!
|(proud)i folded it myself. here!
`},
fw_note: { min: 5, lines: `
|(happy)dear you. i don't know what your hollow looks like, but i hope it has a nice tree.
|(happy)dear you. thank you for the snacks. and the hats. mostly the snacks.
|(happy)dear you. when you're gone, i keep your spot warm. that's all.
|(happy)dear you. i think about what you're doing out there. eating cake, probably.
|(happy)dear you. you have very nice clicking. i noticed.
|(happy)dear you. if you're tired, you're allowed to rest. we'll be here.
|(happy)dear you. today i found a shiny pebble. i named it after you.
|(happy)dear you. i tried to send you a hug, but it got stuck in the glass. it's still there. go on, take it.
|(happy)dear you. sometimes i wave even when you're not looking. just in case.
|(happy)dear you. do you have friends out there too? i hope they're nice to you.
`},
fw_flower: { min: 5, lines: `
|(happy)i picked this for you. it's the nicest one.
|(shy)here… for your side of the window.
|(love)a flower for you. you can keep it.
|(proud)look how pretty! it's yours.
|(content)i thought your screen needed a flower.
`},
fw_flower_after: { min: 5, lines: `
|(happy)it fits nicely in the corner, look.
|(content)there. now you've got a bit of the hollow with you.
|(shy)i hope you like daisies. or whatever it turned into.
|(love)keep it until it wilts. then i'll pick another.
|(playful)pressed flower! i pressed it on the glass. it counts.
`},
fw_bonk: { min: 5, lines: `
|(surprised)ow! the window again.
|(sad)ow. who put a screen there.
|(surprised)oof. i forgot you were behind glass.
|(playful)i meant to do that. totally meant to.
|(shy)…don't tell anyone i did that.
|(thinking)note to self: the world has an edge. and it's hard.
|(surprised)ouchie. why is the air so solid here.
`},
errand_forage: { min: 5, lines: `
|(happy)i'm off to the grove. the bushes should be ripe by now.
|(curious)i wonder what's grown back in the grove…
|(playful)forage time! back soon with pockets full.
|(content)a little walk to the mushroom grove, i think.
|(excited)berries! i can feel it. the grove is calling.
|(thinking)we're low on ingredients. i'll go and look.
`},
errand_store: { min: 5, lines: `
|(content){itemName} goes in the chest. safe and sound.
|(happy)tidied the {itemName} away for later.
|(proud)pantry's getting nice and full.
|(thinking)can't leave {itemName} lying about. in you go.
|(content)there. a place for everything.
|(playful)the chest says thank you for the {itemName}.
`},
errand_snack: { min: 5, lines: `
|(happy)my tummy says it's pantry time.
|(happy)i saved some {itemName} for exactly this moment.
|(playful)just a little snack. a small one. a medium one.
|(content)time for a bite of {itemName}.
|(sleepy)snack first, then a nap. that's the plan.
`},
potion_forage: { min: 6, lines: `
|(happy)ooh, ripe {itemName}! i'll take these.
|(joy)the bush gave me some {itemName}!
|(content)picked some {itemName} for the pantry.
|(curious){itemName}… perfect for a potion.
|(happy)a handful of {itemName}. thank you, little bush.
|(playful){itemName}! someone's getting pranked later.
`},
}};
