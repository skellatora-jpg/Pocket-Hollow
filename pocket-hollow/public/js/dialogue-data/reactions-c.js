// Item reactions, part 3: things vanishing, being moved by the player, wanting to keep something,
// and gentle refusals for requests that don't belong in a cozy hollow.
export default { groups: {
react_gone: { min: 100, lines: `
|(surprised)where did it go?
|(surprised)…the {itemName}?
|(surprised)it was right here.
|(surprised)where'd the {itemName} go?
|(surprised)it's gone.
|(sad)bye, {itemName}.
|(surprised)did it leave? without saying bye?
|(surprised)hello? {itemName}?
|(surprised)i only looked away for a second.
|(surprised)it vanished!
|(surprised)…i don't understand.
|(surprised)where do things go when they go?
|(sad)i liked that {itemName}.
|(surprised)is it hiding?
|(surprised)did you take it?
|(surprised)poof. just like that.
|(surprised)wait, come back!
|(surprised)it was here. i'm sure it was here.
|(thinking)maybe it went home.
|(sad)it didn't even wave.
|(surprised)where…?
|(surprised)…?
|(surprised)gone. like a dream.
|(thinking)maybe it was never there at all.
|(surprised)i'm checking under the grass.
|(surprised)it's not under the grass.
|(sad)i'll miss it a little.
|(surprised)the hollow ate it?
|(surprised)did i blink it away?
|(thinking)it's somewhere. everything's somewhere.
|(surprised)hey! i was looking at that!
|(sad)oh. okay. bye then.
|(surprised)rude. it didn't say goodbye.
|(thinking)things come and things go. mostly go.
|(surprised)where did it go? where does anything go?
|(surprised)i had plans with that {itemName}.
|(sad)*looks at the empty spot*
|(thinking)maybe the moon borrowed it.
|(surprised)…it's not behind me either.
|(surprised)it just… stopped being here.
|(sad)i didn't get to say goodbye.
|(surprised)abracadabra? no, wrong way round.
|(thinking)i'll remember it. that's almost the same.
|(surprised)is this a magic trick?
|(surprised)put it back! please?
|(surprised)it was just there!
|(sad)farewell, {itemName}. you were a good one.
|(surprised)the {itemName} has left the hollow.
|(thinking)hm. object permanence is hard.
|(surprised)i'll look for it later.
|(surprised)did it go to the shiny place?
|(sad)the spot feels empty now.
|(surprised)i was getting attached to that.
|(surprised)wait wait wait. where.
|(surprised)…where. just where.
|(thinking)if a {itemName} vanishes and nobody sees, did it vanish?
|(surprised)eh? it's gone gone.
|(sad)aw.
|(surprised)is it coming back?
|(thinking)it'll come back. maybe. probably not.
happy|(surprised)oh! it's gone! …that's okay, i'm still happy.
excited|(surprised)WAIT. WHERE IS THE {itemName}?!
calm|(content)gone. that's alright.
sleepy|(sleepy)…eh? gone? …okay… *yawn*
sad|(sad)…and now it's gone too.
grumpy|(grumpy)hmph. i was using that.
anxious|(scared)where did it go? is it okay?
curious|(curious)where do vanished things go? i need to know.
shy|(sad)…oh. it left.
bold|(surprised)hey! give it back!
playful|(playful)hide and seek? i'll find it!
serious|(thinking)it has been removed. understood.
tidy|(content)oh, tidied away. that's fine.
messy|(sad)nooo, my stuff!
stranger|(surprised)oh. did you move it?
friend+|(surprised)did you take it? you can tell me.
best+|(sad)you made it vanish? …okay. i trust you.
devoted|(content)it's okay. as long as you don't vanish.
night|(surprised)it vanished into the night.
rain|(surprised)washed away? by the rain?
mist|(surprised)the mist took it.
witch|(surprised)was that a disappearing spell? not mine.
critter|(surprised)*confused sniffing*
|(surprised){playerName}, where did it go?
|(surprised){playerName}! the {itemName} vanished!
|(thinking)maybe it's in the {itemName} place now.
|(surprised)did i lose it? i didn't lose it. it lost me.
|(sad)i'll keep its spot warm.
|(surprised)…but it was right there.
|(thinking)i'll draw it from memory. it had… a shape.
|(surprised)i'll ask the fireflies. they see everything.
|(surprised)hm. where did i put it? i didn't put it.
|(sad)it's okay. it had a good time here.
|(surprised)i turned around and the {itemName} turned into nothing.
|(sad)i'll leave a little space where it was.
|(thinking)maybe it's off on its own adventure now.
|(surprised)it was here a moment ago, i promise.
|(surprised)did the grass swallow it? bad grass.
|(thinking)i'll pretend it went to visit a friend.
|(sad)goodbye, little {itemName}. safe travels.
|(surprised)uh. the {itemName} is missing.
|(thinking)hmm. a mystery for later.
`},
react_moved: { min: 100, lines: `
|(surprised)it moved!
|(surprised)are you alive?
|(surprised)then why are you moving?
|(surprised)you're not supposed to do that.
|(joy)do it again!
|(surprised)whoa. it flew.
|(surprised)hey! it's floating!
|(surprised)is that you doing that?
|(surprised)the {itemName} is going for a walk.
|(surprised)where are you taking it?
|(joy)wheee! for the {itemName}.
|(surprised)put it down! no wait, carry on.
|(surprised)it can fly?
|(curious)how are you doing that?
|(surprised)i saw that.
|(surprised)…{itemName}s don't move.
|(surprised)is it haunted? it's haunted.
|(playful)hehe, again!
|(surprised)wait for me!
|(surprised)that's a very mobile {itemName}.
|(surprised)it was over there and now it's over here.
|(surprised)you're cheating. {itemName}s can't walk.
|(curious)is there a string? i don't see a string.
|(surprised)hey, where's it going?
|(surprised)gently! gently.
|(surprised)careful with it.
|(joy)hehe. it's dancing.
|(surprised)it's like magic. is it magic?
|(surprised)…i'm not chasing it. i'm walking fast.
|(surprised)i'll follow it.
|(surprised)are we playing? i think we're playing.
|(surprised)i don't think it wants to move.
|(surprised)now it's somewhere new.
|(surprised)hmm. it was fine where it was.
|(surprised)you have a magic hand.
|(surprised)the {itemName} got an adventure.
|(surprised)put it back! …that's not where it was.
|(surprised)that's not where it goes.
|(curious)so that's where it lives now.
|(joy)fly, {itemName}, fly!
|(surprised)are you moving it or is it moving you?
|(surprised)is it scared? it's running away.
|(surprised)don't drop it!
|(surprised)whoa, whoa, okay.
|(joy)that was so cool.
|(surprised)…you're very strong.
|(surprised)i want a turn.
|(surprised)can you make me fly too? no? okay.
|(surprised)it went zoom.
|(curious)why did you move it there?
|(curious)is that a better spot? it might be a better spot.
|(surprised)hey!
|(surprised)…!
|(surprised)eh?
|(surprised)that's not normal. i love it.
|(joy)do it again. do it again!
|(surprised)i think the {itemName} is dizzy now.
|(surprised)now it's a travelling {itemName}.
|(surprised)is it trying to get away from me?
|(surprised)i'm watching you. and the {itemName}.
happy|(joy)hehe! it's flying! that's so fun!
excited|(joy)WHOA! AGAIN!
calm|(content)oh. you moved it. that's fine.
sleepy|(sleepy)…it's… moving… or i'm dreaming…
sad|(surprised)…oh. it moved. that's kind of funny.
grumpy|(grumpy)hmph. i liked it where it was.
anxious|(scared)wh-why is it moving?
curious|(curious)how? how does it float? tell me.
shy|(surprised)…eep. it moved.
bold|(proud)i bet i could carry it further.
playful|(playful)i'll race it! go!
serious|(thinking)you're relocating it. noted.
tidy|(content)oh good, a better spot. tidier.
messy|(happy)move everything! chaos!
stranger|(surprised)um. you can move things?
friend+|(joy)you're so silly. do it again!
best+|(joy)you always make things fun.
devoted|(love)you could move anything and i'd still look at you.
night|(surprised)a flying {itemName} at night! like a shooting star.
rain|(surprised)careful, it's slippery!
witch|(surprised)that's a levitation spell! …isn't it?
witch|(surprised)you're doing magic? without a hat?
critter|(surprised)*chases after it*
|(surprised){playerName}! it's moving!
|(joy){playerName}, do it again!
|(surprised)are you the wind? you're not the wind.
|(surprised)i think it likes being carried.
|(surprised)*follows it with her eyes*
|(surprised)it's on the move!
|(surprised)where it goes, i go.
|(surprised)i'll pretend i didn't see. i saw.
|(surprised)that's a brave {itemName}.
|(joy)it's like a parade of one.
|(surprised)it's floating! like a bubble!
|(joy)hehe, the {itemName} is on a trip.
|(surprised)wait, that's my {itemName}. where's it going?
|(curious)you're very good at moving things.
|(surprised)…how did it get all the way over there?
|(joy)swoosh!
|(surprised)is the {itemName} running away from home?
|(surprised)hold on, i'm coming!
|(curious)it looks happier over there, actually.
`},
react_keep: { min: 100, lines: `
|(love)can i keep this one?
|(love)can i keep it? please?
|(love)this one's mine. if that's okay.
|(love)i want to keep it forever.
|(love)can it stay? with me?
|(love)i'll take good care of it.
|(love)i'm keeping it. i've decided.
|(love)may i? may i keep it?
|(love)it's my favourite now.
|(love)please can i keep it?
|(love)i'll put it in my nest.
|(love)this is my treasure now.
|(love)i'll name it. that means it's mine.
|(love)i've never had a {itemName} of my own.
|(love)can we keep it? say yes.
|(love)i'll keep it safe. promise.
|(love)this one is special.
|(love)i want this one. not another one. this one.
|(love)it's different from the others. it's mine.
|(love)can i hold it a bit longer?
|(love)i'm not letting go.
|(love)i'll treasure it.
|(love)my very own {itemName}.
|(love)it belongs with me. i can feel it.
|(love)i'll keep it under my hat.
|(love)this is the one.
|(love)i'm going to keep it next to my bed.
|(love)can it be my friend? my keeping friend?
|(love)i'll never forget this {itemName}.
|(love)it's precious.
|(love)i'm adopting it.
|(love)mine. please?
|(love)can i? can i, can i?
|(love)i'd like to keep this. if it's not too much to ask.
|(love)it makes me happy. can i keep it?
|(love)i want to keep it so much.
|(love)i'll look after it every day.
|(love)this {itemName} and i are a team now.
|(love)i'll give it a little spot of its own.
|(love)it feels right in my hands.
|(love)i'll keep it and tell it stories.
|(love)a keepsake!
|(love)i'm going to remember today because of this.
|(love)i'll keep it forever and ever.
|(love)i'll polish it every morning.
|(love)it's the best {itemName}. i'm keeping it.
|(love)can this one stay forever?
|(love)there's no other {itemName} like this one.
|(love)it's special because you gave it to me.
|(love)i'll make it a little bed.
|(love)i love it. it's mine now. okay?
|(love)this one goes in the treasure pile.
|(love)my nest needs this.
|(love)*holds it close*
|(love)i'm keeping it. you can visit it.
|(love)it's so me. i'm keeping it.
|(love)can i keep it, {playerName}?
|(love){playerName}, please, can it be mine?
|(love)i'll keep it right here. near me.
|(love)i'll protect it from the wind.
happy|(love)i'm so happy! can i keep it?
excited|(joy)CAN I KEEP IT? PLEASE PLEASE PLEASE?
calm|(content)i think i'll keep this one. quietly.
sleepy|(sleepy)…can i keep it… for napping…
sad|(love)…can i keep it? it makes me feel better.
grumpy|(content)hmph. i'm keeping it. don't argue.
anxious|(love)is it okay if i keep it? i'll be careful.
curious|(love)i want to keep it and figure it out.
shy|(shy)…um… could i… keep it? only if that's okay.
bold|(proud)this is mine! …i mean, may i?
playful|(playful)finders keepers! hehe. can i though?
serious|(content)i'd like to keep this, if you don't mind.
tidy|(content)i'll give it a proper place. can i keep it?
messy|(happy)it goes on my pile! can i?
stranger|(shy)um… would it be okay if i kept it?
friend+|(love)can i keep it, friend? i'll take care of it.
best+|(love)it reminds me of you. can i keep it?
devoted|(love)everything you give me, i keep. this one too.
night|(love)i'll keep it by my pillow tonight.
morning|(love)i'll keep it all day. starting now.
rain|(love)i'll keep it dry. can i keep it?
snow|(love)i'll keep it warm. can i?
witch|(love)every witch has a treasure. this is mine.
witch|(love)i'll keep it in my hat. witches do that.
critter|(love)*hugs it and won't let go*
|(love)i'm keeping it. you're the best.
|(love)it's going in my memory book too.
|(love)it's not just any {itemName}. it's this {itemName}.
|(love)can i? it would make me so happy.
|(love)*looks at you with big eyes*
|(love)i'll keep it forever. forever is a long time. still yes.
|(love)i feel like it chose me.
|(love)thank you for letting me keep it.
|(love)i'll keep it next to my other favourite things.
|(love)please. i'll be so good.
|(love)it fits in my hands perfectly. can i keep it?
|(love)i'll keep it close, like a secret.
|(love)this {itemName} feels like home.
|(love)i want to keep it so i can remember today.
|(love)i'll give it the best spot in the hollow.
|(love)can i keep it? i'll share it with the fireflies.
|(love)it's this one. i've decided it's this one.
`},
react_refuse: { min: 60, lines: `
|(shy)i don't think i should have that.
|(shy)hmm, no. that's not very cozy.
|(shy)let's make something nicer instead?
|(shy)the hollow doesn't want that one.
|(shy)i'd rather not. how about a teacup?
|(shy)that's not a hollow kind of thing.
|(shy)no thank you. maybe a flower?
|(shy)i'll pass on that one.
|(shy)that doesn't feel right here.
|(shy)my hat says no.
|(shy)let's keep things soft and nice.
|(shy)nope. something cuddly instead?
|(shy)i don't think the moss would like that.
|(shy)hmm. no. a cupcake?
|(shy)that's a bit too much for us.
|(shy)not in the hollow, sorry.
|(shy)the fireflies voted no.
|(shy)i'd feel funny with that around.
|(shy)can we choose something gentler?
|(shy)…no. but i'm not cross.
|(shy)i don't think that's for us.
|(shy)let's not. how about a kite?
|(shy)that one stays outside the hollow.
|(shy)the magic won't make that. it's picky.
|(shy)i tried. the magic said no.
|(shy)nope! a balloon instead?
|(shy)too spiky for a cozy place.
|(shy)that's a no from me. a yes to cocoa though.
|(shy)i don't want that one, thank you.
|(shy)let's spawn something that makes us smile.
|(shy)not that. something with sprinkles?
|(shy)i think we can do better than that.
|(shy)the hollow is for gentle things.
|(shy)hmm, no. but i like you!
|(shy)that's not very hollow-ish.
|(shy)maybe a rubber duck instead?
|(shy)i'll say no, but nicely.
|(shy)that wouldn't be cozy.
|(shy)my spell book doesn't have that page.
|(shy)no thank you. how about a blanket?
|(shy)that's a grown-up thing. i'm a small witch.
|(shy)hmm. the hollow makes a face at that.
|(shy)let's keep the hollow sweet.
|(shy)that's not a toy. let's pick a toy.
|(shy)not today. or ever. something else?
shy|(shy)…um… no, please.
bold|(grumpy)nope! not in my hollow!
playful|(playful)ha, no! try "rainbow".
serious|(thinking)that isn't appropriate here. something else?
tidy|(content)that wouldn't fit. at all.
curious|(curious)why would we want that? something else!
grumpy|(grumpy)no. absolutely not.
sleepy|(sleepy)…no… something soft…
anxious|(scared)n-no, please, not that.
happy|(happy)no thank you! but let's make something fun!
friend+|(content)you know i don't like that kind of thing.
best+|(content)you're teasing me. something nice, please.
witch|(shy)witches have rules. that's against the rules.
critter|(shy)*shakes head*
|(shy){playerName}, something cozier, please?
|(shy)let's not, {playerName}. a flower?
`},
}};
