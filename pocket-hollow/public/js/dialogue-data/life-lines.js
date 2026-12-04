// World phase W3: idle life — chores, routines, mail, daydreams, collecting, group activities.
// {itemName} = the thing found / wished for / number of letters.
export default { groups: {
chore_water: { min: 20, lines: `
|(content)a little drink for the garden.
|(happy)there you go, little sprouts. grow big.
|(content)nobody asked me to. i just like it.
|(curious)do plants say thank you? i think they wiggle.
|(happy)splish splash, vegetables.
|(content)the soil was thirsty. i could tell.
|(playful)i'm the rain today.
|(proud)look how much they've grown since yesterday.
|(content)watering is a good quiet job.
|(shy)i talk to them a bit while i water. don't tell.
|(happy)drink up! there's plenty.
|(curious)i wonder what they dream about down there.
|(content)a bit for you, and a bit for you.
|(playful)don't drink it all at once.
|(happy)they smell all green and happy now.
|(sleepy)watering, then a nap. that's the plan.
|(content)the garden and me have an understanding.
|(proud)best-watered plot in the whole hollow.
|(curious)is that a new leaf? it is! hello!
|(happy)grow, grow, grow. nice and slow. well, a bit faster.
`},
chore_sweep: { min: 20, lines: `
|(content)a little sweep never hurt anybody.
|(happy)swish, swish. all tidy.
|(content)i like the moss when it's neat.
|(playful)dust bunnies, be gone! not real bunnies. they can stay.
|(proud)look at that. spotless. well, mossless. no, mossful. tidy.
|(content)sweeping helps me think.
|(curious)where does all this dust come from anyway?
|(happy)tidy hollow, tidy mind.
|(shy)i don't mind doing it. really.
|(content)one more corner and then tea.
|(playful)i'm a sweeping machine. swoosh.
|(sleepy)sweep... sweep... yawn... sweep.
|(content)the leaves go over there, with their friends.
|(happy)there. now everyone can roll about on it.
|(proud)nobody sweeps quite like i do.
|(curious)is it still sweeping if it's moss? i'm calling it sweeping.
|(content)a clean floor is a kind of present.
|(happy)ta-da! fresh as a morning.
|(playful)i swept a pebble into a better spot. it looks happier.
|(content)there. that's better.
`},
chore_tidy: { min: 20, lines: `
|(content)right. everything into a nice pile.
|(happy)tidy-up time! all the things together.
|(curious)who left all these lying about? hmm?
|(content)things are happier when they're with other things.
|(proud)i'm making a very organised pile.
|(playful)pile, pile, lovely pile.
|(content)a place for everything, and everything in the pile.
|(shy)i hope nobody minds. it was getting a bit messy.
|(happy)stack, stack, stack.
|(curious)what is this one? never mind. pile.
|(content)tidying is like a puzzle, but cosier.
|(playful)this one goes on top. it's the crown of the pile.
|(proud)look how neat. you could put it in a book.
|(happy)all gathered up! like a family.
|(content)now everyone can find everything.
|(sleepy)one more thing... then the pile is done... then sleep.
|(curious)should the round things go together? yes. round club.
|(happy)ahh. that's satisfying.
|(content)a tidy hollow is a happy hollow.
|(playful)if you need anything, it's in the pile. probably.
`},
chore_sock: { min: 20, lines: `
|(playful)oops. was that my sock?
|(curious)hm? oh, a sock. how did that get there?
|(playful)i'll pick it up later. probably.
|(happy)socks like to go on adventures.
|(shy)that's... not mine. okay it's mine.
|(playful)it's not messy, it's decorating.
|(content)i always lose one. never two. funny that.
|(curious)where's the other one? it'll turn up.
|(playful)a sock in the wild! leave it, it's happy there.
|(happy)i think it looks nice on the moss.
|(sleepy)sock off... much comfier.
|(playful)if you find a sock, it's probably mine.
|(content)every hollow needs a sock or two.
|(curious)do socks dream of feet?
|(playful)i'll start a sock collection. on the floor.
|(happy)free sock! for anyone! (it's a bit used.)
|(shy)please don't tell the tidy ones.
|(playful)it's a trail, so i can find my way back.
|(content)stripy sock, lying down for a rest.
|(playful)whoopsie-daisy, there goes another one.
`},
routine_stretch: { min: 20, lines: `
|(happy)morning stretches! arms up, everyone!
|(sleepy)stretch... and yawn... and stretch...
|(content)reach for the sky, then touch your toes. or knees.
|(playful)and a little hop! hop!
|(happy)good morning, arms. good morning, legs.
|(sleepy)i'm awake. mostly. stretching helps.
|(content)a big stretch to start a good day.
|(playful)stretch like a cat! mrrrow.
|(happy)ooh, that's the good kind of creak.
|(content)breathe in the morning, breathe out the sleepy.
|(curious)why does stretching feel so nice? nobody knows.
|(happy)up, up, up! and wiggle!
|(sleepy)five more minutes... of stretching.
|(proud)i can almost touch my boots today.
|(playful)stretch-off! who can reach highest?
|(content)morning sun and a long stretch. perfect.
|(happy)every morning, same stretches, still good.
|(shy)i do the stretches a bit quietly. but i do them.
|(content)and relax. ready for the day.
|(happy)ahh! now i'm a whole witch again.
`},
routine_tea: { min: 20, lines: `
|(happy)tea time! everyone sit down.
|(content)the afternoon is for tea. that's the rule.
|(happy)i'll pour. who wants milk?
|(curious)is it too early for a biscuit? it's never too early.
|(content)a cup of tea and good company.
|(playful)pinkies out, everyone. very fancy.
|(happy)tea break! the best break.
|(sleepy)warm tea... sleepy afternoon... lovely.
|(content)let's sit and talk about nothing much.
|(happy)i made it extra warm today.
|(curious)what kind of tea are we having? the kind with steam!
|(content)a little pause in the middle of the day.
|(playful)whoever spills first does the washing up.
|(happy)i saved the best cups for us.
|(shy)can i sit next to you?
|(content)ahh. tea makes everything softer.
|(proud)my tea is the best tea. just saying.
|(happy)come on, the pot's full!
|(content)sip, chat, sip. that's the whole plan.
|(playful)one lump or two? or eleven?
`},
routine_story_start: { min: 20, lines: `
|(content)everyone comfy? it's story time.
|(happy)gather round, i've got a good one tonight.
|(content)shh, shh. listen.
|(playful)this one's a little bit spooky. no it's not. it's cozy.
|(happy)story by the fire! the best kind.
|(content)close your eyes if you like. i'll do the voices.
|(sleepy)a sleepy story for sleepy people.
|(proud)i've been saving this story all day.
|(curious)have i told you this one? good, it's new.
|(content)pull your blanket up. here we go.
|(happy)once upon a time... no wait, sit down first.
|(content)the fire's crackling. perfect for a story.
|(playful)there's a twist. you'll never guess it.
|(shy)i'm not very good at stories but i'll try.
|(content)this one my grandmother told me. or i dreamed it.
|(happy)tonight's story has a happy ending, i promise.
|(sleepy)let's have a story before bed.
|(content)ahem. story time begins... now.
|(playful)everybody say "ooooh" at the good bits.
|(happy)okay, okay, listen!
`},
routine_story_end: { min: 20, lines: `
|(love)that was lovely.
|(happy)tell it again tomorrow!
|(sleepy)now i'm all sleepy. perfect story.
|(content)i liked the bit with the friend.
|(love)i think i might cry a little. happy crying.
|(curious)was it a true story?
|(happy)best story yet!
|(content)mmm. that's going in my dreams tonight.
|(playful)i guessed the ending! well, nearly.
|(love)i like that we were all here for it.
|(sleepy)goodnight, story.
|(happy)clap clap clap!
|(content)stories by the fire are the best thing.
|(shy)can i tell one next time?
|(love)that was really nice. thank you.
|(happy)more! more! ...okay, tomorrow.
|(content)the fire liked it too, i think.
|(curious)what happened after the end?
|(sleepy)my eyes are closing... in a good way.
|(love)i'm glad i have all of you.
`},
mail_check: { min: 20, lines: `
|(excited)mail! there's {itemName}!
|(happy)i checked the mailbox. we've got {itemName}.
|(curious)ooh, {itemName} in the mailbox today.
|(happy)letters! {itemName}! come and look!
|(excited)the postbox had {itemName} in it!
|(content)morning mail: {itemName}.
|(happy)somebody wrote to us! {itemName}!
|(curious){itemName}... i wonder who from?
|(excited)you've got mail! {itemName}!
|(happy)i love mail days. {itemName} this morning.
|(content)i fetched the post. {itemName}.
|(playful)special delivery! {itemName}, from me, the postwitch.
|(happy){itemName} in the mailbox. lovely.
|(curious)there's {itemName}. it smells like ink and friends.
|(excited)eee, {itemName}! open it, open it!
|(content){itemName} came today. i put it by the 📮.
|(happy)mail, mail, wonderful mail. {itemName}!
|(shy)one of them might be from me. maybe.
|(playful)the mailbox was full of {itemName}. well, a bit full.
|(happy)good morning! and {itemName}!
`},
daydream_granted: { min: 20, lines: `
|(love)a {itemName}! i was just thinking about one!
|(excited)how did you know?! a {itemName}!
|(love)you read my mind. a real {itemName}.
|(happy)my daydream came true!
|(excited)it's the {itemName} from my head! it's real!
|(love)i wished for a {itemName} and here it is.
|(happy)are you magic? you're magic.
|(shy)i didn't even say anything... thank you.
|(excited){itemName}! {itemName}! it's exactly right!
|(love)this is the nicest surprise.
|(happy)i was dreaming of a {itemName} and poof!
|(curious)did i think it so hard it came out?
|(love)you always know. you always, always know.
|(excited)a {itemName}! my wish!
|(happy)hooray! the daydream worked!
|(love)thank you. i'll remember this.
|(playful)next i'm going to daydream about a castle.
|(happy)it's even better than the one in my head.
|(love)best day. a real {itemName}.
|(shy)that's... exactly what i wanted. hehe.
`},
collect_find: { min: 20, lines: `
|(excited)ooh! {itemName}! for my collection!
|(happy)found one! {itemName}!
|(curious)what's this? {itemName}! perfect.
|(proud){itemName}. a fine addition.
|(excited)look, look! {itemName}!
|(content){itemName}. going in the scrapbook.
|(happy)my collection grows! {itemName}!
|(curious){itemName}... i don't have this one yet.
|(proud)another one for the collection. {itemName}.
|(excited){itemName}! today's lucky find!
|(happy)i always keep an eye out. and look: {itemName}.
|(content)carefully, carefully... {itemName}. got it.
|(playful)finders keepers! {itemName}!
|(happy){itemName}! the collection says thank you.
|(shy)i know it's just {itemName}. but i love it.
|(excited)eee! {itemName}! so pretty!
|(curious)a {itemName}? that's a good one.
|(proud)nobody has a collection like mine.
|(happy){itemName}, you're coming home with me.
|(content)a little treasure. {itemName}.
`},
group_picnic: { min: 20, lines: `
|(happy)picnic! everybody, picnic!
|(excited)i brought the blanket! somebody bring sandwiches!
|(content)what a day for a picnic.
|(happy)let's eat outside today.
|(playful)first one to the blanket gets the best strawberry.
|(content)sun, sandwiches, friends. perfect.
|(happy)picnic time! i've been waiting all morning.
|(curious)do ants come to picnics here? small ones?
|(happy)spread out the blanket! here's good.
|(excited)picnic! picnic! picnic!
|(content)let's just sit and nibble and look at clouds.
|(playful)i made the sandwiches. don't ask what's in them.
|(happy)a picnic just because. the best reason.
|(content)tea's in the pot, strawberries in the bowl.
|(shy)can i sit at the corner of the blanket?
|(happy)everyone come! there's plenty!
|(proud)i picked the spot. it's the best spot.
|(playful)no work, just picnic. that's the rule.
|(content)a little picnic makes a big day.
|(happy)come on, the strawberries won't eat themselves!
`},
group_campfire: { min: 20, lines: `
|(happy)campfire! everyone gather round!
|(content)crackle crackle. ahh, cozy.
|(excited)who brought marshmallows?!
|(content)nothing better than a fire at night.
|(happy)let's sit by the fire and tell stories.
|(playful)don't sit too close, your eyebrows!
|(content)watch the sparks go up. like little stars going home.
|(happy)warm toes, warm hearts.
|(sleepy)the fire's making me sleepy. in a nice way.
|(curious)what shapes do you see in the flames?
|(happy)fire's lit! come and get warm.
|(content)i love how the dark feels softer near a fire.
|(playful)campfire song! no, too shy. maybe later.
|(happy)scoot in, there's room for everyone.
|(content)a fire, the stars, and all of us.
|(shy)can i sit next to you? it's warmer.
|(happy)campfire night! best night.
|(content)listen to it pop. it's talking.
|(excited)sticks for marshmallows! everyone get a stick!
|(content)let's stay up a little bit later tonight.
`},
group_marshmallow: { min: 20, lines: `
|(excited)my marshmallow's golden! perfectly golden!
|(playful)mine caught fire. it's crispy now. on purpose.
|(happy)toasty marshmallow! mmm!
|(proud)look at this one. a masterpiece.
|(playful)i like them burnt. black on the outside, gooey inside.
|(happy)it's all melty and stretchy!
|(content)slowly, slowly... perfect.
|(excited)two marshmallows at once! double toast!
|(playful)whoops, it fell in. goodbye, little friend.
|(happy)sticky fingers, happy tummy.
|(shy)can you help me toast mine? i always burn it.
|(content)the best part is waiting for it to cool.
|(playful)marshmallow moustache! look!
|(happy)one more? one more.
|(curious)why do they puff up? are they excited too?
|(excited)gooey! so gooey!
|(content)marshmallows and fire. a perfect pair.
|(playful)this one looks like a cloud. a toasted cloud.
|(happy)share? okay. half for you.
|(proud)i've got the knack now. golden every time.
`},
group_conga: { min: 20, lines: `
|(playful)conga line! everybody follow me!
|(excited)da-da-da-da-da-da-da HEY!
|(happy)hands on shoulders! here we go!
|(playful)conga! conga! round the hollow!
|(excited)follow the leader! that's me!
|(happy)one, two, three, kick!
|(playful)no one gets left behind in the conga line!
|(excited)let's go round the whole island!
|(happy)wiggle, wiggle, step!
|(playful)conga time! the best time!
|(excited)join in! everybody join in!
|(happy)this is the silliest thing and i love it.
|(playful)left, right, left, wiggle!
|(excited)longest conga line ever!
|(happy)da-da-da-da-da-da-da... whee!
|(playful)i don't know where we're going but we're going together!
|(shy)i'll go at the back. it's still fun at the back.
|(excited)faster! no, slower! no, faster!
|(happy)conga line, conga line, all in a row!
|(playful)follow me! i know a shortcut! i don't!
`},
group_napile: { min: 20, lines: `
|(sleepy)rainy day... nap pile?
|(content)everyone squish in. it's warmer together.
|(sleepy)listen to the rain. so sleepy.
|(happy)nap pile! the cosiest pile!
|(sleepy)wake me when the rain stops. or don't.
|(content)a rainy day is a nap day.
|(sleepy)scoot over... mm, that's nice.
|(shy)can i be in the middle? it's warmest.
|(sleepy)pitter patter... zzz...
|(content)we're like a pile of puppies.
|(sleepy)five minutes. maybe fifty.
|(happy)best way to spend a rainy day.
|(sleepy)your shoulder is a good pillow.
|(content)rain outside, cozy in here.
|(sleepy)nobody move... too comfy...
|(playful)no snoring! okay, a little snoring.
|(sleepy)the rain is singing a lullaby.
|(content)all of us, together, sleeping. perfect.
|(sleepy)night night, rain.
|(happy)nap pile is my favourite kind of pile.
`},
cozy_level: { min: 20, lines: `
|(happy)it feels so cozy here now.
|(love)our hollow is getting lovelier every day.
|(excited)did you feel that? the whole place got cozier!
|(content)i love it here. more than yesterday, even.
|(happy)look at our little home. look at it!
|(proud)we made this. all of us.
|(love)this is the coziest place in the whole sky.
|(content)everything feels warm and right.
|(happy)hooray for cozy!
|(excited)it's like a big hug, but a place.
|(content)i could live here forever. oh wait. i do.
|(happy)thank you for making it so nice.
|(love)home sweet hollow.
|(proud)even the moss looks proud of itself.
|(curious)what shall we add next? something soft?
|(happy)it keeps getting better.
|(content)a cozy hollow for cozy friends.
|(excited)level up! for the whole island!
|(shy)i think this is my favourite place ever.
|(happy)cozier and cozier. mmm.
`},
room_greenhouse: { min: 20, lines: `
|(content)hello, little plants. did you sleep well?
|(happy)the silver-leaf is growing so fast!
|(content)it's warm and green in here. my favourite.
|(curious)a new bud! right there! look!
|(happy)every pot has a name. that's Fern. that's also Fern.
|(content)i come here when i need to feel calm.
|(love)my greenhouse. i still can't believe it.
|(happy)water for you, and you, and you.
|(content)listen. you can almost hear them growing.
|(curious)i wonder what the silver seed will become.
|(happy)the glass makes the sunlight all soft.
|(content)a little dirt under my nails. a good day.
|(proud)best greenhouse in the sky.
|(happy)i'm going to grow flowers for everyone's hats.
|(content)it smells like rain and leaves in here.
|(love)thank you for helping me make this.
|(sleepy)i might nap among the ferns.
|(playful)the tomatoes are plotting something. i can tell.
|(happy)good morning, garden!
|(content)growing things is a kind of patience.
`},
room_lab: { min: 20, lines: `
|(excited)experiment number forty-two! or forty-three?
|(curious)if i mix this with that... hmm.
|(happy)my lab! bubbling as usual.
|(playful)stand back! no, it's fine. come closer.
|(proud)i made a potion that smells like birthday cake.
|(curious)why is this one fizzing? i didn't tell it to.
|(happy)glass tubes, cinnamon, lightning. perfect.
|(content)i do my best thinking in here.
|(playful)that puff of smoke was on purpose. mostly.
|(excited)eureka! ...no, wait. not yet.
|(happy)a pinch of stardust, a splash of dew.
|(curious)what if lemonade, but purple?
|(proud)nobody has a lab like mine.
|(content)the green bottle is just lemonade. i promise.
|(happy)bloop. bloop. bloop. lovely.
|(playful)my eyebrows are fine. they grew back.
|(love)i'm so glad i have this place.
|(excited)i've almost figured it out! almost!
|(content)notes, notes, more notes.
|(happy)science and magic, best friends.
`},
room_starloft: { min: 20, lines: `
|(content)my star is up there. right through the round window.
|(happy)the star loft is so quiet. i love it.
|(curious)is that a new star? i'll write it down.
|(content)i keep a map of the whole sky in here.
|(love)you can see my old star from here. and it can see me.
|(sleepy)i nap under the window. stars are good night-lights.
|(happy)every night, a different sky.
|(content)the dome hums a little at night. like it's dreaming.
|(curious)i wonder what the stars call us.
|(proud)i named three new ones this week.
|(content)this is my thinking place.
|(happy)come up sometime. i'll show you the moon's best side.
|(shy)i talk to the stars a bit. they're good listeners.
|(love)a little window, a big sky. perfect.
|(content)counting stars. one... two... many.
|(happy)the star loft smells like cold air and cocoa.
|(curious)if i wish on my star, does it count double?
|(content)the sky is never the same twice.
|(love)thank you for giving me a place under the stars.
|(sleepy)stars and blankets. goodnight soon.
`},
visitor_hello: { min: 20, lines: `
|(excited)a visitor! hello, {otherCharacter}!
|(curious)who's that? {otherCharacter}? welcome!
|(happy)ooh, {otherCharacter} came to see us!
|(shy)h-hello, {otherCharacter}. nice hat.
|(excited)company! {otherCharacter}, come in, come in!
|(happy)welcome to the hollow, {otherCharacter}!
|(curious){otherCharacter}! where did you come from?
|(excited)everyone! {otherCharacter} is here!
|(happy)hello hello! we don't get many visitors.
|(shy)i'll just... wave from here. hi, {otherCharacter}.
|(curious)is that {otherCharacter}? i've heard about you!
|(happy)a guest! should i put the kettle on?
|(excited){otherCharacter}! did you bring anything? sorry. hello first.
|(content)welcome, {otherCharacter}. make yourself cozy.
|(playful)halt! who goes there? oh, {otherCharacter}. come in!
|(happy)hi {otherCharacter}! mind the moss, it's squishy.
|(curious)ooh, a visitor. what's your favourite colour, {otherCharacter}?
|(excited)a real traveller! from far away!
|(happy)hello, {otherCharacter}! you picked a lovely day.
|(shy)welcome... i like your boots, {otherCharacter}.
`},
visitor_again: { min: 20, lines: `
|(excited){otherCharacter}'s back! hooray!
|(happy)welcome back, {otherCharacter}! we missed you.
|(curious){otherCharacter}! how was your trip?
|(happy)oh good, {otherCharacter} again!
|(excited)it's {otherCharacter}! i knew you'd come back!
|(content)hello again, {otherCharacter}. your spot's still here.
|(playful){otherCharacter}! you owe me a story!
|(happy)look who's back! {otherCharacter}!
|(excited)again again! hello {otherCharacter}!
|(shy)hi again, {otherCharacter}. i saved you a biscuit.
|(happy)the hollow's favourite visitor! {otherCharacter}!
|(curious)what did you bring this time, {otherCharacter}?
|(content){otherCharacter}. it's good to see you.
|(happy)i was just thinking about you, {otherCharacter}!
|(excited)yay! {otherCharacter} came back!
|(playful){otherCharacter}! did you get lost on purpose?
|(happy)back so soon? not that i'm complaining!
|(content)welcome home. well, our home. you know what i mean.
|(excited)hi hi hi, {otherCharacter}!
|(love)i'm so glad you came back, {otherCharacter}.
`},
visitor_chat: { min: 20, lines: `
|(curious){otherCharacter}, what's it like where you're from?
|(happy)do you want to see my favourite spot, {otherCharacter}?
|(curious)how far away is far away, {otherCharacter}?
|(playful){otherCharacter}, can i try your hat on?
|(happy)i like having you here, {otherCharacter}.
|(curious)have you ever been to the moon, {otherCharacter}?
|(content)tell me another story, {otherCharacter}.
|(shy){otherCharacter}... do you think i could travel one day?
|(happy)you should stay for tea, {otherCharacter}!
|(curious)what's the strangest thing you've seen, {otherCharacter}?
|(playful)i bet our hollow is the coziest you've visited.
|(content)it's nice to meet new people.
|(curious)do you get lonely travelling, {otherCharacter}?
|(happy)i'm going to tell everyone you came. well, everyone's here. still.
|(playful)race you to the bridge, {otherCharacter}! no? okay.
|(curious)what do you eat on a long trip?
|(happy)thank you for visiting, {otherCharacter}. really.
|(content)you have a very kind face, {otherCharacter}.
|(curious)can you teach me something from far away?
|(happy)come again soon, okay?
`},
visitor_bye: { min: 20, lines: `
|(sad)aww, bye {otherCharacter}! come back soon!
|(happy)goodbye, {otherCharacter}! safe travels!
|(content)bye bye! thank you for visiting!
|(sad)already? okay. bye, {otherCharacter}.
|(happy)see you next time, {otherCharacter}!
|(playful)don't forget us, {otherCharacter}!
|(happy)wave wave! bye!
|(content)travel safe, {otherCharacter}.
|(sad)i'll miss you a little bit. maybe a lot.
|(happy)come back with stories!
|(excited)bye! bye! byeee!
|(shy)bye, {otherCharacter}... thank you.
|(content)the hollow will be here when you're back.
|(happy)farewell, {otherCharacter}! bring snacks next time!
|(love)you're always welcome here.
|(playful)next time stay longer! that's an order!
|(happy)bye {otherCharacter}! i'll keep your spot warm.
|(sad)nooo, don't go... okay, go. but come back.
|(content)safe skies, {otherCharacter}.
|(happy)thank you for coming!
`},
}};
