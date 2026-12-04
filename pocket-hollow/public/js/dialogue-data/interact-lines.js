// Phase 10: deeper interaction. Recipes, gifts, the nest, teaching, questions, requests, jealousy, pride, favourite spots.
// {itemName} = the thing in question (a recipe result, a gift, a trick, a taught word or the player's answer).
export default { groups: {
combine_new: { min: 30, lines: `
|(surprised)whoa! a whole {itemName}!
|(happy)you made a {itemName}! that's never existed before!
|(curious)a {itemName}? i didn't know that was possible.
|(happy)ooh. a {itemName}. this is science. cozy science.
|(surprised)poof! a {itemName}!
|(playful)a {itemName}! do it again! no wait, keep this one.
|(curious)what does a {itemName} do? let's find out.
|(happy)i'm writing that one down. {itemName}. new recipe!
|(surprised)they squished together into a {itemName}!
|(happy)a brand new {itemName}. it's perfect.
|(shy)is the {itemName} for me? it's lovely.
|(curious)how did you know that would make a {itemName}?
|(happy)a {itemName}! you're a little bit magic.
|(playful){itemName}! i want to poke it.
|(surprised)i've never seen a {itemName} before. hello!
|(happy)new recipe unlocked: {itemName}!
|(curious)a {itemName}… smells interesting.
|(happy)you mixed them and now there's a {itemName}! wow.
|(content)a {itemName}. the hollow got a bit stranger. i love it.
|(playful){itemName}! {itemName}! say it fast.
|(surprised)eep! it went sparkly and now it's a {itemName}.
|(happy)i'll call it… {itemName}. oh, that's what it is already.
|(curious)is a {itemName} edible? don't tell me. i'll find out.
|(happy)put that in the recipe book. {itemName}!
|(surprised)two things went in, one {itemName} came out!
|(happy)a {itemName}! clever you.
|(shy)i like the {itemName}. it's a bit like you.
|(playful)let's make a hundred {itemName}s.
|(content)a {itemName}. now i've seen everything. almost.
|(happy)the {itemName} is beautiful. weird, but beautiful.
|(curious)what's in a {itemName}? two things, i suppose.
|(surprised)that was a good spell. a {itemName}!
`},
combine_again: { min: 18, lines: `
|(happy)a {itemName} again! i remember this one.
|(content)oh, a {itemName}. we know this recipe.
|(playful)another {itemName}! classic.
|(happy)you're getting good at {itemName}s.
|(content){itemName} number two. or three. i lost count.
|(happy)i knew it! {itemName}!
|(curious)always a {itemName}. the recipe works.
|(playful){itemName} time again!
|(happy)my favourite recipe. {itemName}.
|(content)another lovely {itemName}.
|(happy)ooh, {itemName}. i remember the first one.
|(playful)you and your {itemName}s.
|(content)we're {itemName} experts now.
|(happy)a fresh {itemName}!
|(curious)this {itemName} looks a little different. no, same.
|(happy){itemName} again! never gets old.
|(playful)the {itemName} recipe never fails.
|(content)hello again, {itemName}.
`},
give_get: { min: 30, lines: `
|(surprised)for me? a {itemName}?!
|(happy)a {itemName}! for me! thank you!
|(shy)you got me a {itemName}… i'll keep it forever.
|(happy)i love the {itemName}! i'm putting it in my nest.
|(surprised)a present! a {itemName}!
|(happy)ohh, a {itemName}. you know me so well.
|(shy)nobody ever gave me a {itemName} before.
|(happy)thank you thank you thank you for the {itemName}!
|(content)a {itemName}. i'll treasure it.
|(playful)a {itemName}! is it my birthday? it's not. i don't mind.
|(happy)the {itemName} is going straight in the nest.
|(shy)a {itemName}… for me? *blushes*
|(happy)best present. a {itemName}.
|(surprised)gasp. a {itemName}. you shouldn't have. but you did!
|(content)i'll tuck the {itemName} somewhere safe.
|(happy)a {itemName}! i'm the luckiest.
|(shy)i don't know what to say. thank you for the {itemName}.
|(happy)my very own {itemName}! eee!
|(playful)mine! my {itemName}! thank you!
|(content)a {itemName}. it makes the nest feel like home.
|(happy)you're so kind. a {itemName}!
|(shy)i'll think of you whenever i see the {itemName}.
|(happy){itemName}! it's perfect.
|(surprised)the {itemName} is for me? really really?
|(happy)i'm going to show the {itemName} to everyone.
|(content)thank you. the {itemName} is lovely.
|(happy)a gift! i love gifts. i love the {itemName}.
|(shy)*hugs the {itemName} tight*
|(happy)the {itemName} is my new favourite thing.
|(content)i'll keep the {itemName} warm.
`},
gift_give: { min: 30, lines: `
|(shy)i found a {itemName}. it's for you.
|(happy)here! a {itemName}! i picked it out myself.
|(shy)um. i got you a {itemName}. do you like it?
|(happy)present! a {itemName} for my favourite person.
|(shy)this {itemName} made me think of you.
|(playful)close your eyes. okay open. a {itemName}!
|(happy)i saved the best {itemName} for you.
|(shy)it's just a little {itemName}. but it's from me.
|(happy)look what i found! a {itemName}! you have it.
|(content)a {itemName}. for being nice to me.
|(shy)i wanted to give you something. here's a {itemName}.
|(happy)ta-da! one {itemName}, for you.
|(playful)i found a {itemName} and it said your name. kind of.
|(shy)please take this {itemName}. i insist.
|(happy)a {itemName}! because you're you.
|(content)i've been keeping this {itemName} for you.
|(happy)surprise! a {itemName}!
|(shy)you gave me so many things. here's a {itemName}.
|(happy)i made you a present. well, found. a {itemName}.
|(playful)special delivery. one {itemName}.
|(shy)a {itemName}, for luck.
|(happy)i thought you'd like a {itemName}.
|(content)here. a {itemName}. no reason.
|(shy)the {itemName} is shiny, like you. that sounded better in my head.
|(happy)friends give friends {itemName}s.
|(playful)gift for you! it's a {itemName}! don't eat it. unless.
|(shy)i hope the {itemName} makes you smile.
|(happy)i found this {itemName} by the moss. it's yours now.
|(content)a little {itemName}, from me to you.
|(happy)one {itemName}, wrapped in love. not actually wrapped.
`},
nest_tuck: { min: 18, lines: `
|(content)*tucks the {itemName} into the nest*
|(happy)the {itemName} goes in the nest. safe and sound.
|(content)there. the {itemName} lives here now.
|(happy)nest! the {itemName} is home.
|(shy)i'm keeping the {itemName} in my nest. it's special.
|(content)the nest is getting cozy. the {itemName} helps.
|(happy)i put the {itemName} with my other treasures.
|(content)goodnight, {itemName}. you're safe here.
|(playful)the {itemName} has a bed now.
|(happy)look, the nest! the {itemName} fits perfectly.
|(content)*arranges the {itemName} just so*
|(happy)my nest has a {itemName} in it now. fancy.
|(content)the {itemName} will be here when we come back.
|(shy)the nest is where i keep the important things. like the {itemName}.
|(happy)nest treasure: one {itemName}.
|(content)the {itemName} looks happy there.
|(playful)the {itemName} is officially nested.
|(content)tucked in. the {itemName} is home.
`},
teach_start: { min: 18, lines: `
|(curious)a {itemName}? i'll try!
|(happy)teach me a {itemName}! okay, watch!
|(curious)how does a {itemName} go? like this?
|(playful)a {itemName}! i've always wanted to do a {itemName}.
|(shy)i'll try a {itemName}. don't laugh. okay you can laugh a bit.
|(curious){itemName}? show me again. no, i've got it. maybe.
|(happy)ooh, a {itemName}. here goes!
|(playful){itemName} attempt number one!
|(curious)i think a {itemName} is… like this?
|(happy)i'm a fast learner. mostly. {itemName}!
|(shy)a {itemName}… okay. i'm nervous.
|(playful)one {itemName}, coming up!
|(curious)let me try that {itemName}.
|(happy)a new trick! a {itemName}!
|(playful)watch me {itemName}!
|(curious)i've never done a {itemName}. let's see.
|(happy){itemName}! i'm ready!
|(shy)okay. {itemName}. i can do this.
`},
teach_fail: { min: 28, lines: `
|(shy)oops. that wasn't quite it.
|(sad)hmm. my legs went the wrong way.
|(playful)that was a… new kind of trick.
|(shy)almost! i think. was it almost?
|(curious)wait, which way is up again?
|(shy)i wobbled. don't tell anyone.
|(playful)ta-da? no. not ta-da.
|(sad)my hat fell off in my head.
|(curious)hmm. i need more practice.
|(shy)i'll get it next time. probably.
|(playful)i meant to do that. i did not mean to do that.
|(content)practice makes… better. let me practise.
|(shy)that was a warm-up. yes.
|(curious)was that close? it felt close.
|(sad)aww. not yet.
|(playful)i invented a new trick by accident.
|(shy)hehe. oops.
|(curious)i think my feet need a map.
|(content)okay, okay. again.
|(shy)my body says no. my heart says yes.
|(playful)that was a rehearsal.
|(curious)how do you do it so easily?
|(shy)i'll practise when nobody's looking.
|(content)one day! one day i'll get it.
|(playful)boing. no. not boing.
|(sad)i'm a bit wobbly today.
|(curious)maybe i need a snack first.
|(shy)let's pretend that didn't happen.
|(content)i'm learning. slowly. like a snail. a determined snail.
|(playful)close! ish!
`},
teach_close: { min: 14, lines: `
|(happy)i almost had it that time!
|(curious)nearly! one more try!
|(happy)that was SO close.
|(playful)i can feel it. i'm almost there.
|(content)getting better! did you see?
|(happy)ooh, that was nearly a real one.
|(curious)i think one more practice will do it.
|(happy)almost! i'm so close!
|(playful)nearly nearly nearly!
|(content)it's starting to make sense.
|(happy)my feet are remembering!
|(curious)so close i could taste it.
|(playful)next one's the one. i can tell.
|(happy)that was the best one yet!
`},
teach_success: { min: 24, lines: `
|(joy)i did it! i did a {itemName}!
|(happy)look! a real {itemName}! you taught me!
|(joy){itemName}! nailed it!
|(happy)i can do a {itemName} now! forever!
|(joy)did you see that {itemName}?! i did that!
|(proud)i'm a {itemName} expert now.
|(happy)thank you for teaching me the {itemName}!
|(joy)woohoo! {itemName}!
|(shy)i did the {itemName}. are you proud? i'm proud.
|(happy)a perfect {itemName}!
|(joy)i learned a {itemName}! best day!
|(happy){itemName} mastered!
|(proud)i'll do a {itemName} whenever you want.
|(joy)i can't believe i did the {itemName}!
|(happy)all that practice! {itemName}!
|(proud)ahem. one flawless {itemName}.
|(joy)we did it! the {itemName}!
|(happy)i'm going to do {itemName}s all day now.
|(shy)i didn't think i could. but i did the {itemName}.
|(joy){itemName}! {itemName}! {itemName}!
|(happy)you're a good teacher. {itemName}!
|(proud)watch this {itemName}. i'm amazing now.
|(joy)my first {itemName}!
|(happy)the {itemName} is mine now. i learned it.
`},
trick_show: { min: 24, lines: `
|(playful)watch my {itemName}!
|(happy)want to see my {itemName}?
|(proud)remember the {itemName}? still got it.
|(playful){itemName} time!
|(happy)one {itemName}, just for you.
|(proud)ta-da! {itemName}!
|(playful)i've been practising my {itemName}.
|(happy)look! {itemName}!
|(playful)surprise {itemName}!
|(proud)i do a very good {itemName}, you know.
|(happy)hey! hey! watch! {itemName}!
|(playful){itemName}! for no reason!
|(content)i felt like doing a {itemName}.
|(happy)the {itemName} you taught me!
|(proud)best {itemName} in the hollow.
|(playful)encore {itemName}!
|(happy){itemName}! hehe.
|(content)a little {itemName} to cheer us up.
|(playful)bet you can't do a {itemName} like me.
|(proud)i'm getting fancy with my {itemName}s.
|(happy)i love doing the {itemName}.
|(playful){itemName} break!
|(happy)look what i can do! {itemName}!
|(proud)ahem. the {itemName}.
`},
practise: { min: 14, lines: `
|(curious)*practises the {itemName}*
|(playful){itemName}… {itemName}… almost…
|(content)just practising my {itemName}.
|(shy)don't look, i'm practising the {itemName}.
|(curious)how did the {itemName} go again?
|(playful)practice {itemName}! hup!
|(content)one more {itemName} practice.
|(shy)i'm going to get this {itemName}. watch. no, don't.
|(curious)left foot, right foot, {itemName}…
|(playful){itemName} training!
|(content)practising so i can show you the {itemName}.
|(curious)hmm. {itemName}. let me think.
|(shy)secret {itemName} practice.
|(playful){itemName}! nearly!
`},
word_learn: { min: 16, lines: `
|(curious){itemName}? {itemName}. i like that word.
|(happy){itemName}! what a word!
|(playful){itemName}! {itemName}! it tickles.
|(curious){itemName}… did i say it right?
|(happy)new word! {itemName}!
|(shy){itemName}. i'll remember that one.
|(playful)i'm going to say {itemName} all day.
|(happy){itemName}! that's my new favourite word.
|(curious)what a funny word. {itemName}.
|(content){itemName}. i'm keeping it.
|(happy)you taught me {itemName}!
|(playful){itemName}! hehe. {itemName}.
|(curious){itemName}. it sounds like a sneeze. a nice sneeze.
|(happy)i know a new word! {itemName}!
|(shy)*whispers* {itemName}.
|(content){itemName}. going in my word box.
`},
word_use: { min: 26, lines: `
|{itemName}!
|(playful){itemName}! remember? you taught me.
|(happy)everything is very {itemName} today.
|(curious)is this a {itemName} moment? i think it is.
|(playful){itemName}. i just like saying it.
|(content)what a {itemName} day.
|(happy){itemName}! hehehe.
|(curious){itemName}… {itemName}…
|(playful)i said {itemName} to a frog. it agreed.
|(happy){itemName}! that's our word.
|(content)*hums* {itemName}, {itemName}…
|(playful){itemName}! sorry. it slipped out.
|(happy)i taught {itemName} to the moss.
|(curious)do you still say {itemName}? i do.
|(playful){itemName} forever.
|(content){itemName}. it's a good word for here.
|(happy)say {itemName} with me! {itemName}!
|(playful)the most {itemName} thing just happened. nothing. but still.
|(content){itemName} is how i feel right now.
|(happy)ooh, very {itemName}.
|(playful){itemName}! bless you. hehe.
|(curious)i wonder who made up {itemName}. oh, you did.
|(happy){itemName}! i use it all the time now.
|(content){itemName}… *sighs happily*
|(playful){itemName}? yes. {itemName}!
|(happy)you know what this needs? more {itemName}.
`},
ask_thanks: { min: 26, lines: `
|(happy){itemName}! i'll remember that.
|(curious){itemName}? ooh. i'm writing that down.
|(happy){itemName}! i like knowing things about you.
|(content){itemName}. that makes sense. it suits you.
|(shy){itemName}… i'll keep that one safe.
|(happy)ooh, {itemName}! good answer.
|(curious){itemName}. hmm. i'll think about that.
|(happy){itemName}! now i know you a little better.
|(playful){itemName}! i knew it. i didn't know it.
|(content){itemName}. thank you for telling me.
|(happy){itemName}! that's a lovely answer.
|(shy){itemName}. i'll think of you when i hear that.
|(curious){itemName}… interesting. very interesting.
|(happy)got it. {itemName}. it's in my memory book.
|(playful){itemName}! i would've guessed that. maybe.
|(content){itemName}. nice.
|(happy)ooh! {itemName}! me too. well, maybe.
|(curious){itemName}? tell me more some time.
|(shy)thank you for answering. {itemName}.
|(happy){itemName}. noted with a little heart.
|(playful){itemName}! i'll quiz you later.
|(content){itemName}. i like that about you.
|(happy){itemName}! you're full of surprises.
|(curious){itemName}. i'm learning so much.
|(content)i'll remember {itemName}. promise.
|(happy){itemName}! yay!
`},
request_item: { min: 26, lines: `
|(shy)um… could you /spawn me a {itemName}? only if you want.
|(curious)i've been thinking about a {itemName}. could we have one?
|(playful)i want a {itemName}! /spawn {itemName}, please? pretty please?
|(shy)i'd love a {itemName}. if it's not too much trouble.
|(happy)ooh, you know what would be nice? a {itemName}.
|(curious)do you think the hollow needs a {itemName}? i do.
|(playful){itemName}. i need a {itemName}. it's very important.
|(shy)could i maybe have a {itemName}? you can say /spawn {itemName}.
|(happy)i dreamed about a {itemName}. could we get one?
|(curious)what if there was a {itemName} here? that'd be nice.
|(playful)i'm wishing very hard for a {itemName}.
|(shy)*whispers* a {itemName} would make my day.
|(happy)if you /spawn a {itemName}, i'll do a dance.
|(curious)have you ever seen a {itemName}? i want to.
|(playful){itemName} please! {itemName} please!
|(shy)i don't ask for much. but a {itemName}…
|(happy)a {itemName} would be the best thing ever.
|(content)i keep thinking about a {itemName}.
|(playful)hint hint. {itemName}. hint.
|(shy)is it okay to ask for a {itemName}?
|(happy)let's get a {itemName}! /spawn {itemName}!
|(curious)i wonder what a {itemName} would feel like.
|(playful)i'll trade you a hug for a {itemName}.
|(shy)a little {itemName}? just one?
|(happy)i have a {itemName}-shaped wish.
|(content)a {itemName} would be lovely right now.
`},
request_happy: { min: 22, lines: `
|(joy)a {itemName}! you remembered!
|(happy)you got me the {itemName}! thank you!
|(joy)it's the {itemName} i wanted!
|(happy)my wish came true! a {itemName}!
|(shy)you listened… a {itemName}. thank you.
|(joy){itemName}! {itemName}! you're the best!
|(happy)exactly the {itemName} i was thinking of!
|(joy)i asked and you made a {itemName}! wow!
|(happy)i'm doing a happy dance for the {itemName}.
|(shy)you made my wish real. the {itemName}.
|(joy)a {itemName}! best friend ever!
|(happy)ooh, the {itemName}! you're so kind.
|(content)a {itemName}. just like i wanted. thank you.
|(joy)hooray! {itemName}!
|(happy)the {itemName}! i knew you would.
|(shy)*squeaks happily* the {itemName}!
|(joy)wish granted! {itemName}!
|(happy)thank you for the {itemName}. i'll love it.
|(playful){itemName} acquired!
|(joy)you're magic. pure magic. {itemName}!
|(happy)i asked for a {itemName} and here it is!
|(content)the {itemName} is perfect. thank you.
`},
jealous: { min: 26, lines: `
|(grumpy)hey. what about me?
|(sad)you're petting {otherCharacter}… i'm right here too.
|(grumpy)hmph. {otherCharacter} gets all the pats.
|(shy)um. i like pats too. just saying.
|(sad)*watches {otherCharacter} get petted*
|(grumpy)i'm not jealous. i'm just… standing here. pointedly.
|(sad)do you like {otherCharacter} more than me?
|(playful)me next! me next!
|(grumpy){otherCharacter} is fine. i'm also fine. fine.
|(shy)is there a queue? i'll queue.
|(sad)i'll just be over here. being un-petted.
|(grumpy)i was here first. technically.
|(playful)ahem. pats for me too?
|(sad)*small sigh*
|(grumpy)hmm. lucky {otherCharacter}.
|(shy)i'm not saying i want a pat. but i do.
|(sad)i wish i was {otherCharacter} right now.
|(playful)hey! save some love for me!
|(grumpy)everyone loves {otherCharacter}. hmph.
|(shy)i'm a good witch too… right?
|(sad)*looks at you with big sad eyes*
|(grumpy)i'm pouting. this is me pouting.
|(playful)my turn? is it my turn?
|(shy)i have a head too. for patting.
|(sad)oh. it's okay. i'll wait.
|(grumpy)fine. pat {otherCharacter}. see if i care. i care.
`},
jealous_soothed: { min: 14, lines: `
|(happy)oh! for me? okay. not jealous anymore.
|(shy)hehe. that's better.
|(happy)i knew you liked me too.
|(content)okay. we're even now.
|(shy)*happy wiggle*
|(happy)that fixed it. all fixed.
|(content)i wasn't really jealous. maybe a little.
|(happy)yay! my turn!
|(shy)thank you. i feel silly now.
|(content)there's enough pats for everyone.
|(happy)hehe. sorry i pouted.
|(shy)*leans into the pat*
|(happy)okay. i forgive you. not that you did anything.
|(content)much better.
`},
proud: { min: 22, lines: `
|(proud)did you see that? i'm pretty great.
|(happy)i'm so proud of myself!
|(proud)not to brag, but i'm amazing.
|(joy)i did a good thing today!
|(proud)ahem. you may applaud.
|(happy)i feel ten feet tall!
|(proud)i'm the best little witch in the hollow.
|(shy)i'm proud. is that okay?
|(joy)look at me go!
|(proud)i'm getting so good at things.
|(happy)i can't stop smiling.
|(proud)another success for me.
|(joy)woo! go me!
|(proud)i'd like to thank you. and also me.
|(happy)that felt really good.
|(proud)i'm basically a legend now.
|(shy)did i do well? i think i did well.
|(joy)i'm on a roll!
|(proud)write that in the memory book.
|(happy)i'm so happy you saw that.
|(proud)one day they'll sing songs about me.
|(content)i did my best. and my best was good.
`},
spot_love: { min: 18, lines: `
|(content)this is my favourite spot.
|(happy)my spot! i love it here.
|(content)i always come back to this spot.
|(shy)this is where i think about things.
|(happy)the best spot in the whole hollow.
|(content)the moss is extra soft right here.
|(curious)this spot is special. i don't know why.
|(content)my little corner.
|(happy)hello, my spot. i missed you.
|(content)i can see everything from here.
|(shy)this is my thinking spot. shh.
|(happy)if you need me, i'll be here.
|(content)this spot fits me just right.
|(sleepy)this is where i nap best.
|(happy)my spot, my rules. the rule is be cozy.
|(content)ahh. home spot.
|(curious)do you have a favourite spot? this is mine.
|(content)the light is nice here.
`},
}};
