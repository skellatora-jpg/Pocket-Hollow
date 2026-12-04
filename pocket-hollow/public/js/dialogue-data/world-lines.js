// Phase 9: the world talking back. Weather changes, critters, dreams that hint at memories,
// and little time-of-day moods. {itemName} = the critter or dreamed-of thing.
export default { groups: {
wx_rain: { min: 40, lines: `
|(surprised)oh! rain!
|(happy)rain. i love the sound.
|it's raining. on me, specifically.
|(happy)the sky is crying happy tears. i decided.
|the moss is going to be so pleased.
|(curious)do you hear that? tap tap tap.
|(sad)my hat is getting soggy.
|rain! quick, everybody look busy.
|(playful)puddles incoming!
|it smells like wet stones. good wet stones.
|the flowers are having a drink.
|(sleepy)rain makes me want to nap.
|(happy)splish.
|(surprised)a drop went down my collar!
|rain. perfect for doing nothing.
|i'm going to stand very still and be a puddle.
|(curious)where does rain go after?
|the clouds finally let go.
|(happy)the grass is clapping.
|did you make it rain? it's nice.
|(shy)i like rain. it's quiet company.
|i'll be damp but cheerful.
|(playful)rain dance! rain dance!
|the whole hollow sounds like a teapot.
|(content)this is cosy weather.
|my braids are going to be curly later.
|(curious)do frogs like this? i bet frogs like this.
|(surprised)a raindrop landed on my nose. rude.
|(happy)drip drop.
|i wish i had a tiny umbrella. you could /spawn one.
|everything shines when it rains.
|(sleepy)listen. it's like a lullaby.
|it's raining, so i'm allowed to be slow.
|(happy)the sky's watering us.
|i'm not wet, i'm dewy.
|let's watch it come down.
|rain on moss is the best sound there is.
|(playful)i'm going to catch one on my tongue.
|oh no. oh yes. rain.
|the hollow needed a bath anyway.
|the puddles are little mirrors now.
|(curious)is it raining everywhere or just here?
`},
wx_snow: { min: 40, lines: `
|(surprised)snow!!
|(happy)it's snowing! look!
|every flake is a tiny star that got tired.
|(playful)i'm catching them. got one. lost it.
|my hat is getting a snow hat.
|(happy)the hollow is wearing a blanket.
|(curious)is snow just cold sugar? no. i checked.
|cold toes. happy heart.
|(surprised)one landed on my eyelash!
|it's so quiet when it snows.
|(playful)snowman time? snowman time.
|(happy)everything's sparkly.
|i'm going to make a snow angel. a small one.
|(sleepy)snow makes the world sleepy.
|the flowers are tucked in now.
|(curious)where does snow come from? the moon's pocket?
|brr. but nice brr.
|(happy)my breath is a little cloud.
|footprints! i'm making footprints!
|(shy)i like snow. it's gentle.
|it looks like the sky is falling. softly.
|(playful)watch out, snowball. kidding. mostly.
|the moss is under there somewhere.
|(happy)i love it. i love all of it.
|hot cocoa weather. if anyone's asking.
|(content)this is the cosiest cold.
|i'll wear the snow like a scarf.
|(curious)is it snowing up there too?
|my nose is pink now.
|(happy)the hollow is a snow globe and we're inside.
|everything sounds muffled and soft.
|(surprised)eek, cold! hehe.
|snowflakes keep landing on me like i'm famous.
|(playful)let's build a tiny snow fort.
|i'm going to name every snowflake. that one's dot.
|(sleepy)let's stay in and watch it.
|whiteness everywhere. very tidy.
|(happy)wheee, snow!
|the stars came down to visit.
|i don't mind the cold if you're here.
|(curious)can you hear the snow? i almost can.
|the trees are wearing hats too.
`},
wx_petals: { min: 30, lines: `
|(happy)petals! it's raining petals!
|the trees are sharing.
|(playful)i'm going to catch the pink one.
|it smells like a garden hugging you.
|(surprised)one's in my hair. keep it there.
|(happy)spring confetti!
|the wind is decorating.
|(curious)where are they all coming from?
|i'll make a petal pile. then sit in it.
|(content)this is the prettiest weather.
|everything's blushing.
|(playful)petal fight! gently!
|they fall so slowly. like they're thinking.
|(happy)it's like a party nobody planned.
|(shy)it's so pretty i feel shy.
|i'm wearing a petal hat now.
|(curious)do petals have feelings? these seem happy.
|let's walk through it slowly.
|the moss looks like a quilt.
|(sleepy)i could nap under this forever.
|a petal landed on my nose. hello.
|(happy)pink everywhere.
|it's a soft day today.
|(playful)i'm a petal now. whoosh.
|the hollow is celebrating something.
|they're falling in little spirals.
|(content)this is what happy looks like.
|(curious)are they snow's cousins?
|i want to remember this one.
|the flowers are letting go so new ones can come.
|pretty. so pretty.
|i'll keep one. for my book.
`},
wx_leaves: { min: 30, lines: `
|(happy)leaves! crunchy ones!
|the trees are taking their hats off.
|(playful)i'm going to jump in the pile.
|orange, yellow, red. all my favourites.
|(curious)why do leaves get tired?
|it's leaf season. officially.
|(happy)crunch crunch crunch.
|the wind is sweeping for us.
|(sleepy)autumn makes me want blankets.
|that one looks like a little hand. waving.
|(content)cosy weather. soup weather.
|i'm collecting the prettiest one.
|(surprised)one landed on my hat!
|everything smells like woodsmoke and apples.
|(playful)leaf toss! whee!
|the hollow is golden today.
|(curious)where do they go after?
|(happy)i love the colours.
|i'll make a leaf crown.
|the ground looks like a patchwork quilt.
|(shy)autumn is my quiet season.
|they spin on the way down. show-offs.
|(content)this is a sweater kind of day.
|i'm going to press one in my book.
|the trees look a bit bare. they'll be fine.
|(playful)i'm a leaf. watch me twirl.
|it's getting chilly. good chilly.
|(happy)crunchy, crunchy, crunchy.
|i want pumpkin everything.
|the light goes amber this time of year.
|(curious)is this one red or orange? both.
|let's rake them. then un-rake them.
`},
wx_mist: { min: 30, lines: `
|(curious)ooh. mist.
|the hollow is wearing its dressing gown.
|(shy)i can't see far. let's stay close.
|it's like walking in a cloud.
|(sleepy)misty days are for napping.
|(curious)is that a tree or a very tall friend?
|everything's soft around the edges.
|(content)it's like a secret day.
|the mist is keeping us cosy.
|i can't see the sky. it's still there, right?
|(curious)hello? oh, it's you.
|(happy)spooky but nice spooky.
|the air tastes like water.
|my hat is damp with nothing.
|(sleepy)it's very hush today.
|(shy)hold my hand? kidding. unless.
|everything sounds far away.
|(curious)maybe the clouds came to visit.
|the fireflies look like lanterns in this.
|i like not knowing what's out there.
|it's a whispering kind of day.
|(content)cosy. quiet. good.
|my glasses would fog if i had glasses.
|let's not wander off.
|(curious)is the mist alive? it moves like it is.
|it'll lift. it always does.
|the hollow is having a daydream.
|(sleepy)i'll just close my eyes for a bit.
|soft day, soft voice.
|i'm a ghost now. boo. sorry.
|(happy)it's like the world is wrapped in cotton.
|the moon will be a smudge tonight.
`},
wx_clear: { min: 30, lines: `
|(happy)the sky's clear again!
|oh, it stopped. hello, sun.
|(content)everything looks washed and new.
|the clouds went home.
|(happy)blue sky. well, purple. still.
|i can see all the way to the hills.
|(playful)now we can run around!
|the air feels sparkly.
|(curious)where did the weather go?
|it was nice, but this is nice too.
|(happy)clear skies, clear head.
|the moss is drying in the light.
|(content)i love this part.
|look how bright everything is.
|(sleepy)now i'm warm and sleepy.
|the sky's taking a breath.
|(happy)it's a good day for being outside. we're always outside.
|i'll dry my hat on a rock.
|(curious)will it come back?
|everything's quiet and shiny now.
|i can see the fireflies better.
|(happy)hooray, nothing!
|the hollow looks freshly ironed.
|(content)peaceful.
|now we can see the stars later.
|(playful)let's go explore!
|the sky's all tidy.
|the flowers are lifting their heads.
|(happy)hello again, sky.
|weather's over. weather was good.
|it smells clean.
|i missed the sun a little.
`},
critter_notice: { min: 60, lines: `
|(surprised)a {itemName}!
|(curious)oh! look! a {itemName}!
|(happy)hello, little {itemName}.
|(curious)a {itemName}. where are you going?
|shh. there's a {itemName}.
|(happy)a {itemName} came to visit!
|(curious)is that a {itemName}? it is!
|don't move. {itemName}.
|(playful)i'm going to follow the {itemName}.
|(shy)hi, {itemName}. i'm friendly.
|(happy)the {itemName} is so small!
|(curious)what's the {itemName} doing?
|{itemName}! come back!
|(surprised)oh! you startled me, {itemName}.
|a {itemName}. very busy, by the look of it.
|(happy)ooh, a {itemName}. good day for it.
|(curious)can i pet the {itemName}? probably not.
|the {itemName} doesn't know we're here.
|(playful){itemName}! wait for me!
|look, look. the {itemName}.
|(content)i love when the {itemName}s come by.
|it's the {itemName} again. or a different one.
|(curious)where do {itemName}s live?
|a {itemName}! i'm going to be very quiet.
|(happy)hello, neighbour {itemName}.
|the {itemName} is having a better day than me.
|(surprised)eek! oh. just a {itemName}.
|(happy)a tiny {itemName}! i'm going to name it.
|(curious)do you think the {itemName} likes me?
|the {itemName} went that way.
|(playful)chase the {itemName}!
|(content)i'll just watch the {itemName} for a bit.
|ooh, {itemName}. you're lovely.
|(shy)the {itemName} looked at me. i think.
|i wish i was a {itemName} sometimes.
|(curious)is the {itemName} lost?
|look at it go. go, {itemName}!
|(happy){itemName} spotted!
|(surprised)a {itemName}?! here?!
|the {itemName} is very small and very brave.
|(curious)what does a {itemName} eat? moss?
|(playful)i bet i can be quieter than the {itemName}.
|(happy)the hollow has a {itemName}!
|i'll make friends with the {itemName}. slowly.
|(content)a {itemName}. the day just got better.
|(curious)is it a {itemName} or a very small hat?
|the {itemName} doesn't care about anything. i admire it.
|(happy)wave to the {itemName}!
|(shy)don't be scared, {itemName}.
|oh. a {itemName}. hello hello.
|(curious)follow it? follow it.
|a {itemName}. this is the best thing today.
|(happy)i saw a {itemName}! did you see it?
|the {itemName} is doing {itemName} things.
|(surprised)whoa. a {itemName}.
|(content)welcome to the hollow, {itemName}.
|(playful)hi, {itemName}! bye, {itemName}!
|the {itemName} is fast. faster than me.
|(curious)i think the {itemName} wants to be friends.
|(happy)a wild {itemName} appeared.
|look how tiny the {itemName}'s feet are. or wings.
|there goes the {itemName}. goodbye, friend.
`},
dream_item: { min: 50, lines: `
|…the {itemName}… so soft…
|*mumbles* …{itemName}… mine…
|…{itemName}… floating… hehe…
|*sleep-smiles* …more {itemName}…
|…don't take the {itemName}…
|…the {itemName} is talking… it says hello…
|*mumble* …{itemName} island…
|…a giant {itemName}… we're riding it…
|…the {itemName} and me… dancing…
|*sigh* …{itemName}…
|…{itemName} rain… so pretty…
|…the {itemName} wants a hat…
|*wriggles* …the {itemName}… came back…
|…i'm tiny… the {itemName} is huge…
|…a whole room of {itemName}s…
|…{itemName}… for breakfast…
|*mumbles* …you gave me the {itemName}…
|…the {itemName} is singing…
|…{itemName}… in the moon…
|…shh… the {itemName} is sleeping too…
|*giggles* …the {itemName} tickles…
|…flying on the {itemName}…
|…{itemName}… where are you going…
|…one more {itemName}… please…
|*snore* …{itemName}…
|…the {itemName} turned into a star…
|…we built a house out of {itemName}…
|…the {itemName} knows my name…
|…{itemName} soup… mm…
|*mumbles* …not the {itemName}… the other one…
|…a parade of {itemName}s…
|…the {itemName} is my friend now…
|…counting {itemName}s… one… two…
|…the {itemName} is bigger than the hollow…
|*smiles* …{itemName}…
|…i hid the {itemName}… where…
|…{itemName}… so shiny…
|…the {itemName} and the moon are friends…
|…swimming in {itemName}s…
|…the {itemName} said goodnight…
|*sleepy mumble* …{itemName} hat…
|…a {itemName} the size of a cloud…
|…the {itemName} is warm…
|…remember the {itemName}… hehe…
|…give the {itemName} a hug…
|…{itemName}… everywhere…
|…we're having tea with the {itemName}…
|*rolls over* …{itemName}…
|…the {itemName} is waving…
|…the {itemName} grew wings…
|…a {itemName} garden…
|…sleepy {itemName}…
`},
dream_friend: { min: 40, lines: `
|…{otherCharacter}… wait for me…
|*mumbles* …{otherCharacter}'s hat…
|…{otherCharacter} and me… flying…
|…tag, {otherCharacter}… hehe…
|*sleep-smiles* …{otherCharacter}…
|…{otherCharacter} made tea… so warm…
|…don't go, {otherCharacter}…
|…{otherCharacter} is a dragon now…
|*giggles* …{otherCharacter}, stop…
|…me and {otherCharacter}… on the moon…
|…{otherCharacter} found a star…
|…{otherCharacter}… share the blanket…
|*mumbles* …{otherCharacter} knows the song…
|…we're racing, {otherCharacter}…
|…{otherCharacter}'s laugh… hehe…
|…{otherCharacter} is a cloud…
|…holding hands with {otherCharacter}…
|*snore* …{otherCharacter}…
|…{otherCharacter} and the fireflies…
|…a picnic with {otherCharacter}…
|…{otherCharacter} is the best…
|…sorry, {otherCharacter}… my fault…
|…{otherCharacter}'s spell… so sparkly…
|*mumbles* …your turn, {otherCharacter}…
|…{otherCharacter} told a secret…
|…dancing with {otherCharacter}…
|…{otherCharacter}… look… snow…
|…we're tiny, {otherCharacter}… in a teacup…
|*sigh* …{otherCharacter}…
|…{otherCharacter}'s hat flew away… we chased it…
|…{otherCharacter} is singing…
|…best friends… {otherCharacter}…
|…{otherCharacter}, the moon is a biscuit…
|*sleep-giggle* …{otherCharacter}'s face…
|…{otherCharacter} won… again…
|…sharing the stars with {otherCharacter}…
|…{otherCharacter}… goodnight…
|…{otherCharacter} is a frog… a nice frog…
|*wriggles* …{otherCharacter}… tickles…
|…waiting for {otherCharacter}…
|…{otherCharacter} has a boat…
`},
dream_player: { min: 30, lines: `
|…{playerName}… you came back…
|*mumbles* …{playerName}…
|…{playerName} is giant… and nice…
|…walking with {playerName}…
|*sleep-smiles* …{playerName}'s voice…
|…{playerName} brought a star…
|…don't leave, {playerName}…
|…{playerName} is in the sky… waving…
|…{playerName} and me… tea party…
|*giggles* …{playerName}, stop it…
|…{playerName} knows my secret…
|…{playerName}'s hands are warm…
|…a song for {playerName}…
|…{playerName}… look at me fly…
|*sigh* …{playerName}…
|…{playerName} made it snow…
|…best day with {playerName}…
|…{playerName} is reading me a story…
|…{playerName}… the moon says hi…
|*mumbles* …thank you, {playerName}…
|…{playerName} found my hat…
|…{playerName} is a tree… a friendly tree…
|…{playerName}… one more game…
|…{playerName}'s laugh…
|*snore* …{playerName}…
|…{playerName} is home…
|…sharing a blanket with {playerName}…
|…{playerName} the hero…
|…{playerName} said goodnight…
|…dreaming of {playerName}… hehe…
`},
tod_morning: { min: 30, lines: `
|(sleepy)*stretch* good morning, hollow.
|(happy)morning! the light's all golden.
|(sleepy)is it morning already? okay.
|(happy)a brand new day. let's not waste it. or do.
|the dew is out. everything's sparkly.
|(content)morning smells like grass and bread.
|(sleepy)*yawn* …morning.
|(happy)the birds are up. so am i. barely.
|good morning, sky.
|(playful)morning zoomies!
|(sleepy)five more minutes. no. okay. morning.
|the sun's waking up the flowers.
|(happy)i feel fresh. like a new leaf.
|(content)mornings are quiet and nice.
|(curious)what shall we do today?
|the moss is cold on my feet. morning.
|(sleepy)my hat's crooked. it's fine. morning.
|(happy)hello, sunshine.
|morning is my second favourite time.
|(content)the hollow is waking up slowly.
|(happy)rise and shine. mostly rise.
|everything's pink and gold.
|(sleepy)i'll be awake in a moment.
|(playful)good morning to everyone except the snail. kidding. him too.
|(happy)morning feels like a clean page.
|the shadows are long and lazy.
|(curious)did you sleep well?
|(content)tea weather. morning weather.
|(happy)i'm going to have a very good day.
|(sleepy)morning already. i was in the middle of a dream.
`},
tod_evening: { min: 30, lines: `
|(content)the sky's going pink.
|(sleepy)evening already. that went fast.
|(happy)sunset! everyone look!
|the shadows are getting long.
|(content)evening is for slowing down.
|(sleepy)i'm getting cosy-tired.
|(happy)the hills are glowing.
|the fireflies are clocking in.
|(content)this is the soft part of the day.
|(curious)where does the sun go?
|(sleepy)*yawn* is it bedtime soon?
|(happy)the sky's showing off again.
|evening smells like warm stones.
|(content)let's sit and watch it.
|(sleepy)my legs are done for today.
|(happy)orange sky, purple sky, both.
|(content)today was a good one.
|the moon's peeking out.
|(sleepy)i could curl up right here.
|(happy)golden hour. everything's pretty.
|the birds are going home.
|(content)evening is when the hollow sighs.
|(curious)what was your favourite part of today?
|(sleepy)i'm turning into a loaf.
|(happy)look at the clouds. they're pink!
|the air's getting cooler.
|(content)quiet time.
|(sleepy)i'm not tired. i'm resting my eyes.
|(happy)hello, first star.
|the day's tucking itself in.
`},
tod_night: { min: 30, lines: `
|(sleepy)it's night now. the stars are out.
|(content)the hollow at night is my favourite.
|(sleepy)*yawn* time for sleepy things.
|(happy)look how many stars!
|the fireflies are the brightest now.
|(sleepy)the moon says it's bedtime.
|(content)night is so quiet.
|(curious)do you think the stars are sleepy too?
|(sleepy)i'm going to find a soft spot.
|the crickets are singing.
|(content)goodnight, sky. goodnight, moss.
|(sleepy)my eyes are getting heavy.
|(happy)night time! secret time!
|everything's blue and silver.
|(sleepy)*stretch* *yawn*
|(curious)what's the moon thinking about?
|(content)the dark is soft here.
|(sleepy)i'll just lie down for a second.
|night smells like cool grass.
|(happy)the stars are twinkling at us.
|(sleepy)sleepy sleepy sleepy.
|(content)let's whisper.
|the hollow is asleep. almost.
|(sleepy)sweet dreams, everyone.
|(curious)can you see the shooting star? no? me neither.
|(content)i like being awake when it's dark. a little.
|(sleepy)the moon is my night light.
|(happy)night time is cosy time.
|(sleepy)i'll dream about today.
|it's late. but nice late.
`},
}};
