// Offline intent detection: normalisation, contractions, synonyms, light stemming, typo tolerance
// (fuzzy matching), negation handling, multi-intent scoring and entity extraction.
// Pure functions: runs in the browser and in Node (check/playtest scripts).

const CONTRACTIONS = {
  "i'm": 'i am', im: 'i am', "i've": 'i have', ive: 'i have', "i'll": 'i will', "i'd": 'i would',
  "you're": 'you are', youre: 'you are', ur: 'you are', "you've": 'you have', "you'll": 'you will', "you'd": 'you would',
  u: 'you', r: 'are', ya: 'you', yu: 'you', "it's": 'it is', "that's": 'that is', thats: 'that is', "what's": 'what is', whats: 'what is',
  "how's": 'how is', hows: 'how is', "where's": 'where is', "who's": 'who is', "there's": 'there is', "let's": 'let us', lets: 'let us',
  "don't": 'do not', dont: 'do not', "doesn't": 'does not', doesnt: 'does not', "didn't": 'did not', didnt: 'did not',
  "can't": 'can not', cant: 'can not', cannot: 'can not', "won't": 'will not', wont: 'will not', "isn't": 'is not', isnt: 'is not',
  "aren't": 'are not', arent: 'are not', "wasn't": 'was not', wasnt: 'was not', "haven't": 'have not', havent: 'have not',
  "shouldn't": 'should not', "wouldn't": 'would not', "couldn't": 'could not', "ain't": 'am not', "we're": 'we are', "they're": 'they are',
  gonna: 'going to', wanna: 'want to', gotta: 'got to', kinda: 'kind of', sorta: 'sort of', dunno: 'do not know', idk: 'i do not know',
  thx: 'thanks', ty: 'thank you', tysm: 'thank you so much', pls: 'please', plz: 'please', luv: 'love', ily: 'i love you', ilysm: 'i love you so much',
  gn: 'good night', gnight: 'good night', nite: 'night', gm: 'good morning', mornin: 'morning', brb: 'be right back', omg: 'oh my gosh',
  lol: 'haha', lmao: 'haha', rofl: 'haha', hru: 'how are you', wyd: 'what are you doing', sup: 'what is up', wassup: 'what is up', hbu: 'how about you',
  wbu: 'what about you', nvm: 'never mind', k: 'okay', kk: 'okay', ok: 'okay', okie: 'okay', yep: 'yes', yup: 'yes', yeah: 'yes', ya_: 'yes',
  yea: 'yes', ye: 'yes', nah: 'no', nope: 'no', naw: 'no', bc: 'because', cuz: 'because', coz: 'because', tho: 'though', rn: 'right now',
  tmrw: 'tomorrow', tmr: 'tomorrow', bday: 'birthday', fav: 'favourite', fave: 'favourite', favorite: 'favourite', favourites: 'favourite', favorites: 'favourite',
  colour: 'color', mum: 'mom', mommy: 'mom', daddy: 'dad', ppl: 'people', bf: 'boyfriend', gf: 'girlfriend', bestie: 'best friend', bff: 'best friend',
  hehe: 'haha', heh: 'haha', hah: 'haha', ahah: 'haha', xd: 'haha', '<3': 'love', ':)': 'smile', ':(': 'frown', ':d': 'smile',
};

// words that collapse onto a canonical form before matching
const SYN = {
  hi: 'hello', hey: 'hello', heya: 'hello', hiya: 'hello', howdy: 'hello', yo: 'hello', hai: 'hello', helo: 'hello', hallo: 'hello', greetings: 'hello', hullo: 'hello', heyo: 'hello', hii: 'hello', hiii: 'hello', heyy: 'hello', heyyy: 'hello',
  bye: 'goodbye', byebye: 'goodbye', cya: 'goodbye', farewell: 'goodbye', ttyl: 'goodbye', adios: 'goodbye', ciao: 'goodbye', bai: 'goodbye',
  thanks: 'thank', thank: 'thank', thankyou: 'thank', grateful: 'thank', appreciate: 'thank', cheers: 'thank',
  sorry: 'sorry', apologise: 'sorry', apologize: 'sorry', apology: 'sorry', apologies: 'sorry', oops: 'sorry', whoops: 'sorry', sry: 'sorry', soz: 'sorry',
  adorable: 'cute', cutie: 'cute', kawaii: 'cute', precious: 'cute', lovely: 'pretty', beautiful: 'pretty', gorgeous: 'pretty', stunning: 'pretty',
  clever: 'smart', brilliant: 'smart', genius: 'smart', intelligent: 'smart', wise: 'smart',
  stupid: 'dumb', idiot: 'dumb', idiotic: 'dumb', moron: 'dumb', silly_: 'dumb', ugly: 'ugly', hideous: 'ugly', gross: 'gross', yucky: 'gross', disgusting: 'gross',
  hate: 'hate', despise: 'hate', loathe: 'hate', annoying: 'annoying', irritating: 'annoying',
  happy: 'happy', glad: 'happy', joyful: 'happy', cheerful: 'happy', great_: 'happy', delighted: 'happy', thrilled: 'excited', pumped: 'excited', hyped: 'excited', stoked: 'excited',
  sad: 'sad', unhappy: 'sad', depressed: 'sad', down: 'sad', miserable: 'sad', upset: 'sad', heartbroken: 'sad', crying: 'cry', cried: 'cry', tears: 'cry',
  angry: 'angry', mad: 'angry', furious: 'angry', annoyed: 'angry', frustrated: 'angry', grumpy: 'angry', pissed: 'angry', irritated: 'angry', livid: 'angry',
  anxious: 'anxious', nervous: 'anxious', worried: 'anxious', scared: 'anxious', afraid: 'anxious', stressed: 'anxious', panicking: 'anxious', panic: 'anxious', overwhelmed: 'anxious', uneasy: 'anxious', terrified: 'anxious',
  tired: 'tired', sleepy: 'tired', exhausted: 'tired', drained: 'tired', knackered: 'tired', worn: 'tired', fatigued: 'tired',
  lonely: 'lonely', alone: 'lonely', isolated: 'lonely', loney: 'lonely',
  bored: 'bored', boring: 'bored', dull: 'bored',
  excited: 'excited', exciting: 'excited', eager: 'excited',
  hungry: 'hungry', starving: 'hungry', famished: 'hungry', peckish: 'hungry',
  song: 'sing', songs: 'sing', singing: 'sing', sang: 'sing', melody: 'sing', hum: 'sing',
  dancing: 'dance', danced: 'dance', boogie: 'dance', groove: 'dance',
  nap: 'sleep', snooze: 'sleep', bedtime: 'sleep', asleep: 'sleep', sleeping: 'sleep', rest: 'sleep',
  mom: 'family', dad: 'family', sister: 'family', brother: 'family', grandma: 'family', grandpa: 'family', family: 'family', parents: 'family',
  dream: 'dream', dreams: 'dream', dreamt: 'dream', dreamed: 'dream', nightmare: 'dream',
  joke: 'joke', jokes: 'joke', funny: 'funny', pun: 'joke', puns: 'joke',
  riddle: 'riddle', riddles: 'riddle', puzzle: 'riddle',
  story: 'story', stories: 'story', tale: 'story', fairytale: 'story',
  music: 'music', tune: 'music', tunes: 'music',
  weather: 'weather', rain: 'rain', raining: 'rain', rainy: 'rain', snow: 'snow', snowing: 'snow', snowy: 'snow', sunny: 'sun', sunshine: 'sun', cloudy: 'cloud', clouds: 'cloud', windy: 'wind', storm: 'storm', stormy: 'storm', thunder: 'storm', foggy: 'fog', fog: 'fog',
  secret: 'secret', secrets: 'secret', confess: 'secret', confession: 'secret',
  friend: 'friend', friends: 'friend', buddy: 'friend', pal: 'friend', mate: 'friend', companion: 'friend',
};

