/* kit-2d voice library — ElevenLabs voice "Elliot - Light & Professional" (voice_id 8gNL8wXI7PQOc82yBLOg),
   model eleven_multilingual_v2. Generated once, saved here so other lessons can reuse them without spending credits.
   words = [text, start, end] in seconds (from ElevenLabs alignment) — used for lip-sync and karaoke highlighting.
   Load with <script src=".../kit-2d/voice/elliot/clips.js"></script>, then Voice.register(window.CLIPS). */
window.CLIPS = Object.assign(window.CLIPS || {}, (function () {
  var cs = document.currentScript, base = cs && cs.src ? cs.src.replace(/[^\/]*$/, '') : '';
  var m = {"drinks":{"text":"Drinks","words":[["Drinks",0,0.58]],"file":"drinks.mp3"},
  "food":{"text":"Food","words":[["Food",0.16,0.671]],"file":"food.mp3"},
  "hungry":{"text":"Hungry","words":[["Hungry",0.16,0.81]],"file":"hungry.mp3"},
  "thirsty":{"text":"Thirsty","words":[["Thirsty",0.16,0.775]],"file":"thirsty.mp3"},
  "water":{"text":"Water","words":[["Water",0.16,0.717]],"file":"water.mp3"},
  "orange-juice":{"text":"Orange juice","words":[["Orange",0.16,0.509],["juice",0.555,0.973]],"file":"orange-juice.mp3"},
  "tea":{"text":"Tea","words":[["Tea",0.16,0.671]],"file":"tea.mp3"},
  "lemonade":{"text":"Lemonade","words":[["Lemonade",0.16,0.799]],"file":"lemonade.mp3"},
  "cola":{"text":"Cola","words":[["Cola",0.16,0.741]],"file":"cola.mp3"},
  "chocolate":{"text":"Chocolate","words":[["Chocolate",0.16,0.787]],"file":"chocolate.mp3"},
  "cake":{"text":"Cake","words":[["Cake",0.16,0.647]],"file":"cake.mp3"},
  "salad":{"text":"Salad","words":[["Salad",0.16,0.718]],"file":"salad.mp3"},
  "cheese":{"text":"Cheese","words":[["Cheese",0.16,0.856]],"file":"cheese.mp3"},
  "talk":{"text":"Talk to your classmate!","words":[["Talk",0,0.267],["to",0.313,0.36],["your",0.406,0.499],["classmate",0.546,1.254]],"file":"talk.mp3"},
  "q-hungry":{"text":"Are you hungry?","words":[["Are",0.16,0.311],["you",0.346,0.439],["hungry",0.52,1.031]],"file":"q-hungry.mp3"},
  "q-thirsty":{"text":"Are you thirsty?","words":[["Are",0.16,0.346],["you",0.381,0.474],["thirsty",0.555,1.205]],"file":"q-thirsty.mp3"},
  "a-not-hungry":{"text":"No, I'm not. I'm thirsty.","words":[["No",0.16,0.438],["I'm",0.461,0.601],["not",0.659,0.961],["I'm",1.042,1.239],["thirsty",1.309,1.913]],"file":"a-not-hungry.mp3"},
  "a-not-thirsty":{"text":"No, I'm not. I'm hungry.","words":[["No",0.16,0.427],["I'm",0.462,0.602],["not",0.66,0.961],["I'm",1.136,1.333],["hungry",1.391,1.89]],"file":"a-not-thirsty.mp3"},
  "a-yes":{"text":"Yes, I am.","words":[["Yes",0.16,0.695],["I",0.845,0.938],["am",1.066,1.449]],"file":"a-yes.mp3"},
  "here-water":{"text":"Here is some water.","words":[["Here",0.16,0.397],["is",0.427,0.501],["some",0.531,0.687],["water",0.717,1.216]],"file":"here-water.mp3"},
  "here-orange-juice":{"text":"Here is some orange juice.","words":[["Here",0.16,0.409],["is",0.439,0.502],["some",0.532,0.688],["orange juice",0.718,1.519]],"file":"here-orange-juice.mp3"},
  "here-tea":{"text":"Here is some tea.","words":[["Here",0.16,0.397],["is",0.427,0.49],["some",0.52,0.687],["tea",0.717,1.17]],"file":"here-tea.mp3"},
  "here-lemonade":{"text":"Here is some lemonade.","words":[["Here",0.16,0.408],["is",0.438,0.513],["some",0.543,0.698],["lemonade",0.728,1.344]],"file":"here-lemonade.mp3"},
  "here-cola":{"text":"Here is some cola.","words":[["Here",0.16,0.443],["is",0.473,0.56],["some",0.59,0.768],["cola",0.798,1.344]],"file":"here-cola.mp3"},
  "here-chocolate":{"text":"Here is some chocolate.","words":[["Here",0.16,0.42],["is",0.45,0.548],["some",0.578,0.757],["chocolate",0.787,1.344]],"file":"here-chocolate.mp3"},
  "here-cake":{"text":"Here is some cake.","words":[["Here",0.16,0.397],["is",0.427,0.501],["some",0.531,0.699],["cake",0.729,1.147]],"file":"here-cake.mp3"},
  "here-salad":{"text":"Here is some salad.","words":[["Here",0.16,0.374],["is",0.404,0.467],["some",0.497,0.676],["salad",0.706,1.159]],"file":"here-salad.mp3"},
  "here-cheese":{"text":"Here is some cheese.","words":[["Here",0.16,0.397],["is",0.427,0.49],["some",0.52,0.699],["cheese",0.729,1.298]],"file":"here-cheese.mp3"},
  "thanks":{"text":"Thank you!","words":[["Thank",0.16,0.439],["you",0.497,0.729]],"file":"thanks.mp3"},
  "well-done":{"text":"Well done!","words":[["Well",0.16,0.404],["done",0.474,1.054]],"file":"well-done.mp3"}};
  for (var k in m) if (!m[k].src) m[k].src = base + m[k].file;
  return m;
})());
