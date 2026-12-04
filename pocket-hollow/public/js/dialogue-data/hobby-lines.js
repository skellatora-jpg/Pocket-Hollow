// World phase W2: hobbies at the easel, oven, music corner, desk, sewing table and kite post; gazing at
// pretty things; residents moving in. {itemName} = the painting / recipe / writing / accessory / resident,
// {otherCharacter} = the friend she's sewing for.
export default { groups: {
hobby_paint_start: { min: 20, lines: `
|(happy)a fresh canvas! what shall i paint today?
|(curious)hmm. i think today wants to be painted pink.
|(playful)brushes ready, tongue out for concentrating.
|(content)painting time. shh, the colours are thinking.
|(excited)i have an idea! a big one! a medium one. a good one.
|(curious)what if i painted the sound of rain? can you paint a sound?
|(happy)i'm going to paint something for the cottage wall.
|(playful)a dab here, a splodge there.
|(content)mixing the colours is my favourite part.
|(curious)i'll paint what i see. or what i wish i saw.
|(happy)the easel and me, together again.
|(shy)don't look until it's finished, okay?
|(proud)this one's going to be my best one. i can feel it.
|(playful)i've got paint on my nose already. that means it's going well.
|(content)a little painting to remember today by.
|(curious)green and lilac. or lilac and green? important difference.
|(happy)i love the smell of paint and paper.
|(playful)watch out, art incoming!
|(content)slow strokes. happy thoughts.
|(excited)i'm painting the whole hollow! well, a corner of it.
`},
hobby_paint_good: { min: 20, lines: `
|(proud)done! "{itemName}". i think it's my best yet.
|(happy)look! it actually looks like what i meant!
|(proud)"{itemName}". sign it, frame it, hang it.
|(content)i'm really happy with this one.
|(excited)the colours went exactly where i wanted!
|(proud)practice works! look at those clouds!
|(happy)it's for you. well, for the wall. for you to look at.
|(shy)is it... okay? i think it's okay. i think it's good.
|(proud)i call it "{itemName}". don't you think it suits it?
|(content)a painting is a feeling you can keep.
|(happy)even the edges are tidy this time!
|(proud)one day this'll be in a famous gallery. the cottage gallery.
|(excited)i didn't smudge anything! not one smudge!
|(happy)"{itemName}" is finished! i'm so pleased.
|(content)i got the light just right.
|(proud)i'm getting the hang of this painting thing.
|(happy)look how the colours sing together.
|(shy)i think this might be the nicest thing i've made.
|(playful)masterpiece alert! masterpiece alert!
|(content)there. now the afternoon is in a frame.
`},
hobby_paint_wobbly: { min: 20, lines: `
|(playful)ta-da! it's "{itemName}". it's... abstract. on purpose.
|(shy)it's a bit wobbly. the brush had other ideas.
|(content)it doesn't look like the thing, but it feels like the thing.
|(playful)the tree is purple because i say so.
|(curious)is that a cloud or a sheep? ...yes.
|(happy)i made a mess and it's beautiful.
|(shy)don't laugh! okay, you can laugh a little.
|(playful)i call it "{itemName}". it took courage.
|(content)every painter starts somewhere. i'm starting here.
|(curious)the paint dripped. now it's raining in the picture. lucky.
|(playful)modern art! very modern. very art.
|(happy)i'll get better. this one's still special though.
|(shy)it's wonky, but it's mine.
|(playful)the moon has three eyes. that's a creative choice.
|(content)the colours are happy even if the shapes are confused.
|(curious)maybe if you tilt your head?
|(playful)i painted it upside down. on purpose. mostly.
|(happy)my first try! well, my fourth. but who's counting.
|(shy)can we hang it somewhere... cozy? and dim?
|(playful)it's a portrait of you. no? a portrait of a feeling then.
`},
hobby_bake_start: { min: 20, lines: `
|(excited)i'm baking {itemName}! nobody touch the oven.
|(happy)apron on. flour everywhere already. perfect.
|(curious)the recipe says "a pinch". how big is a pinch?
|(playful){itemName}, coming right up! eventually!
|(content)baking is just patience that smells nice.
|(happy)i'm making {itemName} for everyone.
|(curious)does {itemName} need sprinkles? everything needs sprinkles.
|(proud)i've been practising my {itemName}.
|(playful)stir, stir, stir, sneak a taste, stir.
|(content)the oven's warm. the kitchen's warm. i'm warm.
|(excited)i can't wait to see how it comes out!
|(curious)twenty minutes. or until it smells golden. which is first?
|(happy)baking day! the best kind of day.
|(playful)if it goes wrong, it's a new recipe. that's how inventions happen.
|(content)a little butter, a little sugar, a little love.
|(curious)why do recipes always need exactly one egg more than i have?
|(happy)i'm going to watch it through the little window the whole time.
|(playful)hello, oven. please be kind to my {itemName}.
|(proud)nobody bakes {itemName} like me. probably.
|(content)the timer's ticking. time for a little dance.
`},
hobby_bake_perfect: { min: 20, lines: `
|(proud)perfect {itemName}! golden all over!
|(happy)look at it! it's exactly like the picture!
|(excited)it smells amazing! come quick before it's gone!
|(proud)not a single burnt corner. i'm a baker now.
|(content)warm {itemName}. the best thing in the world.
|(happy)it rose! it actually rose!
|(proud)fluffy inside, crispy outside. textbook.
|(excited)ta-da! fresh {itemName}!
|(content)this is the one. this is the perfect one.
|(happy)i'm going to share it with everyone. well, almost everyone. everyone.
|(proud)the oven and i are a team now.
|(happy)it's so pretty i don't want to eat it. i'll eat it.
|(content)golden brown, just like the sunset.
|(excited)perfect! perfect perfect perfect!
|(proud)practice makes {itemName}.
|(happy)smell that! that's the smell of success. and cinnamon.
|(content)a perfect bake makes the whole house happy.
|(proud)i didn't even need to check the recipe twice.
|(happy)eat it while it's warm! that's the rule.
|(excited)this might be my best {itemName} ever!
`},
hobby_bake_creative: { min: 20, lines: `
|(playful)it's {itemName}! with... extras. creative extras.
|(happy)i added sprinkles. and then more sprinkles. and then one more.
|(curious)it's a new shape. i'm calling it a "surprise shape".
|(playful)the recipe was more like a suggestion.
|(excited)it's rainbow! {itemName} isn't supposed to be rainbow! it is now!
|(happy)i put jam in it. and a little jam on top. and some jam on me.
|(playful)it came out sort of... starry? i love it.
|(curious)it tastes like {itemName} and a little bit like adventure.
|(proud)nobody's ever made {itemName} like this before. nobody.
|(playful)creative baking! the best kind of baking!
|(happy)it's lumpy in a fun way.
|(curious)i don't know what happened, but i like it.
|(playful)it's a {itemName} that dreams of being a cake.
|(happy)i drew a smiley face on it with icing.
|(playful)extra crunchy. extra sparkly. extra everything.
|(curious)is it supposed to wobble? well, it wobbles now.
|(happy)this one's got personality!
|(playful)i call it {itemName} deluxe. very deluxe.
|(content)not what i planned, but maybe better.
|(excited)taste it! taste the creativity!
`},
hobby_bake_burnt: { min: 20, lines: `
|(shy)oh. it's a little... toasty.
|(playful)it's not burnt, it's extra crispy.
|(sad)i looked away for one second!
|(shy)the {itemName} is... crunchy. very crunchy.
|(playful)smoky flavour! fancy restaurants do that!
|(sad)oh no. it's the colour of my boots.
|(content)well. the inside's fine. probably.
|(playful)i'll scrape off the black bits. there. art.
|(shy)can we pretend that didn't happen?
|(playful)the oven was very enthusiastic today.
|(sad)i got distracted watching a butterfly.
|(content)next time. next time it'll be golden.
|(playful)it's a "well-done" {itemName}.
|(shy)the smoke alarm is a frog. the frog is croaking. sorry, frog.
|(playful)it's charcoal art! you can draw with it!
|(sad)i was so close!
|(content)even burnt baking smells a bit nice.
|(playful)crispy, crunchy, mysterious.
|(shy)i'll eat it. i'll eat it so nobody else has to.
|(content)every baker burns one. that's the rule. this was mine.
`},
hobby_music_start: { min: 20, lines: `
|(happy)practice time! do-re-mi-fa-so-something.
|(playful)la la laaa. warming up my fingers.
|(curious)i'm learning a new tune. it's hard. it's nice.
|(content)a little music to fill the afternoon.
|(excited)i'm going to practise until i'm amazing!
|(shy)if i play a wrong note, pretend you didn't hear.
|(playful)drum, lute, xylophone. which one loves me today?
|(happy)music corner, here i come!
|(content)ten minutes of practice. or an hour. depends how fun it is.
|(curious)i think this song is about rain. it sounds like rain.
|(playful)ready for my first concert. in about a hundred practices.
|(happy)my fingers remember more than yesterday.
|(content)plink. plonk. plink. i'm getting there.
|(proud)i almost know this song by heart now.
|(curious)what if i make up my own tune?
|(playful)a song for the hollow! one, two, three...
|(happy)music makes everything feel bigger and smaller at the same time.
|(shy)i'm not very good yet. but i like it.
|(content)practising. very serious. very fun.
|(excited)tap tap tap, here comes the rhythm!
`},
hobby_music_end: { min: 20, lines: `
|(proud)i only got three notes wrong that time!
|(happy)that one sounded like a real song!
|(content)my fingers are tired but my heart's humming.
|(proud)i'm definitely getting better.
|(playful)encore? no? i'll encore myself later.
|(happy)did you hear the end bit? that was the good bit.
|(content)a lovely practice.
|(shy)that wasn't perfect, but it was nice.
|(proud)practice is working!
|(curious)i think the frogs were humming along.
|(playful)one day i'll play this at a concert. for you.
|(happy)the music's still floating around in my head.
|(content)i'll practise again tomorrow.
|(proud)the tricky part! i did the tricky part!
|(playful)i'm basically a famous musician now. famous in this corner.
|(happy)music and you and the hollow. very good afternoon.
|(content)that's enough for today. the instruments need a rest too.
|(curious)maybe i'll learn the lute next. or all of them.
|(proud)that one was for you. did you notice?
|(happy)la la la. still singing it.
`},
hobby_concert: { min: 20, lines: `
|(excited)welcome to our concert! please find a cushion!
|(happy)we've been practising for days. this is for you!
|(shy)i'm a little nervous. okay. here we go.
|(proud)ladies, gentlemen, frogs and mushrooms!
|(playful)this first song is called "a very good day".
|(happy)everybody clap along!
|(excited)it's concert time in the hollow!
|(content)we're going to play the song we wrote together.
|(proud)we practised so much. listen!
|(happy)the best audience in the world. that's you.
|(playful)if we play a wrong note, that's jazz.
|(shy)thank you for coming. it means a lot.
|(excited)one, two, one two three four!
|(happy)this one's for you, {playerName}!
|(content)music is better when you share it.
|(proud)no wrong notes tonight. we promise. we hope.
|(playful)concert rules: dancing allowed, sitting allowed, napping not allowed.
|(happy)thank you, thank you! you're too kind!
|(excited)the hollow orchestra! first performance!
|(content)take a deep breath, everyone. here we go.
`},
hobby_write_start: { min: 20, lines: `
|(curious)i've got a poem in my head. i need to let it out.
|(content)a little writing time. just me and the page.
|(happy)i'm writing a story! it has a frog in it. it always has a frog.
|(shy)don't read over my shoulder. not yet.
|(playful)clackety clack! that's the sound of genius.
|(curious)what rhymes with "mushroom"? "plush room"? hmm.
|(content)words are like little pebbles. you have to pick the right ones.
|(happy)i'm writing about today.
|(curious)once upon a time... no. once upon a teacup. yes.
|(playful)my pen's got ideas of its own today.
|(content)quiet time. writing time.
|(happy)i'm going to write a poem for the hollow.
|(curious)maybe a story about the cloud island.
|(shy)i'm not a real writer. i just like it.
|(playful)chapter one: the snack that got away.
|(content)the desk is cozy. the ink is blue. the words are coming.
|(happy)writing makes the inside of my head tidy.
|(curious)i wonder what this story wants to be.
|(playful)dear diary... no, dear poem.
|(content)let's see where the words go.
`},
hobby_write_done: { min: 20, lines: `
|(proud)finished! it's called "{itemName}".
|(shy)i wrote something. it's called "{itemName}". you can read it if you want.
|(happy)"{itemName}"! it's done! i'm a writer!
|(content)i put "{itemName}" in the writings book.
|(proud)i think "{itemName}" is my best one.
|(playful)"{itemName}". a masterpiece in very few words.
|(curious)i don't know if "{itemName}" makes sense. it makes feelings.
|(happy)done! my hand's tired but my heart's happy.
|(shy)it's a bit silly. but it's mine.
|(proud)every word in "{itemName}" is exactly where it wants to be.
|(content)there. now it's written down forever.
|(happy)read it out loud! no, i'm too shy. okay, read it quietly.
|(playful)"{itemName}" — coming soon to the cottage bookshelf.
|(curious)i wonder if the frogs would like "{itemName}".
|(proud)the ending surprised even me.
|(happy)i wrote it for you. well, for everyone. mostly you.
|(content)writing things down makes them last longer.
|(playful)the end! ...or is it?
|(shy)please be gentle. it's my little poem baby.
|(happy)another one for the book!
`},
hobby_sew_start: { min: 20, lines: `
|(happy)i'm going to sew something for {otherCharacter}! shh, it's a surprise.
|(curious)what colour would {otherCharacter} like? hmm.
|(content)needle, thread, a bit of ribbon. let's begin.
|(playful)snip snip, stitch stitch!
|(shy)i'm making a little present for {otherCharacter}.
|(happy)sewing makes my fingers feel clever.
|(curious)a bow? a pin? something sparkly? something for {otherCharacter}.
|(playful)don't tell {otherCharacter}! it's a secret!
|(content)tiny stitches, tiny love.
|(happy)i've got the perfect fabric for this.
|(curious)measure twice, cut once. or measure once and hope.
|(playful)i'm a fashion witch now.
|(content)the sewing table's my favourite quiet spot.
|(happy){otherCharacter} is going to look so cute.
|(proud)i've been getting better at stitching.
|(curious)maybe some little stars on it.
|(playful)oops. stitched it to my sleeve. unstitching.
|(content)slow and careful. that's how you sew.
|(happy)a gift made by hand is a gift made by heart.
|(shy)i hope {otherCharacter} likes it.
`},
hobby_sew_done: { min: 20, lines: `
|(proud)finished! a {itemName} for {otherCharacter}!
|(happy){otherCharacter}! i made you a {itemName}!
|(excited)look, a {itemName}! try it on, {otherCharacter}!
|(shy)it's a {itemName}. for you, {otherCharacter}. if you want it.
|(proud)every stitch by hand. a {itemName}!
|(happy)it suits you, {otherCharacter}! i knew it would!
|(content)a {itemName}, made with love.
|(playful)fashion delivery for {otherCharacter}!
|(happy){otherCharacter} looks so cute in it!
|(proud)my best sewing yet. a {itemName}.
|(excited)it fits! it actually fits!
|(content)now {otherCharacter} has something to remember today by.
|(shy)the stitches are a bit wiggly. it's still nice, right?
|(happy)ta-da! one {itemName}, special order.
|(playful)the hollow's newest fashion: the {itemName}!
|(proud)i'm getting really good at this.
|(happy)matching! well, almost matching!
|(content)there. made for a friend.
|(excited)wear it to the next party!
|(shy)i hope you like your {itemName}, {otherCharacter}.
`},
hobby_kite: { min: 20, lines: `
|(excited)it's windy! kite time!
|(happy)up, up, up she goes!
|(playful)look at it dance! it's showing off!
|(excited)higher! it wants to go higher!
|(content)the wind's just right today.
|(happy)hold on, kite! don't fly away to the cloud island!
|(playful)i'm flying! well, the kite's flying. same thing.
|(excited)the tail's doing loops!
|(curious)if i let go, where would it go?
|(happy)the string's tugging like a happy puppy.
|(content)kites are just wishes on strings.
|(playful)whoosh! did you see that dip?
|(excited)it's almost touching the clouds!
|(happy)the wind loves my kite. i can tell.
|(proud)best kite flier in the hollow!
|(playful)kite, do a twirl! it twirled!
|(content)watching it up there makes me feel light.
|(curious)the birds are coming to look at it.
|(happy)whee! breezy days are the best days.
|(excited)run with me! no, let me run. you watch.
`},
hobby_kite_end: { min: 20, lines: `
|(content)the wind's getting sleepy. kite's coming down.
|(happy)that was the best flight ever!
|(playful)kite landing! safe and sound!
|(content)roll up the string, nice and neat.
|(happy)my arms are tired from all that pulling.
|(proud)it didn't get stuck in a single tree!
|(content)back on the post you go, little kite.
|(playful)the kite says thank you for the walk.
|(happy)my cheeks are all windy and pink.
|(content)we'll fly again next breezy day.
|(playful)it wanted to stay up longer. so did i.
|(happy)that kite really loves the sky.
|(content)wind, thank you for the flight.
|(curious)i think the kite saw the whole hollow from up there.
|(proud)perfect landing. ten out of ten.
|(happy)i'm all fizzy from kite flying.
|(playful)the kite is tired. i'm not. i could go again.
|(content)down she comes, gentle as a leaf.
|(happy)did you see it do the loop-the-loop?
|(content)that was lovely.
`},
hobby_gaze: { min: 20, lines: `
|(calm)the {itemName} is so pretty... i could look at it forever.
|(sleepy)mm. watching the {itemName}. very busy.
|(curious)every time i look at the {itemName}, i see something new.
|(content)just me and the {itemName}. quiet time.
|(calm)it's so peaceful.
|(curious)how does it do that? it's magic. it must be magic.
|(sleepy)my eyes are going all soft.
|(content)i'm not doing nothing. i'm watching. it's different.
|(calm)the blobs are going up... and down... and up...
|(happy)it's like a tiny world in there.
|(curious)i wonder if anyone lives inside.
|(content)this is my thinking spot.
|(calm)shh. it's doing the pretty part.
|(sleepy)i'll just watch it a little longer...
|(happy)the {itemName} makes me feel cozy inside.
|(curious)if i stare long enough, maybe it'll stare back.
|(content)little things are the best things.
|(calm)it's like listening, but with eyes.
|(happy)i love the {itemName}. thank you for it.
|(sleepy)mesmerising... mm...
`},
hobby_resident: { min: 20, lines: `
|(excited)a {itemName} moved in! we have a new neighbour!
|(happy)look, look! a {itemName}! it's living here now!
|(curious)hello, little {itemName}. welcome home.
|(excited)the {itemName} chose us! out of everywhere!
|(content)a {itemName}. i think it likes it here.
|(happy)i'm going to bring it snacks every day.
|(shy)hi... i hope you like your new bed.
|(excited)a new friend! a small one!
|(curious)is it staying for good? i hope it's staying for good.
|(happy)the {itemName} is so tiny and so perfect.
|(playful)rule one of the hollow: everyone gets a cozy bed.
|(content)it's already napping. it feels safe here.
|(excited)i'll make it a little name tag!
|(happy)welcome to the hollow, {itemName}!
|(curious)what does it like to eat? i'll try everything.
|(content)the hollow just got a little bit fuller.
|(happy)i'm going to tell everyone!
|(shy)can i pat it? maybe tomorrow, when it knows me.
|(playful)it has the best name. it suits it perfectly.
|(excited)neighbours! we have neighbours!
`},
}};