const STOP = new Set(['the', 'a', 'an', 'to', 'of', 'and', 'or', 'is', 'it', 'in', 'on', 'at', 'for', 'with', 'so', 'very', 'really', 'just', 'too', 'my', 'me', 'that', 'this', 'be', 'was', 'are', 'am', 'do', 'oh', 'um', 'uh', 'well', 'like', 'quite', 'pretty_']);
const NEGATORS = new Set(['not', 'no', 'never', 'nothing', 'hardly', 'barely', 'neither', 'nor', 'without']);

export function normalize(text) {
  let t = String(text || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[“”]/g, '"');
  t = t.replace(/(\w)\1{2,}/g, '$1$1');           // sooooo -> soo
  const toks = t.split(/\s+/).map((w) => {
    const bare = w.replace(/^[^\w'<:]+|[^\w'>)(]+$/g, '');
    if (CONTRACTIONS[bare] !== undefined) return w.replace(bare, CONTRACTIONS[bare]);
    return w;
  });
  return toks.join(' ').replace(/[^a-z0-9'\s?!]/g, ' ').replace(/'/g, '').replace(/\s+/g, ' ').trim();
}
export function stem(w) {
  if (w.length <= 3) return w;
  if (w.endsWith('ies') && w.length > 4) return w.slice(0, -3) + 'y';
  if (w.endsWith('ing') && w.length > 5) { const b = w.slice(0, -3); return /(.)\1$/.test(b) && !/(ll|ss)$/.test(b) ? b.slice(0, -1) : b; }
  if (w.endsWith('ed') && w.length > 4) { const b = w.slice(0, -2); return /(.)\1$/.test(b) && !/(ll|ss)$/.test(b) ? b.slice(0, -1) : b; }
  if (w.endsWith('ly') && w.length > 5) return w.slice(0, -2);
  if (/(ches|shes|xes|sses)$/.test(w)) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us') && !w.endsWith('is')) return w.slice(0, -1);
  return w;
}
export function canon(w) { return SYN[w] || w; }

export function levenshtein(a, b, max = 3) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]; dp[0] = i; let rowMin = dp[0];
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp; rowMin = Math.min(rowMin, dp[j]);
    }
    if (rowMin > max) return max + 1;
  }
  return dp[b.length];
}

