// The Summoning Arena: Professor Bramblewick's training creatures. Cozy and encouraging: nobody is ever really hurt.
// {spellName} = the creature, {otherCharacter} = the witch in the circle.
export default { groups: {
summon_meet: { min: 8, lines: `
|(surprised)oh! there's somebody living here?
|(happy)hello, professor! what a lovely beard.
|(curious)you've been polishing these all by yourself?
|(shy)um. hello. i like your hat.
|(excited)summoning circles?! can we try one?
|(happy)we didn't know anyone still looked after this place!
|(curious)what kind of creatures do you summon?
|(playful)does the left pillar really have feelings?
|(happy)nice to meet you, mister bramblewick!
|(proud)we'd love to train here. if that's okay.
`},
summon_ready: { min: 10, lines: `
|(proud)right. the {spellName}. i can do this.
|(anxious)deep breath. it's only practice. only practice.
|(excited)bring on the {spellName}!
|(happy)i've been looking forward to this all day!
|(proud)wands up. feet steady. here we go.
|(shy)okay… okay. i'm ready. i think.
|(playful)hello, little circle! send me something wobbly.
|(proud)last time i learned a lot. this time i win!
|(curious)i wonder what the {spellName} will look like up close.
|(excited)professor, i'm ready when you are!
|(calm)nice and calm. watch, wait, cast.
|(happy)even if i lose, i get a nap. win-win!
`},
summon_appear: { min: 8, lines: `
|(surprised)whoa! there it is!
|(excited)the {spellName}! it's actually here!
|(playful)hello, {spellName}! let's have a good match.
|(surprised)it's bigger than i thought!
|(happy)oh, it's kind of cute, actually.
|(proud)okay {spellName}, show me what you've got.
|(anxious)eep. okay. okay okay okay.
|(curious)look how it sparkles!
|(excited)here we go!
|(proud)ready, set, spell!
`},
summon_gasp: { min: 8, lines: `
|(surprised)ooh! look at that!
|(excited)go on, {otherCharacter}!
|(surprised)did it just climb out of the floor?!
|(happy)that's the prettiest summoning yet.
|(anxious)be careful, {otherCharacter}!
|(curious)what IS that thing?
|(excited)front row seats!
|(playful)i'd pet it. after.
|(surprised)wow, the whole circle lit up!
`},
summon_cheer: { min: 10, lines: `
|(excited)go, {otherCharacter}, go!
|(happy)you've got this, {otherCharacter}!
|(excited)nice one!
|(proud)that's my friend down there!
|(playful)wiggle your wand at it!
|(happy)wooo! {otherCharacter}!
|(excited)did you see that spell?!
|(anxious)watch out! it's winding up!
|(proud)i'm taking notes. this is brilliant.
|(happy)whatever happens, you're amazing!
|(excited)one more! one more!
|(playful)i'm going to try that move next time.
`},
summon_win: { min: 10, lines: `
|(joy)i did it! i actually did it!
|(proud)thank you for the match, {spellName}!
|(excited)did everyone see that?!
|(joy)woohoo! next one, please!
|(proud)all that practice paid off.
|(happy)good game, little {spellName}. see you around!
|(joy)i'm so happy i could float!
|(proud)i'm getting stronger. i can feel it.
|(shy)i… won? i won!
|(excited)professor! did you count that one?!
|(happy)that was the most fun i've had all week.
`},
summon_lose: { min: 10, lines: `
|(sleepy)ooh… seeing stars…
|(sleepy)that's okay. i learned loads.
|(sleepy)next time, {spellName}. next time.
|(sleepy)i think i'll… have a little nap now…
|(sleepy)wow. it really got me.
|(sleepy)worth it. completely worth it.
|(sleepy)i'll practise and come back stronger.
|(sleepy)did i at least look cool?
|(sleepy)phew. good match, {spellName}.
|(sleepy)wobbly legs. wobbly everything.
|(sleepy)the professor says it's normal. so it's normal.
`},
summon_fan_win: { min: 8, lines: `
|(joy){otherCharacter} won! hooray!
|(excited)that was incredible, {otherCharacter}!
|(proud)i knew you could do it!
|(happy)best show in the whole hollow.
|(excited)i want a turn now!
|(joy)throw the confetti! all of it!
|(proud)you're getting so strong, {otherCharacter}.
|(playful)teach me that last spell, okay?
|(happy)i'm so inspired right now.
`},
summon_fan_lose: { min: 8, lines: `
|(happy)you were brilliant anyway, {otherCharacter}!
|(calm)have a good nap. you earned it.
|(proud)you nearly had it!
|(happy)so close! next time for sure.
|(calm)even the professor gets blasted. he said so.
|(playful)that was a very dramatic fall. ten out of ten.
|(happy)i'll bring you tea when you wake up.
|(proud)you were really brave out there.
|(curious)i think i saw how to beat it. i'll tell you later!
`},
}};
