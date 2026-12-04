// Home island + star shards: spotting falling stars, fetching them for you, the bridge, visiting the cottage,
// new garden things, harvests. {itemName} = the decoration or the harvested crop.
export default { groups: {
shard_spot: { min: 25, lines: `
|(surprised)a falling star! i'll get it!
|(surprised)ooh! something shiny fell!
|(joy)a star! a real one! wait for me!
|(curious)did the sky drop something?
|(surprised)wheee, a star! mine! i mean yours!
|(joy)i saw it land! i'm going!
|(surprised)look look look! a star shard!
|(curious)it went plink. i heard it go plink.
|(happy)the sky is sharing again.
|(surprised)catch it before it twinkles away!
|(joy)i'll fetch it for you!
|(curious)is that a star or a very bright firefly?
|(surprised)eep! a star nearly bonked me!
|(happy)a little piece of the night sky!
|(joy)star! star! star!
|(curious)stars are lighter than i thought. i'll check.
|(happy)it fell right there. dibs. for you.
|(surprised)the sky dropped its earring!
|(joy)race you to it!
|(happy)a wish just fell out of the sky.
|(curious)i wonder where it came from.
|(surprised)oh! shiny thing, incoming!
|(happy)i'll be quick. stars don't wait.
|(joy)my favourite kind of weather: stars.
|(curious)ooh, it's still glowing.
|(happy)someone up there likes us.
`},
shard_give: { min: 25, lines: `
|(joy)got it! here, it's for you!
|(happy)one star, delivered.
|(proud)i caught a star! for you!
|(happy)here you go. still warm from the sky.
|(joy)ta-da! a star shard!
|(happy)i brought it straight to you.
|(proud)fastest star-catcher in the hollow.
|(happy)it tickled my hands. here!
|(love)for you. because you're my favourite.
|(joy)caught it! you can have it.
|(happy)a shiny for your collection.
|(proud)did you see me? i was so fast.
|(happy)here. careful, it's sparkly.
|(joy)one more for the jar!
|(happy)the sky gave it to me, i give it to you.
|(content)there. now it's safe.
|(joy)hehe, i love catching these.
|(happy)save it for something cozy.
|(proud)another one! i'm getting good at this.
|(happy)it hummed a little when i held it.
|(love)i'd catch a hundred for you.
|(joy)stars for my friend!
|(happy)keep it somewhere special.
|(content)phew. got there just in time.
|(happy)for the house! or for anything!
`},
bridge_open: { min: 20, lines: `
|(joy)a bridge! to a whole new place!
|(surprised)is that… a house? for us?
|(joy)let's go see! let's go see right now!
|(love)you made us a home. i don't know what to say.
|(happy)a cottage! with a chimney!
|(joy)i'm going first! no, you go first! no, together!
|(surprised)there's a door! doors are the best.
|(happy)i always wondered what was over there.
|(love)this is the nicest thing anyone's done for me.
|(joy)new island! new island!
|(happy)the bridge is so pretty. it goes boing a bit.
|(curious)can we put flowers there? can we put everything there?
|(joy)home sweet home! well, home sweet second home.
|(happy)i'll sweep the step every morning.
|(love)a house for all of us. thank you.
|(joy)i can see the windows from here!
|(happy)it smells like fresh wood and moss.
|(surprised)we have a garden now?!
|(joy)welcome home, us!
|(happy)let's make it cozy together.
|(curious)who gets the room with the round window?
`},
home_visit: { min: 25, lines: `
|(happy)home! my other favourite place.
|(content)i like the creak of the bridge.
|(happy)let's check on the garden.
|(joy)race you to the door!
|(content)ahh. the cottage feels like a hug.
|(curious)did anything grow while we were away?
|(happy)it's so peaceful over here.
|(joy)home sweet home!
|(content)i love how the windows glow.
|(happy)i'm going to sit on the step for a bit.
|(curious)i think the chimney waved at me.
|(happy)welcome to our house!
|(joy)wheee, over the bridge!
|(content)the air smells like flowers here.
|(happy)let's have tea on the porch. pretend tea.
|(curious)what should we add next?
|(happy)everything here is ours. how lovely.
|(content)i could nap here forever.
|(joy)i missed it and we were only gone a minute.
|(happy)the bridge is my favourite walk.
|(curious)can you hear the fountain? or is it my tummy?
|(happy)house check: still adorable.
|(content)this is the coziest corner of the world.
|(joy)let's go home! oh, we're here!
|(happy)hello, little house!
|(content)i feel safe here.
`},
decor_new: { min: 30, lines: `
|(joy)a {itemName}! for our garden!
|(happy)oh, the {itemName} looks perfect there.
|(surprised)ooh! is that a {itemName}?
|(happy)the garden is getting so cozy.
|(love)i love the {itemName}. i love you for the {itemName}.
|(curious)can i touch the {itemName}? gently?
|(joy)new {itemName}! best day!
|(happy)it really suits the house.
|(content)the {itemName} makes it feel like home.
|(curious)what's next to the {itemName}? more things?
|(happy)good spot. very good spot.
|(joy)i'm going to show everyone the {itemName}!
|(happy)the cottage looks happier already.
|(curious)hmm, a little to the left? no, it's perfect.
|(happy)that {itemName} is my new favourite thing.
|(content)ahh, garden goals.
|(joy)it's like a storybook garden!
|(happy)the {itemName} sparkles in the light.
|(love)you have such a cozy eye.
|(curious)does the {itemName} have a name? i'll name it.
|(happy)the birds are going to love this.
|(joy)yay! decorating day!
|(happy)we're making a real home.
|(content)i could look at the {itemName} all day.
|(happy)i'll keep the {itemName} tidy. promise.
|(curious)how did you know i wanted a {itemName}?
|(joy)our garden is the prettiest garden.
|(happy)welcome to the garden, little {itemName}.
|(content)everything's coming together.
|(happy)more! more! i mean, thank you!
`},
house_inside: { min: 20, lines: `
|(joy)ooh, it's even cozier inside!
|(happy)wipe your boots! i'm wiping mine.
|(content)it smells like wood and warm bread in here.
|(curious)which room is mine? oh, there's one room. it's everyone's.
|(happy)knock knock! it's me. i live here.
|(joy)inside! the best side!
|(content)listen. you can hear the house being quiet.
|(happy)the floor creaks in a friendly way.
|(curious)i think the house likes having visitors.
|(happy)home is where the hat hook is.
|(content)ahh. walls. a roof. a friend. perfect.
|(joy)let's make it the coziest house in the whole sky.
|(happy)i'm going to tidy something. maybe. later.
|(curious)is that a draft or is the house breathing?
|(happy)the windows make little squares of sunshine.
|(content)i could stay in here all day.
|(joy)welcome in! mind the doorframe. it's very short.
|(happy)it feels like a hug with a roof on.
|(curious)we should get more furniture. for science.
|(content)indoors smells like being looked after.
|(happy)i saved you the comfy corner.
`},
furniture_sit: { min: 25, lines: `
|(content)ahh. the {itemName} is so comfy.
|(happy)i'm sitting here now. this is my spot.
|(content)mmm. a sit is the best kind of rest.
|(happy)the {itemName} fits me just right.
|(joy)boing! it's squishy!
|(content)i'll just rest my boots for a minute.
|(happy)come sit with me! there's room.
|(curious)is it rude to fall asleep on the {itemName}? asking for me.
|(content)this is the life.
|(happy)i could read a whole book here. or half a page.
|(content)sitting is underrated.
|(joy)the {itemName}! my favourite!
|(happy)look, i'm being very still and fancy.
|(content)everything's nicer from a comfy seat.
|(curious)who sat here before me? oh, nobody. it's new!
|(happy)this {itemName} has good vibes.
|(content)ahh. my legs say thank you.
|(happy)i'm going to watch the room for a bit.
|(content)perfect for daydreaming.
|(joy)hehe. wiggle, wiggle. comfy.
|(happy)a seat with a view of my friends.
|(content)five more minutes. then maybe five more.
|(curious)do you think the {itemName} likes me back?
|(happy)i'm keeping it warm for you.
|(content)cozy level: very.
|(happy)this is where i'll sit for important thinking.
`},
bed_sleep: { min: 20, lines: `
|(sleepy)goodnight, little house…
|(sleepy)a real bed… oh, it's so soft…
|(sleepy)tuck me in? …never mind, i'm in.
|(sleepy)mm. pillow. best friend.
|(sleepy)wake me if anything sparkly happens.
|(sleepy)nighty-night, little cottage friends…
|(sleepy)this blanket is made of clouds, i'm sure of it.
|(sleepy)just resting my eyes… for a long time…
|(sleepy)i'm going to dream about this bed. while in it.
|(sleepy)shh. the house is sleepy too.
|(sleepy)zzz… snacks… zzz…
|(sleepy)i love sleeping indoors. the moon can't peek.
|(sleepy)leave the window glowing, okay?
|(sleepy)so warm. so snug. so…
|(sleepy)see you in the morning.
|(sleepy)this is the comfiest bed in the whole sky.
|(sleepy)don't let the dust bunnies bite… they're friendly…
|(sleepy)sweet dreams to you too.
|(sleepy)*snuggles into the blanket*
|(sleepy)ahh. bedtime is the best time.
|(sleepy)count the stars for me…
`},
furniture_new: { min: 20, lines: `
|(joy)a {itemName}! inside our very own house!
|(happy)the {itemName} makes the room feel finished.
|(surprised)ooh, a {itemName}! it fits perfectly.
|(happy)the cottage is getting so homey.
|(love)i love the {itemName}. i love that it's ours.
|(curious)can i try the {itemName}? just a little try?
|(content)now it really feels like we live here.
|(happy)good spot. the {itemName} looks happy there.
|(joy)new furniture day! the best kind of day!
|(curious)should we name the {itemName}? i'm calling it gerald.
|(happy)the room just got cozier by exactly one {itemName}.
|(content)a house fills up with love one thing at a time.
|(joy)look, look! a {itemName}!
|(happy)i'll dust the {itemName} every day. maybe every week.
|(curious)where did you even find a {itemName} this cute?
|(content)this room is turning into my favourite room.
|(happy)the {itemName} goes with the walls. i checked.
|(joy)i can't wait to show the others the {itemName}!
|(love)you make this house feel like home.
|(happy)welcome home, little {itemName}.
|(content)mm. it smells like new wood in here.
|(curious)what goes next to the {itemName}? more things!
`},
garden_harvest: { min: 20, lines: `
|(joy)we grew {itemName}!
|(happy)fresh {itemName} from our very own garden!
|(proud)we did that. us. with dirt and patience.
|(joy)harvest time! harvest time!
|(happy)they smell like sunshine.
|(curious)can we plant more? let's plant more.
|(happy)garden snacks are the best snacks.
|(proud)look how big they got!
|(joy)a picnic is happening. i've decided.
|(happy)thank you, little garden.
|(content)growing things is so nice.
|(joy){itemName} for everyone!
|(happy)i watered them with my mind. it worked.
|(curious)what will grow next? i hope it's a surprise.
|(happy)the garden is so generous.
|(proud)farmers! we're farmers now!
|(joy)crunchy, juicy, perfect.
|(happy)i'm saving one. maybe.
|(content)the earth gave us a present.
|(happy)homegrown! the fanciest kind.
|(joy)plant, wait, yum!
`},
}};