// ------------------------------------------------------------------ intent table
// kw: single (canonical/stemmed) words -> weight. ph: phrases (matched on normalised text) -> weight.
// q: bonus when the message is a question. neg: where a negated keyword sends its weight.
export const INTENTS = {
  greeting: { kw: { hello: 2.2, greet: 1.5, morning_: 0 }, ph: { 'good day': 1.5, 'nice to meet': 1.8, 'hello there': 1, 'what is up': 1.2 } },
  goodbye: { kw: { goodbye: 2.4, leave: 1, leaving: 1.2, go_: 0 }, ph: { 'see you': 2, 'got to go': 2.2, 'have to go': 2.2, 'i am off': 1.5, 'talk later': 2, 'catch you later': 2, 'be right back': 2, 'i am going now': 2, 'later alligator': 2.5, 'take care': 1.6, 'until next time': 2 } },
  howareyou: { kw: {}, ph: { 'how are you': 3, 'how are things': 2.4, 'how is it going': 2.6, 'how do you feel': 2.6, 'how you doing': 2.6, 'you okay': 2.4, 'u okay': 2.4, 'are you okay': 2.2, 'are you alright': 2.2, 'how have you been': 2.6, 'how about you': 1.6, 'what about you': 1.4, 'you good': 1.6, 'how is your day': 2.4, 'how was your day': 2.4, 'how are you feeling': 3 } },
  compliment: { kw: { cute: 2.2, pretty: 2.1, smart: 2, nice: 0.8, kind: 1.2, sweet: 1.4, awesome: 1.5, amazing: 1.5, wonderful: 1.4, cool: 1.2, best: 1.2, perfect: 1.4, talented: 1.6, funny: 0.6, fluffy: 1.2, magical: 1.3, charming: 1.6, lovely_: 0, proud: 0.5, good: 0.4, great: 0.6, gentle: 1.2, brave: 1.4, fantastic: 1.4 }, ph: { 'you are so': 1.2, 'you are the best': 2.6, 'good girl': 2, 'good job': 2, 'well done': 2, 'i like your': 2, 'love your hat': 2.6, 'nice hat': 2.4, 'your hat': 1, 'you look': 1.3, 'you are cute': 3, 'so cute': 2.4, 'you are pretty': 3, 'you are smart': 3, 'great job': 2 }, needYou: true },
  insult: { kw: { dumb: 2.4, ugly: 2.6, hate: 1.4, annoying: 2, gross: 1.6, useless: 2.4, boring_: 0, weird: 0.9, smell: 1.2, stinky: 1.8, loser: 2.6, lame: 1.6, worst: 1.8, bad: 0.7, shut: 1.2, mean: 0.8, horrible: 1.8, awful: 1.6, terrible: 1.4, fat: 1.6, dork: 1.4, nerd: 0.8 }, ph: { 'shut up': 2.8, 'go away': 2.4, 'i hate you': 3.4, 'you suck': 3, 'you are dumb': 3, 'you are ugly': 3, 'you are annoying': 3, 'you are boring': 2.6, 'you are useless': 3, 'leave me alone': 2, 'you are weird': 1.6, 'no one likes you': 3, 'nobody likes you': 3 }, needYou: true },
  thanks: { kw: { thank: 3 }, ph: { 'thank you': 3, 'thanks a lot': 3, 'you are a lifesaver': 2.4, 'that helped': 1.6, 'much appreciated': 2.6, 'means a lot': 2 } },
  apology: { kw: { sorry: 2.8, forgive: 2.2, apologize: 2 }, ph: { 'my bad': 2.4, 'my fault': 2.2, 'i did not mean': 2.2, 'forgive me': 2.6, 'i messed up': 2, 'i am sorry': 3 } },
  love: { kw: { love: 1.2, adore: 2.2 }, ph: { 'i love you': 3.4, 'love you': 3, 'i adore you': 3.2, 'you are my favourite': 2.6, 'i like you': 2.4, 'you mean everything': 2.8, 'my best friend': 2, 'i care about you': 2.8, 'i missed you': 2.6, 'miss you': 2.2, 'hug': 1.6, 'hugs': 1.6, 'kiss': 1.2, 'cuddle': 1.4, 'snuggle': 1.4, 'marry me': 2, 'you are mine': 1.2, 'my favourite person': 2.6, 'love you so much': 3.4 }, needYou: true },
  ask_name: { kw: {}, ph: { 'what is your name': 3.4, 'your name': 2.4, 'who are you': 2.8, 'what are you called': 3, 'what should i call you': 3, 'do you have a name': 3, 'what do i call you': 3, 'introduce yourself': 2.6, 'whats your name': 3.4, 'name please': 1.6 } },
  tell_name: { kw: {}, ph: { 'my name is': 3.4, 'call me': 2.6, 'i am called': 3, 'name is': 1.6, 'you can call me': 3.2, 'my names': 3, 'it is me': 1.2, 'this is': 0.4, 'i go by': 2.6 } },
  about_self: { kw: { yourself: 1.6, species: 1.6, born: 1.2, age: 1.6, old: 0.8, witch: 1.2, magic: 1, spell: 1, hatch: 1.2, family: 0.4, home: 0.6 }, ph: { 'tell me about yourself': 3.2, 'about you': 2.2, 'what are you': 2.6, 'how old are you': 3, 'where are you from': 3, 'where do you come from': 3, 'are you a witch': 2.8, 'can you do magic': 2.8, 'do you have family': 2.4, 'what do you like': 1.2, 'are you real': 2.4, 'are you alive': 2.8, 'are you an ai': 2.8, 'are you a robot': 2.8, 'what is your hat': 2, 'where do you live': 2.6, 'when is your birthday': 2.6 } },
  favourites: { kw: { favourite: 2.2, prefer: 1.6, best_: 0 }, ph: { 'what do you like': 2.4, 'what is your favourite': 3.2, 'do you like': 1.8, 'what do you love': 2.4, 'what is the best': 1.4, 'which do you prefer': 2.6, 'what makes you happy': 2.2, 'favourite color': 3, 'favourite food': 3, 'favourite thing': 3 } },
  whatdoing: { kw: { doing: 1.6 }, ph: { 'what are you doing': 3.2, 'what are you up to': 3.2, 'whatcha doing': 3, 'what is up': 1.6, 'what you doing': 3, 'busy': 1, 'what are you thinking': 2.4, 'what is on your mind': 2.6, 'are you busy': 2.4 } },
  ask_hungry: { kw: { hungry: 1.4 }, ph: { 'are you hungry': 3.2, 'do you want food': 2.6, 'did you eat': 2.8, 'have you eaten': 2.8, 'want a snack': 2.6, 'want something to eat': 2.8, 'need food': 2, 'are you starving': 3 } },
  ask_tired: { kw: {}, ph: { 'are you tired': 3.2, 'are you sleepy': 3.2, 'do you need sleep': 2.8, 'do you need a nap': 2.8, 'need a nap': 2.4, 'did you sleep': 2.6, 'how did you sleep': 3, 'sleep well': 2, 'are you exhausted': 3 } },
  ask_happy: { kw: {}, ph: { 'are you happy': 3.2, 'are you having fun': 3, 'do you like it here': 2.8, 'are you enjoying': 2.6, 'are you okay here': 2.4, 'having a good day': 2.4, 'are you content': 2.8 } },
  ask_sad: { kw: {}, ph: { 'are you sad': 3.2, 'are you upset': 3, 'why are you sad': 3.2, 'are you crying': 3, 'what is wrong': 2.6, 'whats wrong': 2.6, 'are you lonely': 3, 'are you angry': 2.8, 'are you mad': 2.8, 'did i upset you': 3, 'are you scared': 2.8 } },
  feel_happy: { kw: { happy: 2.2, smile: 1.2, yay: 1.4, wonderful_: 0, good: 0.8, great: 1, fantastic: 1.2, amazing: 0.9, fine: 0.8, okay_: 0, joy: 1.2, best: 0.4, blessed: 1.4, grateful_: 0 }, ph: { 'i am happy': 3.2, 'i feel good': 3, 'i feel great': 3, 'good day': 1.4, 'great day': 2, 'i am good': 2.6, 'i am great': 2.8, 'i am fine': 2.2, 'i am well': 2.4, 'doing well': 2.4, 'doing good': 2.4, 'i am okay': 2, 'best day': 2.6, 'feeling good': 2.8, 'i got a': 0.6, 'i passed': 2.2, 'i won': 2.2, 'good news': 2.4 }, mine: true, neg: 'feel_sad' },
  feel_sad: { kw: { sad: 2.6, cry: 2.2, frown: 1.4, hurt: 1.4, lost: 0.8, miss: 0.6, broke: 0.8, bad: 1.0, awful: 1.2, terrible: 1.2, grief: 2, grieving: 2, died: 1.8, dead: 1.2, sick: 1.4, ill: 1.2, rough: 1.6, sucks: 1.6, worst: 1.2, failed: 1.6, rejected: 1.8 }, ph: { 'i am sad': 3.4, 'i feel sad': 3.4, 'i feel bad': 2.8, 'feel down': 2.8, 'bad day': 2.8, 'rough day': 3, 'i am not okay': 3.2, 'not doing well': 3, 'i want to cry': 3.2, 'my heart hurts': 3, 'i am crying': 3.2, 'feel like crying': 3.2, 'i lost': 1.8, 'passed away': 3 }, mine: true, neg: 'feel_happy' },
  feel_angry: { kw: { angry: 2.8, rage: 2, hate: 0.6, annoying: 0.8, unfair: 1.8 }, ph: { 'i am angry': 3.4, 'i am so mad': 3.4, 'makes me mad': 3, 'so annoyed': 3, 'i am frustrated': 3.2, 'fed up': 3, 'i could scream': 3, 'pissed off': 3, 'drives me crazy': 2.8 }, mine: true, neg: 'feel_happy' },
  feel_anxious: { kw: { anxious: 2.8, stress: 2, exam: 1.2, test: 0.8, interview: 1.4, deadline: 1.6, scary: 1, overthink: 2 }, ph: { 'i am anxious': 3.4, 'i am nervous': 3.4, 'i am worried': 3.4, 'i am scared': 3.2, 'freaking out': 3, 'panic attack': 3.4, 'i am stressed': 3.4, 'too much': 1.4, 'can not stop thinking': 2.6, 'what if': 1 }, mine: true, neg: 'feel_happy' },
  feel_tired: { kw: { tired: 2.8, yawn: 1.6, insomnia: 2.4 }, ph: { 'i am tired': 3.4, 'so tired': 3.2, 'i need sleep': 3, 'i need a nap': 3, 'long day': 2.6, 'could not sleep': 3, 'did not sleep': 3, 'no sleep': 2.6, 'i am exhausted': 3.4, 'want to sleep': 2.2, 'need rest': 2.6 }, mine: true, neg: 'feel_excited' },
  feel_lonely: { kw: { lonely: 3, nobody: 1.4, alone: 0 }, ph: { 'i am lonely': 3.6, 'i feel lonely': 3.6, 'i am alone': 3.2, 'no friends': 3.2, 'nobody likes me': 3.4, 'no one likes me': 3.4, 'no one cares': 3.2, 'i have no one': 3.4, 'all by myself': 3, 'miss my': 1.6, 'feel left out': 3 }, mine: true, neg: 'feel_happy' },
  feel_excited: { kw: { excited: 2.8, yay: 1, cant_wait: 0, woohoo: 2, hooray: 2, wooo: 2 }, ph: { 'i am excited': 3.4, 'so excited': 3.2, 'can not wait': 3, 'guess what': 2.4, 'big news': 2.6, 'i got the': 1.6, 'tomorrow is': 1, 'going on holiday': 2.6, 'going on vacation': 2.6, 'my birthday': 2 }, mine: true, neg: 'feel_bored' },
  feel_bored: { kw: { bored: 2.8, nothing_: 0, meh: 1.8, blah: 1.8 }, ph: { 'i am bored': 3.4, 'so bored': 3.2, 'nothing to do': 3.2, 'what should i do': 2.2, 'entertain me': 2.8, 'kill time': 2.4 }, mine: true, neg: 'feel_excited' },
  my_day: { kw: { today: 1, school: 1.4, work: 1.4, job: 1.2, class: 1.2, homework: 1.6, office: 1.2, boss: 1.2, teacher: 1.2, shift: 1, lunch: 0.6, weekend: 1.2, morning: 0.4 }, ph: { 'my day': 2.6, 'today i': 2.4, 'today was': 2.8, 'at school': 2, 'at work': 2, 'i went to': 2, 'i just got home': 2.6, 'i had a': 1.4, 'i did': 1, 'this morning': 1.4, 'this afternoon': 1.4, 'guess what happened': 2.6 } },
  joke: { kw: { joke: 3, funny: 1.4, laugh: 1.4, haha: 1, pun: 2 }, ph: { 'tell me a joke': 3.6, 'make me laugh': 3.4, 'know any jokes': 3.6, 'say something funny': 3.2, 'you are funny': 1.2 } },
  riddle: { kw: { riddle: 3.2, puzzle: 2 }, ph: { 'tell me a riddle': 3.6, 'give me a riddle': 3.6, 'brain teaser': 3, 'quiz me': 2.6 } },
  story: { kw: { story: 3, tale: 2.4, legend: 1.6, bedtime_: 0 }, ph: { 'tell me a story': 3.6, 'once upon a time': 3, 'tell me something': 1.4, 'story time': 3.4, 'tell a tale': 3.2 } },
  weather: { kw: { weather: 2.8, rain: 1.6, snow: 1.6, sun: 1.2, cloud: 1.4, wind: 1.4, storm: 1.8, fog: 1.4, cold: 1.2, hot: 1, warm: 1, chilly: 1.4, freezing: 1.6, umbrella: 1.4, rainbow: 1.6 }, ph: { 'how is the weather': 3.4, 'is it raining': 3, 'nice weather': 3, 'it is cold': 2.6, 'it is hot': 2.6, 'it is raining': 3, 'it is snowing': 3 } },
  time: { kw: { time: 1.4, clock: 2, late: 1, early: 1, midnight: 1.8, noon: 1.6, evening: 0.8, afternoon: 0.8, tonight: 1, hour: 1.2, day_: 0, date: 1.4, calendar: 1.6, monday: 1, friday: 1.2, sunday: 1 }, ph: { 'what time is it': 3.6, 'what day is it': 3.4, 'is it late': 3, 'is it night': 2.8, 'what is the date': 3.4, 'it is late': 2.4, 'what time': 2.4 } },
  food: { kw: { food: 2, eat: 1.8, cook: 1.8, bake: 1.8, recipe: 2, delicious: 1.6, yummy: 1.6, tasty: 1.6, snack: 1.8, dinner: 1.6, breakfast: 1.6, lunch: 1.4, dessert: 1.8, hungry: 1, soup: 1, tea: 1, cake: 1, cookie: 1 }, ph: { 'i ate': 2.4, 'i am eating': 2.8, 'i had pizza': 2.4, 'what do you eat': 3, 'do you eat': 2.6, 'what should i eat': 3, 'i made': 1, 'i cooked': 2.6, 'i baked': 2.6, 'for dinner': 2.2, 'for breakfast': 2.2, 'for lunch': 2.2 } },
  music: { kw: { music: 2.6, song: 1.4, band: 1.6, piano: 2, guitar: 2, violin: 2, concert: 2, playlist: 2.2, album: 2, listen: 1.2, rhythm: 1.6, lullaby: 1.8 }, ph: { 'do you like music': 3.4, 'what music': 3, 'listening to': 2.6, 'favourite song': 3, 'i play the': 2.4 } },
  dreams: { kw: { dream: 2.8, wish: 1.4, nightmare: 2.4, imagine: 1.2, sleepwalk: 1.6 }, ph: { 'do you dream': 3.6, 'what did you dream': 3.6, 'i had a dream': 3.4, 'i dreamed': 3.2, 'bad dream': 3.4, 'your dreams': 3, 'what do you wish for': 3, 'make a wish': 2.6 } },
  friends: { kw: { friend: 2.2, family: 1.4, pet: 1.2, dog: 1, cat: 1, sibling: 1.4, classmate: 1.2, neighbour: 1.2, roommate: 1.4 }, ph: { 'do you have friends': 3.4, 'my friend': 2.6, 'my best friend': 3, 'are we friends': 3.4, 'be my friend': 3.4, 'my family': 2.6, 'my dog': 2.4, 'my cat': 2.4, 'who is your friend': 3, 'other friends': 2.4 } },
  question: { kw: { why: 1, how: 0.6, where: 0.8, what: 0.4, who: 0.6, which: 0.6, when: 0.6, explain: 1.6, mean: 0.6, sky: 1.4, star: 1.2, moon: 1.4, sun_: 0, ocean: 1.4, sea: 1.2, planet: 1.6, space: 1.4, world: 1.2, earth: 1.4, bird: 1, fish: 1, tree: 1, flower: 1, animal: 1.2, science: 1.6, history: 1.4, math: 1.6, number: 1.2, color: 1.2 }, ph: { 'why is the sky': 3.4, 'how do': 1.4, 'how does': 1.6, 'what is a': 1.6, 'what are': 1, 'do you know': 1.8, 'can you tell me': 1.8, 'have you ever': 2, 'where do': 1.4, 'what happens': 2.2, 'is it true': 2.2, 'how many': 2, 'how far': 2, 'how big': 2, 'what if': 1.4 }, q: 1.2, qOnly: true },
  philosophy: { kw: { meaning: 2, life: 1, purpose: 2.2, universe: 2.2, exist: 2.2, existence: 2.4, soul: 2, death: 1.6, die: 1, forever: 1.6, infinity: 2.4, consciousness: 2.8, reality: 2.2, truth: 1.6, happiness: 1.6, free: 0.8, time_: 0, think: 0.6, feelings: 1.2, god: 1.6, heaven: 1.8, afterlife: 2.6, fate: 2.2, destiny: 2.2 }, ph: { 'meaning of life': 3.8, 'what is love': 3.2, 'why do we exist': 3.8, 'what happens when we die': 3.8, 'are you real': 1.4, 'what is happiness': 3.4, 'do you have feelings': 3, 'do you have a soul': 3.4, 'what is the point': 3, 'is anything real': 3.4, 'what is time': 3.2, 'do you think': 1.4, 'free will': 3.4 }, q: 0.6 },
  item_praise: { kw: { item_: 0 }, ph: { 'do you like it': 3, 'do you like the': 2.6, 'i made this': 2.4, 'i got you': 2.6, 'for you': 1.6, 'a present': 2.6, 'a gift': 2.6, 'look at this': 2.4, 'look at that': 2, 'check this out': 2.6, 'isnt it nice': 2.2, 'is it not cute': 2.4, 'what do you think of': 2.6, 'how do you like': 2.8, 'that is cute': 2, 'that is pretty': 2, 'that is cool': 2, 'nice toy': 2.6 }, item: true },
  item_complaint: { kw: {}, ph: { 'i do not like this': 3, 'i do not like that': 3, 'that is ugly': 3, 'that is gross': 3, 'this is ugly': 3, 'this is gross': 3, 'get rid of': 2.6, 'throw it away': 3, 'that is weird': 2.4, 'that is boring': 2.6, 'i hate this': 3, 'i hate that': 3, 'it is ugly': 2.8, 'it is gross': 2.8, 'stinks': 2.2, 'that smells': 2.4, 'too many': 1.6, 'what a mess': 2.4 }, item: true },
  play: { kw: { play: 2.6, game: 2, fun: 1, tag: 1.8, chase: 2, catch: 1.6, ball: 1.2, toy: 1.2, race: 1.8, jump: 1, bounce: 1, explore: 1.4, adventure: 1.6, hide: 1.2, seek: 1.6 }, ph: { 'let us play': 3.6, 'want to play': 3.6, 'do you want to play': 3.6, 'play with me': 3.6, 'play a game': 3.4, 'hide and seek': 3.4, 'have fun': 2.2, 'come play': 3.4, 'play catch': 3.4, 'race you': 3.2 } },
  dance: { kw: { dance: 3.2, twirl: 2.2, spin: 1.6, groove: 2.4, wiggle: 1.6 }, ph: { 'can you dance': 3.4, 'let us dance': 3.6, 'dance for me': 3.6, 'show me your moves': 3.2, 'dance party': 3.4, 'shake it': 2.4 } },
  sing: { kw: { sing: 3.2, hum: 2, lullaby: 2.4, karaoke: 2.6 }, ph: { 'can you sing': 3.6, 'sing me a song': 3.8, 'sing for me': 3.6, 'sing a song': 3.6, 'sing along': 3.2 } },
  sleep: { kw: { sleep: 2.2, bed: 1.6, yawn: 0.8, pillow: 1.6, blanket: 1.6, dream_: 0, rest: 1.2, tuck: 2 }, ph: { 'go to sleep': 3.4, 'go to bed': 3.4, 'time for bed': 3.4, 'take a nap': 3.4, 'you should sleep': 3.4, 'get some rest': 3.2, 'sleep now': 3, 'lie down': 2.6, 'sweet dreams': 2.2, 'tuck you in': 3.4 } },
  goodnight: { kw: {}, ph: { 'good night': 3.8, 'goodnight': 3.8, 'night night': 3.8, 'sleep tight': 3.4, 'i am going to bed': 3.4, 'going to sleep': 3, 'time for me to sleep': 3.2, 'nighty night': 3.8, 'sweet dreams': 2.8, 'see you tomorrow': 2.6 } },
  goodmorning: { kw: { morning: 1.6, rise: 0.6, awake: 1.2, wake: 1.2 }, ph: { 'good morning': 3.8, 'morning sunshine': 3.8, 'rise and shine': 3.6, 'i just woke up': 3.4, 'wake up': 2.6, 'top of the morning': 3.8, 'up already': 2.4 } },
  imback: { kw: { back: 1.2, returned: 2, home_: 0 }, ph: { 'i am back': 3.8, 'i am home': 3.2, 'i have returned': 3.6, 'i am here': 2.6, 'back again': 3.2, 'did you miss me': 3.4, 'here i am': 3, 'i came back': 3.6, 'it is me again': 3.4, 'long time no see': 3.6 } },
  command: { kw: { come: 1.4, sit: 2, stay: 1.6, jump: 1.8, spin: 1.8, wave: 2, follow: 2.2, stop: 1.6, flip: 1.8, bow: 2, look: 0.8, walk: 1.4, run: 1.4, roll: 1.6, wiggle: 1.4 }, ph: { 'come here': 3.4, 'over here': 2.4, 'follow me': 3.6, 'jump up': 3, 'do a jump': 3.4, 'do a spin': 3.4, 'do a flip': 3.4, 'wave at me': 3.4, 'say hi': 2.2, 'look at me': 3, 'stand still': 3, 'turn around': 3, 'cast a spell': 3.2, 'do magic': 3.2, 'show me magic': 3.2, 'take a bow': 3.4 } },
  tease: { kw: { silly: 1.6, goofy: 1.8, dork: 1.4, weirdo: 1.8, nerd: 1.2, booper: 1.4, boop: 2, poke: 2, tickle: 2.4, gotcha: 2.2, bleh: 1.8, nyeh: 1.8, haha: 0.6, nerdy: 1.4, smol: 1.6, tiny: 1, shorty: 2 }, ph: { 'you are silly': 3, 'silly goose': 3.4, 'you are so small': 3, 'you are tiny': 3, 'boop the': 2.6, 'i bet you can not': 3, 'made you look': 3.4, 'your hat is too big': 3.4, 'you have a big head': 3, 'you are a goof': 3.2, 'tickle tickle': 3.4 } },
  secret: { kw: { secret: 3, whisper: 2.2, promise: 1.4, confess: 2.4, private: 1.4 }, ph: { 'tell me a secret': 3.8, 'can you keep a secret': 3.8, 'i have a secret': 3.6, 'do not tell anyone': 3.4, 'just between us': 3.4, 'i need to tell you something': 3.2, 'promise not to tell': 3.6 } },
  gibberish: { kw: {}, ph: {} },
  oneword: { kw: {}, ph: {} },
  yes: { kw: { yes: 2.6, sure: 2, absolutely: 2.4, definitely: 2.4, certainly: 2, ofc: 2.4, aye: 2, yay_: 0, correct: 1.8, right: 1, true: 1.2, indeed: 2, okay: 1.6, alright: 1.6 }, ph: { 'of course': 2.8, 'i think so': 2, 'why not': 2, 'sounds good': 2.6, 'i guess so': 1.8, 'that is right': 2.2, 'you bet': 2.6 } },
  no: { kw: { no: 2.6, nah_: 0, never: 1.4, negative: 1.8, wrong: 1.2, nope_: 0 }, ph: { 'no thanks': 3, 'no thank you': 3, 'not really': 2.6, 'i do not think so': 2.8, 'not now': 2.4, 'absolutely not': 3, 'no way': 2.8, 'i would rather not': 2.8 } },
  maybe: { kw: { maybe: 2.8, perhaps: 2.6, possibly: 2.4, dunno: 2.2, unsure: 2.2, probably: 1.8 }, ph: { 'i do not know': 2.8, 'not sure': 2.8, 'we will see': 2.6, 'kind of': 1.6, 'sort of': 1.6, 'it depends': 2.6, 'who knows': 2.6, 'i guess': 1.6 } },
  share_fact: { kw: {}, ph: {} },
  catchall: { kw: {}, ph: {} },
};

