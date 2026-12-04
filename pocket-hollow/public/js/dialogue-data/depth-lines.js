// Phase 13: depth. Friendly rivals, innocent crushes, little squabbles and making up, rare events
// (a travelling witch, meteor showers, a mystery egg) and minigames with you.
// {otherCharacter} = the other friend in the moment. {itemName} = a thing, where it fits.
export default { groups: {
chat_challenge: { min: 20, lines: `
|(playful)bet i can jump higher than you, {otherCharacter}!
|(playful){otherCharacter}! spinning contest. right now.
|(proud)i'm the fastest twirler in the hollow. prove me wrong, {otherCharacter}.
|(playful)hop-off! whoever hops highest wins!
|(proud){otherCharacter}, i challenge you. to a jump.
|(playful)race you to a jump! that's not a thing. it is now.
|(playful)hmm, {otherCharacter}. you look like someone who thinks they can out-hop me.
|(proud)rematch, {otherCharacter}! i've been practising.
|(playful)first one to touch the sky wins. ready?
|(playful){otherCharacter}! who can do the biggest boing?
|(proud)i bet my twirl is twirlier than yours.
|(playful)contest! the winner gets bragging rights and a nap.
|(playful)are you ready to lose, {otherCharacter}? nicely, i mean.
|(proud)today's the day i finally beat you, {otherCharacter}.
|(playful)one jump. no take-backs. go!
|(playful)i've got springs in my boots today, {otherCharacter}. watch out.
|(proud)best two out of three? no, best one out of one.
|(playful)whoever jumps lowest has to say something nice!
|(playful){otherCharacter}, jumping battle! the fair and friendly kind.
|(proud)i've been doing stretches. that's how serious i am.
|(playful)ready, set… wait, are you ready? okay, set…
|(playful)let's see who's the bounciest witch.
`},
chat_challenge_accept: { min: 20, lines: `
|(playful)oh, you're on!
|(proud)ha! i was born ready, {otherCharacter}.
|(playful)deal! but no peeking.
|(proud)you asked for it.
|(playful)okay okay okay. go!
|(proud)prepare to be amazed, {otherCharacter}.
|(playful)hehe, this is going to be close.
|(shy)um, okay! i'll try my best.
|(proud)my boots are ready. my heart is ready.
|(playful)you're going down! gently! like a feather!
|(proud)i accept your silly challenge.
|(playful)again? fine. but i'm winning this time.
|(proud)i've been waiting for this, {otherCharacter}.
|(playful)loser makes the tea! pretend tea!
|(happy)yay, a contest! i love these.
|(proud)you should know i'm very good at this.
|(playful)alright, {otherCharacter}. on three. one… three!
|(curious)what's the prize? doesn't matter. i'm in.
|(proud)focus, focus, focus.
|(playful)may the bounciest witch win.
|(happy)you're on, rival!
`},
chat_win_gloat: { min: 20, lines: `
|(proud)ha! i win! the bounciest witch, that's me.
|(joy)yes! yes yes yes!
|(proud)did you see that, {otherCharacter}? that was majestic.
|(playful)victory! you were really good too, though.
|(proud)i'd like to thank my boots.
|(joy)i won! i won! okay, i'll stop now. i won!
|(playful)better luck next time, {otherCharacter}! hehe.
|(proud)another one for the diary.
|(happy)good game, {otherCharacter}! mostly good for me.
|(proud)the champion remains the champion.
|(playful)*victory twirl*
|(joy)i can't believe that worked!
|(proud)all that practising paid off.
|(playful)you almost had me. almost!
|(happy)that was fun! and i won, which is extra fun.
|(proud)write it in the clouds. i won.
|(playful)i'm going to be insufferable about this for a whole minute.
|(happy)high five, {otherCharacter}! winner's high five!
|(proud)i'm the queen of hops.
|(joy)hooray! hooray for me! and you, for trying!
|(playful)rematch any time. i'll still win. probably.
`},
chat_lose_grace: { min: 20, lines: `
|(grumpy)hmph. fine. you win this time, {otherCharacter}.
|(happy)aw, you got me! well played.
|(playful)i let you win. that's my story.
|(proud)next time. next time for sure.
|(shy)you're really good at this, {otherCharacter}.
|(grumpy)my boots were untied. probably.
|(happy)good game! you earned it.
|(playful)okay, okay. you're the champion. for today.
|(proud)i'm going to practise all night.
|(happy)that was close! i'll get you next time.
|(grumpy)the wind was against me!
|(playful)i was going easy on you. very, very easy.
|(content)losing is fine. it was still fun.
|(proud)rematch. rematch. rematch.
|(happy)you jumped so high! i'm impressed, honestly.
|(grumpy)hmph. hmph hmph.
|(playful)congratulations! now give me back my dignity.
|(shy)i'll clap for you. *clap clap*
|(proud)i'm writing this down so i remember to win next time.
|(happy)you deserved that one, {otherCharacter}.
|(playful)the crowd goes mild!
`},
chat_squabble: { min: 20, lines: `
|(grumpy)hey! that was my spot, {otherCharacter}.
|(grumpy){otherCharacter}, you stepped on my shadow.
|(grumpy)you said the moss was boring. the moss heard you.
|(grumpy)you took the last sparkle! i was saving it.
|(grumpy)stop humming that song, {otherCharacter}. it's stuck in my head.
|(grumpy)you always go first. it's my turn to go first.
|(grumpy)i was going to say that! you said it first. rude.
|(grumpy){otherCharacter}, you bumped my hat.
|(grumpy)that's not how you say "acorn".
|(grumpy)you laughed at my sneeze.
|(grumpy)you borrowed my favourite pebble and gave back a different pebble.
|(grumpy)the firefly liked me first, {otherCharacter}.
|(grumpy)you're doing the thing where you're right. stop it.
|(grumpy)i was napping there. it was warm. now it's not.
|(grumpy)you said my twirl was "fine". just fine?
|(grumpy){otherCharacter}! you ate the crumbs i was going to look at.
|(grumpy)that cloud was mine. i saw it first.
|(grumpy)you're standing in my sunbeam.
|(grumpy)you never wait for me!
|(grumpy)hmph. i'm not talking to you. for one minute.
|(grumpy)you said tea is better than cocoa. take it back.
`},
chat_squabble_reply: { min: 20, lines: `
|(grumpy)was not!
|(grumpy)well, you started it, {otherCharacter}.
|(grumpy)hmph! fine!
|(grumpy)i didn't see your name on it.
|(grumpy)you're being silly.
|(grumpy)i don't want to talk about it.
|(sad)i didn't mean to…
|(grumpy)it's a free hollow!
|(grumpy)no YOU.
|(grumpy)well, your hat is crooked anyway.
|(grumpy)i'm going to sit over there. by myself.
|(sad)you don't have to be grumpy about it.
|(grumpy)hmph times two.
|(grumpy)you always say that.
|(grumpy)fine. be like that, {otherCharacter}.
|(sad)okay… sorry, i guess.
|(grumpy)cocoa is better and everyone knows it.
|(grumpy)i'm allowed to hum.
|(grumpy)the moss doesn't have ears. probably.
|(grumpy)i'll find my own sunbeam then.
|(grumpy)hmph. hmph, i say.
`},
chat_makeup: { min: 20, lines: `
|(shy){otherCharacter}… i'm sorry about before.
|(sad)i don't like it when we're grumpy. friends again?
|(shy)i saved you a sunbeam. as a sorry.
|(content)i was being silly, {otherCharacter}. sorry.
|(shy)can we start the day again? the nice version?
|(happy)i missed you, even though you were right there.
|(shy)here. a sorry-sparkle. for you.
|(content)you can have my spot. i mean, our spot.
|(sad)i didn't mean it. i'm sorry, {otherCharacter}.
|(shy)hug? only if you want.
|(content)let's not be grumpy anymore. it's tiring.
|(shy)i was cranky because i was hungry. that's not your fault.
|(happy)i think cocoa and tea are both good. there. peace.
|(shy)you're my friend even when we squabble.
|(content)okay. deep breath. i'm sorry.
|(shy)i made you a pretend daisy chain. it says sorry.
|(happy)friends? friends.
|(shy)i don't know why i got so grumpy. sorry, {otherCharacter}.
|(content)the hollow is too small to stay cross.
|(shy)can i sit with you?
|(happy)let's be on the same team again.
`},
chat_makeup_reply: { min: 20, lines: `
|(happy)of course! friends always.
|(love)i'm sorry too, {otherCharacter}.
|(happy)aww. come here. hug.
|(content)i forgot what we were squabbling about anyway.
|(happy)yes please. the nice version of today.
|(love)i missed you too.
|(happy)apology accepted. sparkle accepted.
|(content)it's okay. everyone gets grumpy.
|(happy)friends again! hooray!
|(love)thank you for saying sorry. i'm sorry too.
|(happy)let's share the sunbeam.
|(content)i wasn't really cross. okay, a little. not anymore.
|(happy)we're a team. always were.
|(love)you're the best, {otherCharacter}.
|(happy)hug! hug! okay, one more hug.
|(content)peace treaty signed. with a pretend pen.
|(happy)i'll make the pretend tea.
|(love)you're my favourite, grumpy or not.
|(happy)yay. that felt yucky. this feels nice.
|(content)let's forget the whole thing.
|(happy)friends, friends, friends.
`},
chat_crush_compliment: { min: 20, lines: `
|(shy){otherCharacter}… your hat looks really nice today.
|(shy)um. i like your laugh. that's all.
|(shy)you're really good at being… you. *looks away*
|(shy)i picked this flower and thought of you. no reason.
|(shy){otherCharacter}, you make the hollow feel brighter.
|(shy)do you want to sit with me? only if you want.
|(shy)i saved you the best spot. by accident. on purpose.
|(shy)your eyes look like little stars. sorry. that was weird.
|(shy)i like it when you hum, {otherCharacter}.
|(shy)hi. hello. i mean, hi. hello.
|(shy)you're my favourite person to watch clouds with.
|(shy)i wrote your name in my diary. three times. for no reason.
|(shy)you look nice when you're thinking.
|(shy){otherCharacter}, will you walk with me? just around. a little.
|(shy)you're really kind, you know that?
|(shy)i made up a song. it's about… someone. never mind.
|(shy)the fireflies come out more when you're here. i checked.
|(shy)your boots are cute. okay. bye. no wait. hi.
|(shy)i like how you say good morning.
|(shy)can i tell you a secret? you're nice. that's the secret.
|(shy)*blushes* hello, {otherCharacter}.
`},
chat_crush_reply: { min: 20, lines: `
|(happy)oh! thank you! that's so sweet.
|(curious)why is your face pink, {otherCharacter}? are you warm?
|(shy)oh. um. thank you. you're nice too.
|(happy)aww! you're the sweetest.
|(curious)a flower? for me? what's it for?
|(shy)*blushes back*
|(happy)i'd love to sit with you!
|(curious)you're acting funny today. a nice funny.
|(shy)i like your laugh too. there. we're even.
|(happy)hehe, you're silly, {otherCharacter}.
|(content)that made my whole day.
|(shy)oh! i… i don't know what to say. thank you.
|(happy)let's watch the clouds together then!
|(curious)three times? that's a lot of times.
|(happy)you're my favourite to walk with too.
|(shy)my hat? oh. thanks. i like yours.
|(content)that's a lovely thing to say.
|(happy)sing me the song sometime!
|(curious)is it a pretend flower or a real flower? both are good.
|(shy)*hides behind hat*
|(happy)you always know how to make me smile.
`},
traveller_hello: { min: 20, lines: `
|(surprised)someone's coming! a stranger!
|(curious)who's that? she has a big bag.
|(joy)a visitor! we never get visitors!
|(shy)*hides behind you* who is she?
|(curious)she smells like far-away places.
|(surprised)ooh, a travelling witch!
|(joy)hello! hello! welcome to our hollow!
|(curious)where did she come from? the sky?
|(happy)a new face! how exciting!
|(curious)look at her boots. they've walked everywhere.
|(surprised)is she lost? should we help?
|(joy)i'm going to say hi. i'm going. i'm going now.
|(shy)she looks nice. i think.
|(curious)her hat has a feather in it. i want a feather.
|(happy)visitors mean stories!
|(surprised)someone new in the hollow!
|(curious)do you think she'll stay for tea?
|(joy)welcome, traveller!
|(curious)i wonder what's in her bag.
|(happy)let's make her feel at home.
|(surprised)she came all the way here? to us?
`},
meteor_wonder: { min: 20, lines: `
|(surprised)look up! the sky is falling! nicely!
|(joy)shooting stars! so many!
|(curious)make a wish! quick!
|(surprised)whoa. the stars are racing.
|(happy)it's like the sky is sneezing glitter.
|(joy)i wished for more of this!
|(curious)where are they all going?
|(content)i'll remember this forever.
|(surprised)ooh! that one was pink!
|(happy)the whole sky is twinkling.
|(curious)do you think they're shy stars going home?
|(joy)a meteor shower! for real!
|(content)let's just lie here and watch.
|(surprised)there's another! and another!
|(happy)i made seven wishes. is that allowed?
|(curious)maybe one will land in the hollow.
|(content)so pretty. so quiet.
|(joy)best night ever.
|(happy)the stars are dancing for us.
|(surprised)i've never seen so many!
|(content)hold my hand. it's a holding-hands sky.
`},
egg_found: { min: 20, lines: `
|(surprised)an egg! where did it come from?
|(curious)is it… warm? it's warm!
|(joy)a mystery egg! someone's inside!
|(curious)i can hear tiny snoring.
|(happy)we have to keep it cozy.
|(surprised)it wiggled! did you see?
|(curious)what do you think will hatch?
|(happy)i'll sing to it every day.
|(joy)a baby friend is coming!
|(curious)it has spots. i like spots.
|(content)let's keep it safe.
|(surprised)it just appeared! like magic!
|(happy)hello, little egg. we'll wait for you.
|(curious)how long do eggs take? a few days, i think.
|(joy)i'm going to be the best big sister!
|(content)it smells like warm bread and stars.
|(curious)maybe it's a star-seer. or a frog. or a frog star-seer.
|(happy)i'll guard it. very seriously.
|(surprised)it glowed for a second!
|(content)eggs are just friends who haven't arrived yet.
|(joy)egg! egg! egg!
`},
egg_visit: { min: 20, lines: `
|(content)good morning, little egg.
|(happy)i told the egg a story. it liked it, i think.
|(curious)any day now? any day now.
|(content)i'm keeping it warm with my hat.
|(happy)it wobbled when i said hello!
|(curious)are you a witch or a critter in there?
|(content)shh. the egg is napping.
|(happy)i sang it the moss song.
|(content)patience. good things hatch slowly.
|(curious)i think it heard me. it tapped back.
|(happy)i drew it a picture. eggs can't see. it's fine.
|(content)we're all waiting for you, little one.
|(happy)the egg is my favourite thing that doesn't do anything yet.
|(curious)i wonder if it dreams.
|(content)egg check: still an egg. still lovely.
|(happy)hello again, egg!
|(content)take your time in there.
|(curious)is it bigger today? i think it's bigger today.
|(happy)i gave it a pat. a very gentle one.
|(content)i'll sit with it for a while.
|(happy)soon, soon.
`},
game_cheer: { min: 20, lines: `
|(joy)go go go!
|(happy)you can do it!
|(joy)wow, you're so good at this!
|(playful)ooh, close one!
|(happy)catch that one! that one!
|(joy)yay! nice!
|(playful)i'm cheering! can you hear me cheering?
|(happy)look at you go!
|(surprised)whoa! amazing!
|(joy)this is the best game!
|(happy)keep going, you're doing great!
|(playful)left! no, right! no, perfect!
|(happy)hooray!
|(joy)another one!
|(surprised)how did you do that?!
|(happy)you're a natural.
|(playful)i'm taking notes. for next time. when i win.
|(joy)woohoo!
|(happy)so close!
|(content)this is fun. thank you for playing.
|(joy)star champion!
`},
game_win_me: { min: 20, lines: `
|(proud)i won! i won! good game though!
|(joy)hehe, i beat you! rematch?
|(proud)champion of the hollow! for today.
|(playful)victory dance! *dances*
|(happy)that was so fun! and i won, which helped.
|(proud)i've been practising. secretly.
|(joy)yay! thank you for playing with me!
|(playful)better luck next time! you were good too.
|(proud)write it in the book! i won!
|(happy)good game! want to play again?
|(joy)i did it!
|(playful)i let you think you were winning. that was my plan.
|(proud)another win for me.
|(happy)you were so close, honestly.
|(joy)hooray! you're really fun to play with.
|(playful)the student has become the… winner.
|(proud)i'm very proud of me.
|(happy)that was the best game ever.
|(joy)i won! i'll still share the shards. pretend shards.
|(playful)rematch? i'm feeling lucky.
|(happy)you played really well!
`},
game_win_you: { min: 20, lines: `
|(surprised)you won! you're so good!
|(happy)aww, you beat me! well played!
|(proud)next time, i'm winning. watch out.
|(joy)hooray for you!
|(playful)i let you win. no i didn't. you're just good.
|(happy)that was fun! you're amazing.
|(proud)i'm proud of you!
|(grumpy)hmph. okay. you're good. fine.
|(happy)good game! you earned those shards.
|(proud)rematch! i need a rematch!
|(joy)you're the champion!
|(curious)how are you so good at this?
|(happy)i had so much fun losing to you.
|(playful)teach me your secrets!
|(content)you won fair and square.
|(happy)high five! winner's high five!
|(proud)i'm going to practise all night.
|(joy)yay, you!
|(shy)you're really clever, you know.
|(happy)let's play again sometime!
|(playful)i'll get you next time. nicely.
`},
hide_found: { min: 20, lines: `
|(surprised)eep! you found me!
|(joy)aww, you found me! how did you know?
|(playful)i was SO well hidden!
|(surprised)noooo! my perfect spot!
|(happy)hehe, you got me!
|(playful)was it the giggling? it was the giggling.
|(surprised)how?! i was being so quiet!
|(joy)found! okay, you're good at this.
|(playful)i let you find me. obviously.
|(happy)you're the best seeker!
|(surprised)you have eagle eyes!
|(playful)my hat was sticking out, wasn't it.
|(joy)hooray! you found me! wait, that's bad for me.
|(happy)that was fun! again?
|(surprised)ah! too fast!
|(playful)i'll hide better next time. much better.
|(happy)peekaboo!
|(joy)you found me! i was getting lonely anyway.
|(playful)hiding is hard when you're this cute.
|(surprised)i didn't even hear you coming!
|(happy)good finding!
`},
}};
