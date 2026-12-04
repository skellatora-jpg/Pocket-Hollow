// Phase 14: the Games Shelf. Reactions while playing board games, quick games and outdoor games with you
// or with each other. {itemName} = the game's name. {otherCharacter} = the other player when it's a friend.
export default { groups: {
game_invite: { min: 20, lines: `
|(playful)want to play {itemName}? i'll go easy. maybe.
|(happy)i'm a bit bored… {itemName}? with me?
|(playful)psst. {itemName}. you and me. right now?
|(curious)do you know how to play {itemName}? i can show you!
|(happy)i found the {itemName} box! please please please?
|(playful)i've been practising {itemName} in my head. wanna test me?
|(proud)i bet you can't beat me at {itemName}.
|(happy)one game of {itemName}? just one. okay, maybe two.
|(shy)um… if you're not busy… {itemName}?
|(playful)it's a {itemName} kind of day, don't you think?
|(happy)i saved you a seat at the table. it's {itemName} time!
|(curious)have you ever played {itemName} with a witch before?
|(playful)i dare you to a game of {itemName}.
|(happy)my hands are itching for some {itemName}.
|(content)a quiet game of {itemName} would be lovely right now.
|(playful){itemName}? loser does a little dance. winner does a bigger dance.
|(happy)i set up {itemName} already. oops, now we have to play.
|(shy)i'm not very good at {itemName} yet… play with me anyway?
|(playful)rematch time? no wait, we haven't played yet. {itemName}!
|(happy)let's play {itemName}! i'll even let you go first.
|(curious)i wonder who'd win at {itemName}. let's find out!
`},
game_thinking: { min: 20, lines: `
|(thinking)hmm… hmmmm…
|(thinking)let me think about this one.
|(thinking)if i go there, then you go there, then… oh.
|(thinking)ooh, tricky. very tricky.
|(thinking)don't rush me, i'm doing magic maths.
|(thinking)eeny, meeny… no, i'm thinking properly.
|(thinking)one sec. my brain is warming up.
|(thinking)this is the most important move of my life.
|(thinking)i see three ways to go. which one…
|(thinking)hmm. you're sneaky, you know that?
|(thinking)i'm counting squares. shh.
|(thinking)okay, okay, okay…
|(thinking)what would the moon do here?
|(thinking)thinking face. very serious thinking face.
|(thinking)i'm making a plan. a good one. probably.
|(thinking)wait, wait, i almost have it.
|(thinking)let me look at it upside down.
|(thinking)my hat is helping me think.
|(thinking)ahh, choices!
|(thinking)this needs a big think and a small hum. hmmm.
|(thinking)carefully… carefully…
`},
game_good_move: { min: 20, lines: `
|(proud)ha! did you see that?
|(proud)that's what we call a clever move.
|(playful)hehe. sneaky, aren't i?
|(proud)i've been saving that one.
|(happy)oh, that worked out nicely!
|(proud)ta-daa.
|(playful)didn't see that coming, did you?
|(proud)i practised that in my dreams.
|(happy)oh good, it went where i wanted it!
|(playful)boop. your turn.
|(proud)nice, nice, very nice.
|(playful)now who's thinking hard?
|(proud)i think that was my best move ever.
|(playful)whoopsie. for you, i mean.
|(happy)yesss.
|(proud)the board is starting to like me.
|(playful)that one had a little sparkle to it.
|(proud)i'm on a roll!
|(playful)your move, champion. if you can.
|(happy)hee! that felt good.
|(proud)i'm getting good at this, aren't i?
`},
game_nervous: { min: 20, lines: `
|(scared)oh no. oh no no no.
|(scared)uh oh. that's not great for me.
|(scared)wait. wait wait. i didn't see that.
|(surprised)eep! you're getting close!
|(scared)my hat is sweating.
|(sad)that's a bit scary, honestly.
|(surprised)how did you do that?!
|(scared)don't look at me like that, i have a plan. i don't have a plan.
|(surprised)hmm. hmm hmm. okay. this is fine.
|(scared)i'm nervous. are you nervous? i'm nervous.
|(surprised)oh! you're good at this.
|(sad)i think i'm in trouble.
|(scared)deep breaths, me. deep breaths.
|(surprised)hey, that's my spot!
|(scared)please don't do what i think you're going to do.
|(surprised)now i see it. ugh, now i see it.
|(sad)my pieces are running away.
|(scared)i need a miracle. or a snack.
|(surprised)okay, you got me there.
|(scared)is it hot in here or is it just this game?
|(surprised)wow. you're scary at this. nicely scary.
`},
game_gasp: { min: 20, lines: `
|(surprised)gasp!
|(surprised)whoa!
|(surprised)no way!
|(surprised)ooh, you're bold!
|(surprised)wait, can you do that? you can do that.
|(surprised)eek!
|(surprised)oh my stars.
|(surprised)that was a big one.
|(surprised)you did WHAT?
|(surprised)hey! sneaky!
|(surprised)whoa whoa whoa.
|(surprised)ohhh. ohhh no.
|(surprised)that's… that's really clever.
|(surprised)my jaw dropped. look.
|(surprised)eep, you got me!
|(surprised)oh! oh, i didn't see that at all.
|(surprised)the audacity! hehe.
|(surprised)i felt that one in my boots.
|(surprised)gasp! double gasp!
|(surprised)is that allowed?! it is. hmph.
|(surprised)oh wow, okay, okay.
`},
game_gloat: { min: 20, lines: `
|(proud)told you i was good at this!
|(playful)hehe. i'm basically a champion.
|(proud)another one for me!
|(playful)i'd say sorry but i'm not sorry. hehe.
|(proud)write it in the book: i won.
|(playful)victory dance incoming!
|(proud)that's what practice looks like.
|(playful)do you want a turn being the winner? too bad. hehe. next time!
|(proud)i'm the queen of this table.
|(playful)hmm, i think i'm just very clever.
|(proud)nobody beats me at this. well, today.
|(playful)hee. i won and my hat knew it.
|(proud)crown me, please.
|(playful)good game! mostly good for me.
|(proud)i'm getting so good i scare myself.
|(playful)hehe. was that too easy? kidding!
|(proud)the board has chosen me.
|(playful)i'm going to tell everyone in the hollow.
|(proud)another win for the record book.
|(playful)gg! that means good game. and also i won.
|(proud)i shall now do a small, humble bow.
`},
game_victory: { min: 20, lines: `
|(joy)i won! i won!
|(joy)yes! yes yes yes!
|(happy)hooray! that was so much fun!
|(joy)woohoo! did you see?!
|(proud)victory!
|(joy)i did it!
|(happy)i can't believe i won!
|(joy)happy dance! happy dance!
|(happy)that was the best game.
|(joy)yippee!
|(proud)and that's the game!
|(joy)ha! winner winner!
|(happy)ohh, i'm so happy i'm sparkling.
|(joy)a win! a real one!
|(happy)thank you for playing, that was lovely. and i won!
|(joy)yaaay!
|(proud)i'm going to remember this one forever.
|(joy)woo! twirl!
|(happy)it's a winning kind of day.
|(joy)the stars are on my side today!
|(happy)hehe, i'm all bouncy now.
`},
game_lose_grace: { min: 20, lines: `
|(happy)you won! that was really good.
|(content)aww. good game, you earned it.
|(happy)okay, you got me fair and square.
|(content)well played! i'll get you next time.
|(happy)you're really good at this, you know.
|(content)i lost, but i had fun, so i still kind of won.
|(happy)congratulations! you deserve a cookie.
|(content)hmph. good game. hehe.
|(happy)ooh, you were clever there at the end.
|(content)i'll practise and come back stronger!
|(happy)yay for you! i mean it.
|(content)losing to you isn't so bad.
|(happy)you won! do a little dance, go on.
|(content)i learned something, so it's fine.
|(happy)that was a good one. well done!
|(content)rats! but also, nice.
|(happy)i'm proud of you. a bit grumpy, but proud.
|(content)okay, okay, you're the champion today.
|(happy)you beat me! i'll remember that.
|(content)next time i'm going to be unstoppable. but today you were.
|(happy)good game! shake hands? or paws.
`},
game_draw: { min: 20, lines: `
|(happy)a tie! we're both winners.
|(content)nobody won! that means we're both very clever.
|(happy)a draw! perfectly balanced.
|(playful)stalemate! we need a tie-breaker.
|(content)we're too good for each other.
|(happy)tied! high five?
|(content)equal! like two peas.
|(playful)a draw. that's suspicious. rematch?
|(happy)it's a tie! i'll take it.
|(content)neither of us gave up. i like that.
|(happy)even stevens!
|(content)a perfectly fair ending.
|(playful)great minds think alike. and tie alike.
|(happy)a draw! the board couldn't decide.
|(content)everybody wins today.
|(playful)hmm, we're matched. destined rivals!
|(happy)ooh, so close for both of us.
|(content)nobody loses, nobody's sad.
|(happy)a tie. i'll write it down as a happy one.
|(playful)we'll need to settle this another day.
|(content)we played so well that nobody could win.
`},
game_rematch: { min: 20, lines: `
|(playful)rematch?
|(happy)again! again!
|(playful)best two out of three?
|(happy)one more? pleeease?
|(playful)i demand a rematch! a friendly one.
|(happy)that was fun. let's go again!
|(playful)let's do it again, i've got a new idea.
|(curious)want to see if it happens again?
|(happy)another round?
|(playful)i'm warmed up now. again?
|(happy)i could play this all day.
|(playful)rematch, rematch, rematch!
|(curious)same again, but i go first this time?
|(happy)let's play just one more. tiny one.
|(playful)round two!
|(happy)set it up again, i'll wait.
|(playful)this time it's serious. well, silly-serious.
|(happy)ooh, let's go again before bedtime.
|(curious)shall we play once more?
|(playful)i have to win back my honour!
|(happy)that was too much fun to stop.
`},
game_teach: { min: 20, lines: `
|(happy)don't worry, i'll help you learn.
|(content)take your time. there's no hurry at all.
|(happy)you're getting it!
|(content)look at the whole board, not just your corner.
|(happy)every game makes you better.
|(content)even good players think for ages.
|(happy)that's a good idea. try it!
|(content)watch what i do, then copy the good bits.
|(happy)you learn fast!
|(content)it's okay to make mistakes, that's how i learned.
|(happy)i'll tell you what i'm thinking as i go.
|(content)ask me anything. i'm a friendly teacher.
|(happy)there are no silly moves, only learning moves.
|(content)let's go slowly together.
|(happy)ooh, nice choice. you're a natural.
|(content)watch for my tricks, i'll point them out.
|(happy)see? you've got this.
|(content)the secret is to look one move ahead.
|(happy)i love teaching you things.
|(content)next time you'll be teaching me!
|(happy)almost! try the spot i showed you.
`},
game_commentary: { min: 20, lines: `
|(curious)ooh, what's {otherCharacter} doing?
|(happy)go, go, go!
|(surprised)what a move!
|(curious)this is getting exciting.
|(happy)they're both so good!
|(surprised)ooh, that's a big one!
|(curious)i wonder who's going to win.
|(happy)i'm cheering for both of them. secretly a bit more for {otherCharacter}.
|(surprised)did you see that?!
|(curious)it's neck and neck!
|(happy)this is better than a story.
|(surprised)wowee.
|(curious)hmm, i'd have gone the other way.
|(happy)what a game!
|(surprised)oh no! oh yes!
|(curious){otherCharacter} looks very serious.
|(happy)i love game night.
|(surprised)the crowd goes wild! the crowd is me.
|(curious)ooh, a clever trap.
|(happy)whoever wins, i'm making cocoa.
|(surprised)that came out of nowhere!
`},
game_judge_love: { min: 20, lines: `
|(love)oh! that's gorgeous!
|(joy)five hearts! all of them!
|(love)i want to wear that too.
|(happy)the colours! they sing!
|(love)perfect for the theme. perfect!
|(joy)stunning! twirl for me!
|(happy)that's the cutest thing i've ever seen.
|(love)my favourite colour! you know me so well.
|(joy)ten out of ten. no, eleven.
|(happy)you look like a storybook.
|(love)oh my stars, that's lovely.
|(joy)fancy! very very fancy.
|(happy)it matches like a dream.
|(love)i'd pick that for a picnic with the moon.
|(joy)yes yes yes!
|(happy)so pretty it made me gasp.
|(love)that hat with that cloak? genius.
|(joy)it's a winner, i can feel it.
|(happy)tasteful! and a little magic.
|(love)i'm a bit jealous, honestly.
|(joy)wow. just wow.
`},
game_judge_meh: { min: 20, lines: `
|(thinking)hmm, it's nice! a bit bold for me.
|(content)i like the hat. the rest is… brave.
|(thinking)interesting choice! very interesting.
|(content)it's cozy! not very on theme, but cozy.
|(thinking)three hearts. it's sweet!
|(content)i'd add a little more colour.
|(thinking)hmm, the colours are having an argument.
|(content)it's okay! everyone has their own style.
|(thinking)i see what you were going for.
|(content)nice! not my favourite, but nice.
|(thinking)i'd have picked the other cloak. but it works!
|(content)very unique. i mean that kindly.
|(thinking)that's a… choice! hehe.
|(content)it's like a cloudy day. calm.
|(thinking)hmm, close! needs a sparkle.
|(content)it's cute, in a quiet way.
|(thinking)ooh, mysterious. a bit too mysterious?
|(content)i think the theme went for a walk. but cute!
|(thinking)points for courage!
|(content)lovely, but i like brighter things.
|(thinking)i'd wear it on a sleepy day.
`},
game_tagged: { min: 20, lines: `
|(surprised)eep! you got me!
|(joy)tag! hehe, not fair, you're fast!
|(surprised)wah! caught!
|(playful)nooo! i was so close to escaping!
|(joy)hahaha, okay, okay, i'm out!
|(surprised)how did you catch me?!
|(playful)tagged! i'll cheer from the side.
|(joy)hehe, that tickled.
|(surprised)ah! sneaky fingers!
|(playful)you got me! good catch!
|(joy)caught like a firefly in a jar!
|(surprised)eek! i didn't see you coming.
|(playful)fine, fine, i'm out. hehe.
|(joy)whee! caught!
|(surprised)no fair, i was tying my boot!
|(playful)okay, you win this bit.
|(joy)tagged! i'm laughing too much to run.
|(surprised)gotcha'd!
|(playful)i let you catch me. that's my story.
|(joy)oh! hehe, you're good at this.
|(surprised)wha— i'm it! no wait, i'm out!
`},
game_race_go: { min: 20, lines: `
|(playful)ready… set… GO!
|(proud)eat my dust! politely!
|(joy)wheee!
|(playful)vroom vroom!
|(proud)i'm the fastest thing in the hollow!
|(joy)here i gooo!
|(playful)catch me if you can!
|(proud)this one's mine!
|(joy)weeee, so fast!
|(playful)zoom!
|(proud)hold on to your hats!
|(joy)the wind is in my hair!
|(playful)last one there is a soggy biscuit!
|(proud)watch this!
|(joy)woohoo!
|(playful)faster, faster!
|(proud)i was born for this race.
|(joy)hehehe, this is the best!
|(playful)nyoom!
|(proud)the finish line is calling my name!
|(joy)wheeeeee!
`},
game_fetch: { min: 20, lines: `
|(joy)got it! got it!
|(happy)here you go! throw it again!
|(joy)i caught it in the air!
|(playful)again! again!
|(happy)fetched! that's my job.
|(joy)whee, that was a good throw!
|(playful)throw it further this time!
|(happy)i'm a very good fetcher.
|(joy)woohoo! caught!
|(playful)is that all you've got? hehe, again!
|(happy)delivered, with love.
|(joy)i jumped so high for that one!
|(playful)i'll race it next time!
|(happy)here! it's a bit slobbery. kidding!
|(joy)catch! no wait, i catch, you throw.
|(playful)one more, one more!
|(happy)i love this game.
|(joy)i'm fast, aren't i?
|(playful)i almost tripped. almost!
|(happy)ball returned, captain!
|(joy)yay! throw it to the moon!
`},
gamenight_start: { min: 20, lines: `
|(joy)game night! game night!
|(happy)it's that time! everyone get the boxes!
|(playful)tonight, i become the champion.
|(joy)i love game night more than cake. almost.
|(happy)the table is set. who's first?
|(playful)leaderboard's empty. not for long!
|(joy)gather round, everyone!
|(happy)snacks? check. games? check. friends? check!
|(playful)let the friendly battles begin!
|(joy)game night! i've been waiting all week!
|(happy)tonight's going to be legendary.
|(playful)i've been training for this.
|(joy)come watch us! you can cheer!
|(happy)who wants to play connect 4 first?
|(playful)may the best witch win. which is me.
|(joy)it's the best night of the week!
|(happy)i made a little scoreboard. look!
|(playful)tonight's prize: bragging rights!
|(joy)woo! games!
|(happy)let's have a lovely game night.
|(playful)hehe, everyone's going down. gently.
`},
}};