// Intents that also look at the item the player is talking about
export const MAJOR = ['greeting', 'howareyou', 'compliment', 'insult', 'thanks', 'love', 'goodbye', 'catchall', 'question', 'item_praise', 'play', 'food', 'sleep', 'ask_name'];
export const FEELINGS = ['feel_happy', 'feel_sad', 'feel_angry', 'feel_anxious', 'feel_tired', 'feel_lonely', 'feel_excited', 'feel_bored'];
export const ALL_INTENTS = Object.keys(INTENTS);
// how "important" an intent is when several fire together
const PRIORITY = { insult: 1.15, love: 1.12, apology: 1.1, feel_sad: 1.12, feel_lonely: 1.14, feel_anxious: 1.12, feel_angry: 1.1, tell_name: 1.2, goodbye: 1.05, goodnight: 1.1, thanks: 1.02, greeting: 0.9, yes: 0.85, no: 0.85, maybe: 0.85, question: 0.9, philosophy: 1.05, item_praise: 1.0, command: 1.05 };

// ------------------------------------------------------------------ entities
export const FOODS = ['apple', 'banana', 'strawberry', 'blueberry', 'cherry', 'grape', 'peach', 'pear', 'orange', 'lemon', 'mango', 'melon', 'watermelon', 'pineapple', 'kiwi', 'plum', 'fig', 'berry', 'raspberry', 'blackberry',
  'cake', 'cupcake', 'cookie', 'biscuit', 'muffin', 'pie', 'tart', 'donut', 'doughnut', 'croissant', 'pancake', 'waffle', 'toast', 'bread', 'bagel', 'scone', 'brownie', 'pudding', 'jelly', 'jam', 'honey', 'candy', 'chocolate', 'lollipop', 'marshmallow', 'icecream', 'ice cream', 'gelato', 'mochi', 'macaron', 'popcorn',
  'pizza', 'pasta', 'spaghetti', 'noodle', 'ramen', 'udon', 'sushi', 'rice', 'curry', 'soup', 'stew', 'salad', 'sandwich', 'burger', 'hamburger', 'fries', 'chips', 'taco', 'burrito', 'dumpling', 'bun', 'egg', 'omelette', 'cheese', 'yogurt', 'cereal', 'oatmeal', 'porridge', 'carrot', 'potato', 'tomato', 'broccoli', 'pumpkin', 'corn', 'pea', 'bean', 'mushroom', 'cucumber', 'onion',
  'tea', 'coffee', 'milk', 'juice', 'cocoa', 'hot chocolate', 'lemonade', 'smoothie', 'soda', 'water', 'milkshake', 'boba', 'bubble tea', 'nut', 'peanut', 'acorn', 'seed', 'fish', 'chicken', 'sausage', 'bacon', 'steak', 'tofu'];
