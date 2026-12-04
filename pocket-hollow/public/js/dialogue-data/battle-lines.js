// Phase 16: portal battle banter. Cozy, never mean: Gloomlings are mischief-makers, not baddies.
// {itemName} = the Gloomling, {spellName} = the kind of magic, {otherCharacter} = a friend.
export default { groups: {
battle_start: { min: 16, lines: `
|(proud)portal's open! wands ready, everyone!
|(playful)ooh, here come the wigglers!
|(proud)right! let's shoo them home nicely.
|(surprised)something's coming through! it's… fuzzy?
|(happy)gloomling time! i've been practising.
|(proud)stand together and nobody gets bopped.
|(playful)i call dibs on the first one!
|(shy)i'll stay at the back and help, okay?
|(proud)hats on straight. here we go.
|(happy)don't worry, they only want to make a mess.
|(curious)i wonder what kind come out today.
|(proud)sparkles at the ready!
|(playful)let's send them home with confetti.
|(content)deep breath. we've got this.
|(happy)star keeper's watching. let's make them proud!
|(surprised)eep! okay. okay. i'm brave.
`},
battle_wave: { min: 16, lines: `
|(proud)more of them! keep going!
|(playful)round two! or three. i lost count.
|(surprised)there's a whole new bunch!
|(happy)another wave! we're getting good at this.
|(proud)stay together, here they come.
|(content)i saved some mana for this one.
|(playful)they keep coming! must be a party.
|(proud)wands up, friends!
|(surprised)ooh, these ones look different.
|(happy)more confetti incoming!
|(proud)nobody's getting past us.
|(curious)what's this lot like?
|(playful)hello again, wigglers!
|(content)steady now. one at a time.
|(proud)we did the last lot. we can do this lot.
|(happy)my sparkles are all warmed up now.
`},
battle_wave_clear: { min: 16, lines: `
|(joy)all gone! that was brilliant!
|(proud)not a single wiggler left!
|(happy)phew! quick breather, then more?
|(joy)confetti everywhere! i love this part.
|(content)a little rest. my wand's all warm.
|(proud)we make a really good team.
|(happy)did you see my last one? pop!
|(playful)is that all? i was just getting started.
|(sleepy)that was a lot of sparkles. yawn.
|(joy)wave cleared! star keeper, we did it!
|(proud)ready when you are.
|(happy)they went home so fast!
|(content)let's tidy up the confetti later.
|(joy)woo! high fives all round!
|(curious)i wonder where they all go back to.
|(proud)we're getting really good at this.
`},
battle_boss_warn: { min: 16, lines: `
|(surprised)uh oh. that's a big one. it's {itemName}!
|(surprised)look out! {itemName}!
|(proud){itemName}! everyone, stick together!
|(shy)that's the biggest gloomling i've ever seen.
|(surprised)is that a crown? it's {itemName}!
|(proud)here comes {itemName}. watch the glowy bits on the ground!
|(playful){itemName}! ooh, fancy.
|(surprised)the portal's wobbling. something big…
|(proud)right. {itemName}. we can do this.
|(curious){itemName}… i've read about you!
|(surprised)watch out for its stomps!
|(proud)big one! circles on the ground mean move!
|(shy)it's okay. it's just big and grumpy.
|(happy)a boss! let's calm it down.
|(surprised)eep! {itemName}!
|(proud)when it gets dizzy, hit it hard!
`},
battle_win: { min: 16, lines: `
|(joy)we did it! they all went home!
|(proud)not one left. what a team!
|(joy)the hollow is safe and very confetti-y.
|(happy)that was so much fun. again sometime?
|(proud)did you see us? we were amazing!
|(joy)hooray! star shards for everyone!
|(content)all quiet again. nice.
|(happy)i think the gloomlings had fun too.
|(proud)best team in the whole sky.
|(joy)we're real witches now!
|(happy)thank you for helping, star keeper.
|(playful)they'll be back. and so will we.
|(proud)i learned so much today.
|(joy)group hug! careful of the confetti.
|(content)i'm going to need a nap after that.
|(happy)i'll write this in my diary tonight.
`},
battle_sleepy_end: { min: 16, lines: `
|(sleepy)we all got a bit dizzy. that's okay.
|(content)they went home anyway. maybe they were sleepy too.
|(sleepy)i had a lovely nap in the middle of that.
|(content)no harm done. we'll try again.
|(shy)they were a bit much today. next time!
|(happy)well, that was still fun.
|(sleepy)my head's all spinny. in a nice way.
|(content)we'll get them next time. or they'll get bored.
|(proud)we tried our best. that's what counts.
|(sleepy)i think i saw stars. real ones.
|(happy)at least everyone's okay!
|(content)a little practice and we'll be fine.
|(playful)they cheated by being very bouncy.
|(sleepy)can we have a snack before the next one?
|(content)the hollow's quiet again. that's nice.
|(shy)sorry, star keeper. we'll be better next time.
`},
battle_boost: { min: 16, lines: `
|(joy)ooh! star power!
|(surprised)woah, what was that? it's wonderful!
|(joy)thank you, star keeper!
|(proud)i feel super strong!
|(happy)that tickles! in a good way.
|(joy)sparkly! let's go!
|(proud)now we've got them.
|(surprised)everything's all glowy!
|(happy)star keeper's helping! yay!
|(joy)the stars are on our side!
|(playful)ooh, do that again!
|(proud)right, with that we can't lose.
|(happy)i can feel it in my wand.
|(joy)best. star keeper. ever.
|(surprised)wow! did you see that?
|(content)ahh. much better.
`},
battle_focus: { min: 16, lines: `
|(proud)on it! the {itemName}!
|(happy)that one? got it!
|(proud)everyone, the {itemName}!
|(playful)you heard the star keeper!
|(proud)aiming at the {itemName}!
|(happy)that one's ours!
|(proud)right, that one.
|(playful)hello, {itemName}. bye, {itemName}.
|(proud)star keeper says that one!
|(happy)okay okay, the {itemName}!
|(proud)all together now!
|(curious)that one? sure!
|(playful)ooh, good pick.
|(proud)sparkles over there!
|(happy)following the star!
|(proud)targeting!
`},
battle_order_ok: { min: 16, lines: `
|(proud)got it!
|(happy)okay!
|(proud)on my way!
|(happy)right away, star keeper!
|(proud)leave it to me.
|(playful)roger! whatever that means.
|(proud)understood!
|(happy)yes yes!
|(proud)i'm on it!
|(content)sure thing.
|(happy)anything for you.
|(proud)you can count on me.
|(playful)aye aye!
|(proud)consider it done.
|(happy)ooh, good idea!
|(shy)i'll try my best!
`},
battle_cheer: { min: 16, lines: `
|(joy)we're doing so well!
|(proud)keep it up, everyone!
|(happy)go go go!
|(joy)that's the way!
|(proud)nice shot!
|(happy)you're brilliant!
|(playful)woo! sparkles!
|(joy)i love this team!
|(proud)nobody gets past us!
|(happy)look at all that confetti!
|(playful)is that all you've got, wigglers?
|(proud)almost there!
|(joy)we're unstoppable!
|(happy)keep smiling!
|(proud)together!
|(playful)bop bop bop!
`},
battle_banter: { min: 16, lines: `
|(curious)do gloomlings have names, do you think?
|(playful)that one looked at me funny.
|(happy)they're actually kind of cute.
|(curious)why are they so wiggly?
|(playful)bet i can poof more than you!
|(shy)i hope they get home all right.
|(curious)what's on the other side of the portal?
|(playful)i'm going to name that one wobbles.
|(happy)this is better than tidying.
|(content)i think they just wanted to play.
|(curious)are they made of jelly? or clouds?
|(playful)watch this one!
|(sleepy)my wand arm is getting tired.
|(happy)i like how they go pop.
|(curious)do they have little beds back home?
|(playful)catch me if you can, wigglers!
`},
battle_low_mana: { min: 16, lines: `
|(sleepy)out of puff… stepping back a moment.
|(shy)my wand's empty. back in a sec!
|(sleepy)need a little breather.
|(content)recharging. cover me!
|(sleepy)phew. no sparkles left.
|(shy)be right back. just catching my magic.
|(sleepy)my mana's all gone wobbly.
|(content)a little rest, then i'm back.
|(shy)can someone cover me?
|(sleepy)running on empty!
|(content)topping up my sparkles.
|(sleepy)hold on, refilling.
|(shy)i used too many. oops.
|(content)back of the line for a moment.
|(sleepy)wand needs a nap. so do i.
|(content)breathing in the starlight…
`},
battle_rescue: { min: 16, lines: `
|(surprised){otherCharacter}! hang on, i'm coming!
|(proud)i've got you, {otherCharacter}!
|(surprised)wake up, {otherCharacter}! on my way!
|(proud)nobody leaves a friend dizzy!
|(happy)coming, {otherCharacter}!
|(proud)cover me, i'm getting {otherCharacter}!
|(surprised){otherCharacter} is down! hold on!
|(shy)i'll help you up, {otherCharacter}.
|(proud)rescue time!
|(happy)don't worry, {otherCharacter}, i'm here.
|(proud){otherCharacter}, stay put! almost there!
|(surprised)oh no, {otherCharacter}! i'm coming!
|(proud)i'll wake you, {otherCharacter}!
|(happy)one sparkly wake-up, coming right up.
|(proud)protect {otherCharacter}!
|(shy)i'm not great at this, but i'm coming!
`},
battle_callout: { min: 16, lines: `
|(proud)everyone, the {itemName}!
|(proud)focus the {itemName}!
|(surprised)big one! the {itemName}!
|(proud)all together on the {itemName}!
|(playful)let's get the {itemName}!
|(proud)that {itemName}, now!
|(proud)the {itemName}'s the trouble one!
|(happy)let's gang up on the {itemName}! nicely!
|(proud)over here! the {itemName}!
|(proud)watch the {itemName}!
|(playful){itemName}! you're it!
|(proud)sparkles on the {itemName}!
|(proud)the {itemName}, everybody!
|(surprised)careful of the {itemName}!
|(proud)target the {itemName}!
|(playful)ooh, the {itemName}. get it!
`},
battle_big: { min: 16, lines: `
|(proud)big spell!
|(proud)stand back! this one's huge!
|(playful)kaboom! the nice kind!
|(proud)here comes a big one!
|(proud)my biggest sparkle yet!
|(joy)everybody get confetti!
|(proud)all of you at once!
|(playful)surprise!
|(proud)charging… now!
|(joy)stars, help me out!
|(proud)here's my best one!
|(playful)ooh, this'll be pretty.
|(proud)watch this!
|(joy)big sparkle!
|(proud)hold on to your hats!
|(playful)boom-a-loom!
`},
battle_heal: { min: 16, lines: `
|(happy)here, {otherCharacter}, feel better!
|(content)a little sparkle for you, {otherCharacter}.
|(happy)patching you up!
|(content)there you go, all better.
|(happy)heal-y heal!
|(shy)this should help, {otherCharacter}.
|(content)deep breaths, {otherCharacter}.
|(happy)a bit of green magic for you.
|(content)stay strong, {otherCharacter}!
|(happy)catch!
|(shy)i've got your back.
|(content)a cozy little heal.
|(happy)you're doing great, {otherCharacter}.
|(content)mending!
|(happy)fresh as a daisy!
|(shy)don't get hurt, okay?
`},
battle_shield: { min: 16, lines: `
|(proud)bubble for you, {otherCharacter}!
|(happy)shield up!
|(proud)you're safe in there, {otherCharacter}.
|(content)a cozy bubble.
|(proud)nothing gets through that!
|(happy)bubble!
|(shy)stay in the bubble, {otherCharacter}.
|(proud)protected!
|(playful)boing! try and bump that.
|(content)safe and sound.
|(proud)i've got you covered.
|(happy)a shield for my friend!
|(content)bubble time.
|(proud)shields!
|(playful)wobbly but strong!
|(happy)there. no bumps.
`},
battle_trap: { min: 16, lines: `
|(playful)hehe. a little surprise.
|(playful)step right here, wigglers!
|(playful)trap's set!
|(proud)that'll get them.
|(playful)nobody look at the floor.
|(playful)a sneaky little rune.
|(happy)come and get it!
|(playful)ooh, they'll never see it coming.
|(proud)sneaky magic!
|(playful)i love a good trick.
|(playful)boop trap ready.
|(happy)hee hee.
|(playful)mind your step!
|(proud)tricksy!
|(playful)sparkle surprise!
|(happy)this way, wigglers!
`},
battle_gadget: { min: 16, lines: `
|(proud)gadget deployed!
|(happy)my turret's ready!
|(proud)go, little gears!
|(curious)let's see if this works.
|(proud)it works! it works!
|(happy)whirr whirr pew!
|(proud)engineering!
|(playful)it's a sparkle cannon.
|(proud)set to tickle.
|(happy)ooh, listen to it whirr.
|(curious)i made a few tweaks this time.
|(proud)automatic magic!
|(happy)my best gadget yet!
|(playful)fire at will. or whoever.
|(proud)the gears know what to do.
|(content)nice and steady, little turret.
`},
battle_revived: { min: 16, lines: `
|(joy)i'm up! thanks, {otherCharacter}!
|(happy)woah, i'm awake! let's go!
|(joy)back in action!
|(surprised)did i fall asleep? i'm up!
|(happy)thank you! i'm all better!
|(joy)i'm back, wigglers!
|(proud)can't keep me down!
|(happy)ooh, that was a nice nap. okay!
|(joy)thanks, {otherCharacter}! you're the best!
|(surprised)where did everyone go? oh, there!
|(happy)rested and ready!
|(proud)round two for me!
|(joy)sparkles restored!
|(happy)thank you, star keeper!
|(proud)right, where was i?
|(happy)the stars stopped spinning!
`},
battle_ko: { min: 16, lines: `
|(sleepy)whoops… seeing stars…
|(sleepy)i'll just… lie down a bit…
|(sleepy)so dizzy… nap time…
|(sleepy)poof. that's me.
|(sleepy)everything's spinny…
|(sleepy)wake me up when it's over.
|(sleepy)i'm okay! just… dizzy.
|(sleepy)ooh, pretty stars.
|(sleepy)need a little lie down.
|(sleepy)they got me. sleepy now.
|(sleepy)zzz… not really… maybe…
|(sleepy)save me a sparkle.
|(sleepy)tag, i'm out.
|(sleepy)the ground's comfy at least.
|(sleepy)woozy…
|(sleepy)tell my wand i love it.
`},
battle_friend_ko: { min: 16, lines: `
|(surprised){otherCharacter}! are you okay?
|(surprised)oh no, {otherCharacter} got dizzy!
|(proud)i'll protect you, {otherCharacter}!
|(surprised){otherCharacter}'s down!
|(proud)hang on, {otherCharacter}!
|(shy)poor {otherCharacter}…
|(surprised)someone help {otherCharacter}!
|(proud)leave {otherCharacter} alone, wigglers!
|(surprised){otherCharacter}! tap her, star keeper!
|(proud)we'll get you up, {otherCharacter}.
|(surprised)oh! {otherCharacter} needs a nap.
|(shy)don't worry, {otherCharacter}, we'll be quick.
|(proud)for {otherCharacter}!
|(surprised){otherCharacter}, hold on!
|(proud)nobody bops my friends!
|(surprised)eek! {otherCharacter}!
`},
battle_ouch: { min: 16, lines: `
|(surprised)eep!
|(surprised)hey! that tickles!
|(surprised)oof!
|(playful)rude!
|(surprised)boop'd!
|(surprised)ow-ish!
|(playful)that's not how you say hello!
|(surprised)woah!
|(surprised)hey, watch it!
|(playful)i'm fine! i'm fine!
|(surprised)bonk!
|(playful)sneaky!
|(surprised)ack!
|(playful)okay, now it's personal. nicely personal.
|(surprised)wobble!
|(playful)you'll have to do better than that!
`},
battle_bubbled: { min: 16, lines: `
|(surprised)i'm in a bubble!
|(surprised)hey! let me out!
|(playful)wheee, i'm floating!
|(surprised)bubble trouble!
|(shy)someone pop me, please?
|(surprised)this is very round.
|(playful)i'm a fish now.
|(surprised)tap me free!
|(shy)it's quite cozy in here, but…
|(surprised)bloop!
|(playful)i can see my house from here.
|(surprised)help! i'm bubbled!
|(shy)a little help?
|(surprised)pop pop?
|(playful)floaty floaty.
|(surprised)uh oh, bubble!
`},
battle_hat: { min: 16, lines: `
|(surprised)my hat! give it back!
|(surprised)hey! that's my hat!
|(playful)hat thief!
|(surprised)noooo, my hat!
|(shy)i feel so bare without it.
|(surprised)come back here with my hat!
|(playful)it doesn't even fit you!
|(surprised)my lovely hat!
|(surprised)it took my hat!
|(playful)i'll get you for that! nicely!
|(surprised)hat-napper!
|(shy)that was my favourite hat…
|(surprised)rude! hats are personal!
|(playful)you look silly in it.
|(surprised)hey, hat back please!
|(shy)somebody get my hat?
`},
battle_hat_back: { min: 16, lines: `
|(joy)my hat! it's back!
|(happy)ahh, that's better.
|(joy)hat restored!
|(happy)thank you, hat.
|(joy)never leave me again, hat.
|(happy)i feel like myself again.
|(proud)now i'm properly dressed for magic.
|(joy)hat's back on!
|(happy)phew. it's not even squashed.
|(joy)welcome home, hat!
|(happy)much better.
|(proud)right, where was i?
|(joy)yay, my hat!
|(happy)all cozy again.
|(content)a little wonky. that's fine.
|(joy)my hat and me, reunited!
`},
battle_stagger: { min: 16, lines: `
|(joy)it's dizzy! now, everyone!
|(proud)it's wobbling! hit it hard!
|(joy)now's our chance!
|(proud)all spells on the {itemName}!
|(joy)it's seeing stars! go go go!
|(proud)while it's dizzy!
|(joy)look, it's wobbly! now!
|(proud)everybody, big spells now!
|(playful)ha! dizzy {itemName}!
|(joy)it's open! now!
|(proud)quick, before it shakes it off!
|(joy)the {itemName} is spinning! now!
|(proud)everything we've got!
|(joy)it's tired! go!
|(proud)this is it!
|(playful)wobble wobble! get it!
`},
battle_combo: { min: 16, lines: `
|(joy)combo! nice one, {otherCharacter}!
|(joy)we did that together!
|(proud)teamwork!
|(joy)double sparkle!
|(happy)did you see that combo?
|(joy)high five, {otherCharacter}!
|(proud)that's how it's done!
|(joy)our magic mixed!
|(playful)combo queens!
|(joy)pretty colours!
|(proud)together we're unstoppable!
|(joy)ooh, that was a good one!
|(happy)perfect timing!
|(joy)sparkle combo!
|(proud)great minds, {otherCharacter}!
|(joy)again! again!
`},
battle_learn: { min: 16, lines: `
|(surprised)ooh! {itemName}s don't like {spellName} magic!
|(curious){spellName} works really well on {itemName}s! noted!
|(surprised)did you see? {spellName} magic! that's the trick!
|(proud)found it! {itemName}s hate {spellName}!
|(curious)i'm writing that down. {itemName}: {spellName}.
|(surprised){spellName} magic! of course!
|(proud)everyone, use {spellName} on the {itemName}s!
|(curious)interesting… {itemName}s really dislike {spellName}.
|(surprised)wow, {spellName} really got that {itemName}!
|(proud)i knew it! {spellName}!
|(curious)note to self: {spellName} for {itemName}s.
|(surprised)ooh, it went all wobbly from {spellName}!
|(proud){itemName}s and {spellName}. remember that!
|(happy){spellName} it is, then!
|(surprised){spellName}! that's their weak spot!
|(curious)so that's what {spellName} is for.
`},
battle_resisted: { min: 16, lines: `
|(thinking)hmm, that didn't do much to the {itemName}.
|(thinking)the {itemName} shrugged that off.
|(shy)i don't think that's working…
|(thinking)maybe a different kind of magic?
|(thinking)the {itemName} didn't even notice!
|(curious)what does a {itemName} not like?
|(thinking)time to try something else.
|(shy)hmm. not that one, then.
|(thinking)the {itemName} seems to like that. oops.
|(curious)let me experiment.
|(thinking)note to self: not that.
|(shy)that just tickled it.
|(thinking)what would work on a {itemName}…
|(curious)different spell, different result?
|(thinking)hmm. hmm hmm.
|(shy)oh. it liked that.
`},
battle_boss_down: { min: 16, lines: `
|(joy)we did it! the {itemName} went home!
|(joy)hooray! bye bye, {itemName}!
|(proud)the {itemName} is calm now!
|(joy)that was amazing! did you see it pop?
|(happy)i think the {itemName} just needed a good poof.
|(joy)boss down! boss down!
|(proud)we beat the {itemName}! together!
|(joy)look at all those shards!
|(happy)goodbye, {itemName}! come back nicer!
|(joy)i can't believe we did that!
|(proud)best team ever!
|(joy)confetti everywhere!
|(happy)the {itemName} is going for a nap.
|(joy)we're heroes!
|(proud)i'll remember this forever.
|(joy)woohoo!
`},
battle_poof: { min: 16, lines: `
|(joy)poof!
|(happy)bye bye, {itemName}!
|(joy)got one!
|(playful)pop goes the {itemName}!
|(joy)confetti!
|(proud)one less wiggler.
|(happy)see you later, {itemName}!
|(joy)yes!
|(playful)boop!
|(proud)that's one!
|(joy)sparkly poof!
|(happy)off you go home!
|(playful)ta-ra, {itemName}!
|(joy)another one!
|(proud)nice and tidy.
|(happy)sweet dreams, {itemName}.
`},
} };