const PLACES = ['home', 'school', 'work', 'office', 'park', 'beach', 'city', 'forest', 'woods', 'mountain', 'lake', 'river', 'library', 'cafe', 'shop', 'store', 'garden', 'kitchen', 'bedroom', 'hospital', 'museum', 'zoo', 'farm', 'village', 'town', 'ocean', 'sea', 'island', 'castle', 'bakery', 'gym', 'pool', 'cinema', 'theatre', 'airport', 'train', 'bus', 'class', 'university', 'college', 'church', 'market'];
const EMOTION_WORDS = { happy: 'happy', sad: 'sad', angry: 'angry', anxious: 'anxious', tired: 'tired', lonely: 'lonely', excited: 'excited', bored: 'bored', scared: 'scared', proud: 'proud', calm: 'calm', grumpy: 'grumpy', nervous: 'nervous', stressed: 'stressed' };
const NOT_NAMES = new Set(['happy', 'sad', 'tired', 'fine', 'good', 'okay', 'great', 'bored', 'lonely', 'angry', 'back', 'here', 'home', 'sorry', 'not', 'so', 'very', 'just', 'going', 'doing', 'feeling', 'hungry', 'excited', 'anxious', 'nervous', 'scared', 'sleepy', 'busy', 'a', 'the', 'your', 'you', 'gonna', 'well', 'sick', 'cold', 'hot', 'done', 'ready', 'leaving', 'off', 'alright', 'awake', 'confused', 'lost', 'stressed', 'worried', 'grumpy', 'mad', 'upset', 'listening', 'eating', 'working', 'at', 'in', 'on', 'from', 'with', 'also', 'still', 'really', 'kind', 'sure', 'like', 'into', 'over', 'out', 'always', 'never', 'now', 'currently', 'only', 'pretty', 'super', 'too', 'quite', 'learning', 'getting', 'trying', 'thinking', 'playing', 'reading', 'writing', 'watching', 'cooking', 'baking', 'drawing', 'singing', 'dancing', 'walking', 'running', 'studying', 'proud', 'calm', 'glad', 'thankful', 'grateful', 'curious', 'impressed', 'surprised', 'dead', 'dying', 'fat', 'old', 'young', 'new', 'free', 'late', 'early', 'an', 'one', 'two', 'all', 'human', 'person', 'girl', 'boy', 'woman', 'man', 'kid', 'adult', 'student', 'teacher', 'there', 'that', 'this', 'it', 'what', 'who', 'how', 'why', 'when', 'where', 'yes', 'no', 'maybe', 'okay', 'cool', 'nice', 'cute', 'love', 'hi', 'hello', 'hey']);

export function extractEntities(raw, norm, extraItems = []) {
  const ent = { names: [], foods: [], items: [], places: [], emotions: [], facts: [] };
  const lower = norm;
  // name
  const nameRe = /(?:my name is|my names|call me|i am called|you can call me|i go by|name is)\s+([a-z][a-z'-]{1,20})/;
  let m = lower.match(nameRe);
  if (m && !NOT_NAMES.has(m[1])) ent.names.push(cap(rawWord(raw, m[1])));
  else {
    m = lower.match(/^(?:hi |hello |hey )?(?:i am|im|it is|this is)\s+([a-z][a-z'-]{1,20})(?:\s*[!.]*)?$/);
    if (m && !NOT_NAMES.has(m[1]) && /[A-Z]/.test(rawWord(raw, m[1]).charAt(0))) ent.names.push(cap(rawWord(raw, m[1])));
  }
  // foods & items
  const words = ' ' + lower + ' ';
  for (const f of FOODS) if (words.includes(' ' + f + ' ') || words.includes(' ' + f + 's ') || words.includes(' ' + f + 'es ') || (f.endsWith('y') && words.includes(' ' + f.slice(0, -1) + 'ies '))) ent.foods.push(f);
  for (const it of extraItems) if (it && it.length > 2 && words.includes(' ' + it.toLowerCase() + ' ')) ent.items.push(it.toLowerCase());
  for (const p of PLACES) if (words.includes(' ' + p + ' ')) ent.places.push(p);
  for (const [w, e] of Object.entries(EMOTION_WORDS)) if (words.includes(' ' + w + ' ')) ent.emotions.push(e);
  // facts the player shares about themselves
  const factRes = [
    [/i (?:really )?(?:like|love|adore|enjoy) (?!you\b|your\b|it\b|that\b|this\b|being\b|when\b)([a-z ]{3,30})/, 'likes'],
    [/my favou?rite ([a-z]+) is ([a-z ]{2,30})/, 'favourite'],
    [/i (?:hate|dislike|do not like|can not stand) (?!you\b|your\b|it\b|that\b|this\b)([a-z ]{3,30})/, 'dislikes'],
    [/i have (?:a|an|two|three|some) ([a-z ]{3,30}?)(?: named| called) ([a-z]+)/, 'has-named'],
    [/i have (?:a|an) (dog|cat|bunny|rabbit|hamster|fish|bird|parrot|turtle|snake|horse|guinea pig|ferret|lizard|sister|brother|garden|piano|guitar|bike)/, 'has'],
    [/i live in ([a-z ]{3,30})/, 'lives'],
    [/i (?:work as|am a|am an) ([a-z ]{3,30}?)(?: at| in|$)/, 'is'],
    [/i work at ([a-z ]{3,30})/, 'works'],
    [/i am (\d{1,3}) (?:years old|yrs|year old)/, 'age'],
    [/my birthday is ([a-z0-9 ]{3,30})/, 'birthday'],
    [/i am learning ([a-z ]{3,30})/, 'learning'],
    [/i (?:play|played) (the [a-z]+|[a-z]+ (?:games?|ball))/, 'plays'],
  ];
  for (const [re, type] of factRes) {
    const fm = lower.match(re);
    if (!fm) continue;
    let val = (fm[2] ? fm[1] + '|' + fm[2] : fm[1]).trim().replace(/\s+(and|but|because|so|too|very much|a lot)\b.*$/, '').trim();
    if (!val || val.length < 2) continue;
    if (type === 'is' && (NOT_NAMES.has(val.split(' ')[0]) || EMOTION_WORDS[val])) continue;
    ent.facts.push({ type, value: val });
  }
  return ent;
}
function rawWord(raw, lowerWord) { const re = new RegExp('\\b(' + lowerWord.replace(/[^a-z'-]/g, '') + ')\\b', 'i'); const m = String(raw).match(re); return m ? m[1] : lowerWord; }
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ------------------------------------------------------------------ gibberish
const COMMON = new Set('i you me my we it is am are was be do did a an the to of in on at for and or but so if not no yes ok okay what why how who when where which this that these those there here have has had can could would should will just like really very too much more most some any all one two three good bad nice fun cool love hate want need feel think know see look go come get make say tell give take play eat sleep happy sad hi hello hey bye thanks please sorry yeah wow oh um hmm haha lol cute little big small new old day night time today tomorrow yesterday now then again still back home friend friends thing things stuff something anything nothing everything people person name hat witch magic star moon sun rain snow tree flower grass garden food tea cake cookie apple ball toy game song dance music dream story joke secret because about with from up down out off over under into your yours mine his her their our them him she he they us also only even ever never always maybe sure fine well great awesome amazing pretty silly weird funny lovely sweet soft warm cold hot'.split(' '));
export function isCommonWord(w) { return COMMON.has(w) || REAL.has(w) || REAL.has(stem(w)); }
export function looksGibberish(norm, tokens) {
  const letters = norm.replace(/[^a-z]/g, '');
  if (!letters.length) return /[?!]/.test(norm) ? false : true;
  if (tokens.some((t) => COMMON.has(t))) return false;
  let bad = 0;
  for (const t of tokens) {
    if (t.length < 3) continue;
    const vowels = (t.match(/[aeiouy]/g) || []).length;
    if (vowels === 0 || /[^aeiouy\s]{5,}/.test(t) || /(asdf|qwer|zxcv|hjkl|jkl;|sdfg|dfgh|fghj|ghjk|wert|erty|rtyu|tyui|yuio|uiop|xcvb|cvbn|vbnm)/.test(t) || vowels / t.length < 0.12) bad++;
  }
  return bad > 0 && bad >= Math.ceil(tokens.filter((t) => t.length >= 3).length * 0.5);
}

const REAL = new Set(('made make makes mode more most mine mind made mean meant mood moon moss much must many maybe matter means '
  + 'about above after again against along already also always among another anyone anything around asked away awful '
  + 'baby back badly based became because become before began begin behind being below best better between beyond birds black blame blank blind blood board boat body bones book books bored born borrow both bottle bought brain bread break breath bring broke brother brown build built bunch '
  + 'cabin calls calm came camping candle carry catch cause chair chance change cheap check child chill choose chose class clean clear climb close clothes cloud coffee comes cookie could count couple course cousin cover crazy cream cried cross crowd cute '
  + 'daily dance dark dated dears death deep didnt doing done door doubt dozen drawn dream dress drink drive drove during '
  + 'each early earth easily eaten eight either else empty ended enjoy enough entire even evening event every exact extra '
  + 'faced fact fair fairy fall false family fancy farm fast father fault feels fella felt fence fever field fight fills final finally find fine first five flat floor flower flowers fluffy folks food foot force forest forget forgot form found four fresh friday front fruit full fully funny '
  + 'games garden gather gave giant gift girls given gives glad glass going gone gonna grade grand grass great green grew ground group grown guess guest guitar '
  + 'habit hair half hand hands happen happened hard having head heard heart heavy held hello help here hers hiding high hill himself hold holds holiday home honest hope horse hours house huge human hundred hurry '
  + 'ideas inside instead into island itself '
  + 'joined joke judge juice jumped just keeps kept kids kind kinda kinds kitchen knew knows '
  + 'lady laid land large later laugh laughing learn least leave left legs lemon less letter level life light liked likes line lines lion list listen little lived lives living local lonely long longer looked looks loose lose lost lots loud loved lovely lower lucky lunch '
  + 'maam magic mail main major maker march marry match maths meal meant meet melody memory messy metal middle might miles milk minute miss model money month months morning mother mouse mouth move movie moving music myself '
  + 'named names nature near nearly need needs never news next nice night noise none normal north nose note notes nothing noticed novel number '
  + 'ocean offer office often older once only open order other others ours outside over owner '
  + 'paint paper parent park part party pass past paths pause peace people perfect perhaps person phone photo piano picked piece pizza place plain plane plans plant plate played player please plenty point pond pool poor popular power pretty price print prize problem proud pulled puppy purple pushed '
  + 'queen quick quiet quite '
  + 'rabbit race rainy raise ranch rather reach read ready real reason reds remember rest rich ride right river road rock rolled roof room rough round rule ruler '
  + 'sadly safe said same sand saved scared school score screen seat second seems seen send sense sent seven several shall shape share sharp sheep shelf shiny shirt shoes shop short should shout show shower shut sides sight sign silly simple since sister sitting size sleep slept slow small smell smile snack soft some song soon sorry sort sound south space speak special spend spent spoke spot spring stand star start state stay steps stick still stone stood stop store story straight strange street strong student study stuff such sugar summer super sure surprise sweet swim '
  + 'table taken takes talk talked tall taste taught teach teacher team tell tells test text than thank that their them then there these they thing things think third those though thought three threw through throw ticket tiger till time tiny today told tomorrow tonight took total touch town toys track train trees tried trip truck true trust truth trying turn twice '
  + 'uncle under until upon upset used useful using usual very visit voice wait waited wake walk walked wall want wanted warm wash watch water waves weird well went were west what whats wheel when where which while white whole whom whose wide wife wild will wind window winter wish with woke woman women wonder wood word words wore work worked world worry would write wrong wrote yard yeah year years yellow yesterday young your yours yourself').split(' '));

// ------------------------------------------------------------------ main entry
let VOCAB = null;
function vocab() {
  if (VOCAB) return VOCAB;
  VOCAB = new Set();
  for (const def of Object.values(INTENTS)) for (const k of Object.keys(def.kw)) if (!k.endsWith('_')) VOCAB.add(k);
  for (const k of Object.keys(SYN)) VOCAB.add(k);
  for (const f of FOODS) if (!f.includes(' ')) VOCAB.add(f);
  for (const w of COMMON) VOCAB.add(w);
  return VOCAB;
}

/** Analyse a player message. Returns ranked intents, entities and debug info. */
export function detect(text, { items = [] } = {}) {
  const raw = String(text || '').trim();
  let norm = normalize(raw);
  const isQuestion = /\?\s*$/.test(raw) || /^(what|why|how|who|where|when|which|do|does|did|can|could|would|will|are|is|should|have|has)\b/.test(norm);
  let tokens = norm.replace(/[?!]/g, ' ').split(' ').filter(Boolean);
  // typo correction against the known vocabulary
  const V = vocab(); const fixes = [];
  const normBeforeFix = tokens.join(' ');
  const capitalised = new Set((raw.match(/\b[A-Z][a-z]+/g) || []).map((w) => w.toLowerCase()));
  tokens = tokens.map((t) => {
    if (t.length < 5 || V.has(t) || V.has(stem(t)) || REAL.has(t) || REAL.has(stem(t)) || capitalised.has(t)) return t;
    let best = null, bestD = 9;
    const maxD = t.length >= 7 ? 2 : 1;
    for (const v of V) { if (Math.abs(v.length - t.length) > maxD) continue; const d = levenshtein(t, v, maxD); if (d < bestD) { bestD = d; best = v; if (d === 1 && maxD === 1) break; } }
    if (best && bestD <= maxD) { fixes.push(`${t}→${best}`); return best; }
    return t;
  });
  norm = tokens.join(' ');
  const canonToks = tokens.map((t) => canon(t));
  const stems = canonToks.map((t) => canon(stem(t)));
  // negation scope: up to 3 tokens after a negator
  const negated = new Array(tokens.length).fill(false);
  tokens.forEach((t, i) => { if (NEGATORS.has(t)) for (let k = i + 1; k <= i + 3 && k < tokens.length; k++) negated[k] = true; });
  const hasYou = /\byou\b|\byour\b|\byoure\b|\byourself\b/.test(norm);
  const hasI = /\bi\b|\bmy\b|\bme\b|\bim\b/.test(norm);

  const scores = {};
  const add = (k, v) => { scores[k] = (scores[k] || 0) + v; };
  const negNotes = [];
  for (const [name, def] of Object.entries(INTENTS)) {
    let s = 0;
    for (const [ph, w] of Object.entries(def.ph)) {
      if (!w) continue;
      const idx = (' ' + norm + ' ').indexOf(' ' + ph + ' ');
      if (idx >= 0) {
        // negation directly before the phrase ("i am not sad" is handled by the keyword path)
        const before = norm.slice(0, idx).split(' ').slice(-2);
        if (before.some((b) => NEGATORS.has(b)) && def.neg) { add(def.neg, w * 0.7); s -= w * 0.4; negNotes.push(`not "${ph}"`); }
        else s += w;
      }
    }
    for (let i = 0; i < tokens.length; i++) {
      const w = def.kw[stems[i]] ?? def.kw[canonToks[i]] ?? def.kw[tokens[i]];
      if (!w) continue;
      if (negated[i] && def.neg) { add(def.neg, w * 0.8); s -= w; negNotes.push(`not ${tokens[i]}`); }
      else if (negated[i]) s += w * 0.25;
      else s += w;
    }
    if (s > 0 && def.needYou && !hasYou && tokens.length > 2) s *= 0.55;
    if (s > 0 && def.mine && !hasI && tokens.length > 2) s *= 0.7;
    if (s > 0 && def.q && isQuestion) s += def.q;
    if (s > 0 && def.qOnly && !isQuestion) s *= 0.4;
    if (s !== 0) add(name, s);
  }
  // special detectors
  if (tokens.length && looksGibberish(norm, tokens) && Object.values(scores).every((v) => v < 1.5)) add('gibberish', 3);
  if (tokens.length === 1 && Object.values(scores).every((v) => v < 1.5)) add('oneword', 2.2);
  if (isQuestion && Object.values(scores).every((v) => v < 1.6)) add('question', 1.6);
  // pick
  const ranked = Object.entries(scores).filter(([, v]) => v > 0.9).map(([k, v]) => ({ intent: k, score: +v.toFixed(2), weighted: +(v * (PRIORITY[k] || 1)).toFixed(2) })).sort((a, b) => b.weighted - a.weighted);
  if (!ranked.length) ranked.push({ intent: 'catchall', score: 1, weighted: 1 });
  const entities = extractEntities(raw, normBeforeFix, items);
  const petFact = entities.facts.some((f) => f.type === 'has-named' || f.type === 'has');
  if (petFact) { const f = ranked.find((r) => r.intent === 'friends'); if (f) f.weighted += 1.5; else ranked.push({ intent: 'friends', score: 2, weighted: 2 }); ranked.sort((a, b) => b.weighted - a.weighted); }
  if (entities.foods.length && !petFact) { const f = ranked.find((r) => r.intent === 'food'); if (f) { f.weighted += 1.2; } else if (!ranked.some((r) => r.weighted > 2.6)) ranked.push({ intent: 'food', score: 1.8, weighted: 1.8 }); ranked.sort((a, b) => b.weighted - a.weighted); }
  if (entities.names.length && !ranked.find((r) => r.intent === 'tell_name')) ranked.unshift({ intent: 'tell_name', score: 3, weighted: 3.6 });
  // the player told us something about themselves and nothing stronger fired
  if (entities.facts.length && !petFact && ranked[0].weighted < 2.8 && !entities.names.length) ranked.unshift({ intent: 'share_fact', score: 2.8, weighted: 2.9 });
  const primary = ranked[0].intent;
  const secondary = ranked.find((r) => r.intent !== primary && r.weighted > 1.6 && !(FEELINGS.includes(r.intent) && FEELINGS.includes(primary)))?.intent || null;
  return { raw, norm, tokens, isQuestion, primary, secondary, ranked: ranked.slice(0, 6), entities, fixes, negations: negNotes };
}
