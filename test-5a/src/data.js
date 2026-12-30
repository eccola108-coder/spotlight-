'use strict';
// The test itself: words, order and marks as in the Test Booklet, pages 35-38
const chapters=[
['A','Vocabulary','Fill in the correct word.',1,10,1],
['B','Vocabulary','Underline the correct word.',11,15,1],
['C','Vocabulary','Choose the correct item.',16,20,2],
['D','Grammar','Underline the correct word.',21,25,1],
['E','Grammar','Write the correct form of the verb in brackets.',26,30,2],
['F','Grammar','Put the words in the correct order to make sentences.',31,35,2],
['G','Everyday English','Match the responses to the questions.',36,40,2],
['H','Reading','Read the text and answer the questions.',41,45,2],
['I','Listening','For questions 46–50, listen and tick the correct box.',46,50,2]
].map(([id,title,task,from,to,per],ix)=>({id,title,task,from,to,per,ix,max:(to-from+1)*per,ids:Array.from({length:to-from+1},(_,i)=>from+i)}));
const bank=['fireworks','special dish','gardening','flowers','costumes','celebrate','dusting','cake','phone','decorations','homework'];
const blanks=['At Halloween, we all wear strange _.','Ian is doing the _. He loves plants and flowers.','She loves to watch the _ in the sky on Guy Fawkes’ Night.','Myra is making a _ for dinner tonight.','He gives his mother _ on her birthday.','The room looks lovely with all the _ on the walls.','Can I make a _ call?','The living room is dirty. We must do some _.','I’m sorry. I can’t go out tonight because I’m doing my _.','Mum is making a _ for my birthday!'];
const two={
11:['It’s your turn to _ the dusting.','do','make'],12:['I don’t want to _ the washing-up.','do','make'],13:['Help your Dad _ the shopping.','do','make'],14:['Mum is _ a special dish.','doing','making'],15:['They are _ wreaths.','doing','making'],
21:['He _ washing the car.','is','are'],22:['We _ having a party.','is','are'],23:['I _ eating a sandwich.','is','am'],24:['_ they watching TV?','Is','Are'],25:['_ she listening to music?','Is','Are']};
const three=[['On St Patrick’s Day, we like to …… the parade.','listen','watch','eat'],['That looks like a great game. Can I …… in?','join','go','come'],['After the party you can help me to …… up.','work','take','clean'],['It’s great fun when we …… gifts.','exchange','lose','return'],['Let’s play a game of …… chairs.','talented','musical','dramatic']];
const verbs=['be','have','sit','hold','have'];
// ready forms to choose from: the keyboard is not needed
const forms={26:['is','are','am'],27:['has','are having','have'],28:['is sitting','sits','are sitting'],29:['holds','is hold','is holding'],30:['is having','are having','have']};
const prompts=['is/wearing/what/she?','watching/not/Susan/is/a/film.','you/enjoying/your/holiday/are?','is/drums/not/Cynthia/today/playing/the.','the/eating/are/why/not/sandwiches/they?'];
const matchQ=['What do you think of the party?','Are you doing anything at the moment?','What do you have in mind?','What are the sandwiches like?','Would you like to include a card?'];
const matchA=['A dozen white roses.','No, not really.','It’s brilliant.','Yes, please. I have it ready.','They’re horrible.','Yes, we are.'];
const story='This is a picture of my brother at his birthday party. His name is Paul and in this picture [41:he is wearing his favourite T-shirt and a party hat]. Our house is full of decorations and Paul is having a great time. [42:He is blowing a party horn and drinking some orange juice.] [43:His friends are eating sandwiches] and [44:everybody is listening to happy music]. You can’t see our parents in this picture because [45:they are in the kitchen]. They are making all the food and drinks.';
const reading=['What kind of hat is Paul wearing?','What is Paul drinking?','What are Paul’s friends eating?','What is everybody listening to?','Where are Paul’s parents?'];
// five answers and two that do not fit
const answersH=['In the kitchen.','Orange juice.','A party horn.','Happy music.','A party hat.','In the picture.','Sandwiches.'];
const soundQ=[['What is Marian doing to prepare for the party?','making the decorations','doing the dusting','doing the shopping'],['What is Gladys buying Brenda for her birthday?','a necklace','a watch','a handbag'],['What is Ian wearing?','a T-shirt','a suit','a tie'],['What is Leroy taking to the party?','sandwiches','a cake','soft drinks'],['What is the weather like in Wigan today?','snowy','sunny','rainy'],['What date is the festival?','17 November','18 November','21 March']];
const marks=[0,55.78,99.32,135.42,172.01,202.49],soundEnd=237.7;   // where each question begins in the recording
const letters='ABCDEF';
const solutions=[null,'costumes','gardening','fireworks','special dish','flowers','decorations','phone','dusting','homework','cake','do','do','do','making','making','B','A','C','A','B','is','are','am','Are','Is','are','have','is sitting','is holding','are having',
'What is she wearing?','Susan is not watching a film.','Are you enjoying your holiday?','Cynthia is not playing the drums today.','Why are they not eating the sandwiches?','C','B','A','E','D','A party hat.','Orange juice.','Sandwiches.','Happy music.','In the kitchen.','B','A','B','C','B'];
const also={34:'Today Cynthia is not playing the drums.'};

// Why it is so: the sentence, its Russian, the reason, and what is wrong with the other choices
const doMake='<b>do</b> — выполняем дело, работу. <b>make</b> — создаём что-то новое.',beRule='<b>I am</b>, <b>he / she / it is</b>, <b>we / you / they are</b>.',now='Прямо сейчас: <b>am / is / are</b> + глагол с <b>-ing</b>.',usual=' говорят о том, что бывает обычно.';
const why={
1:['','На Хэллоуин мы все надеваем необычные костюмы.','<b>wear</b> — носить, надевать. Из всех слов надеть можно только <b>costumes</b>.'],
2:['','Иэн работает в саду. Он любит растения и цветы.','<b>do the gardening</b> — ухаживать за садом. Подсказка дальше: он любит растения и цветы.'],
3:['','Она любит смотреть салют в небе в Ночь Гая Фокса.','Подсказка — <b>in the sky</b>, в небе. Там мы видим салют.'],
4:['','Майра готовит особое блюдо на сегодняшний ужин.','<b>for dinner</b> — на ужин. К ужину готовят блюдо.',{cake:'Торт нужен в предложении 10: его пекут на день рождения.'}],
5:['','Он дарит маме цветы на день рождения.','Перед пропуском нет <b>a</b>, значит предметов несколько. Маме дарят цветы.',{cake:'Перед <b>cake</b> нужно <b>a</b>, а его здесь нет.',decorations:'Украшения висят на стенах, они нужны в предложении 6.'}],
6:['','Комната очень красивая со всеми этими украшениями на стенах.','<b>on the walls</b> — на стенах. Стены украшают к празднику.',{flowers:'Цветы нужны в предложении 5: их дарят маме.'}],
7:['','Можно мне позвонить?','<b>make a phone call</b> — позвонить. Это выражение запоминают целиком.'],
8:['','В гостиной грязно. Нам нужно вытереть пыль.','<b>dirty</b> — грязный. Когда в комнате грязно, вытирают пыль: <b>do some dusting</b>.',{gardening:'<b>gardening</b> — работа в саду, а грязно в гостиной.'}],
9:['','Извини. Я не могу пойти гулять сегодня вечером, потому что делаю уроки.','<b>do my homework</b> — делать домашнее задание. Из-за уроков остаются дома.'],
10:['','Мама печёт торт на мой день рождения!','<b>for my birthday</b> — на день рождения. К нему пекут торт: <b>make a cake</b>.',{'special dish':'Особое блюдо нужно в предложении 4: его готовят на ужин.'}],
11:['','Твоя очередь вытирать пыль.','Вытирать пыль — домашняя работа. Новая вещь не появляется.'],
12:['','Я не хочу мыть посуду.','Мыть посуду — домашняя работа. Тарелки уже есть, мы их только моем.'],
13:['','Помоги папе сходить за покупками.','Покупки — это дело, которое надо выполнить. Мы ничего не создаём.'],
14:['','Мама готовит особое блюдо.','Блюда ещё не было. Мама готовит, и оно появляется.'],
15:['','Они делают венки.','Венки мастерят своими руками. Появляется новая вещь.'],
16:['','В День святого Патрика мы любим смотреть парад.','<b>watch</b> — смотреть на то, что движется. Парад смотрят.',{A:'<b>listen</b> — слушать, и после него нужно <b>to</b>: listen to music.',C:'<b>eat</b> — есть. Парад не едят.'}],
17:['','Кажется, это отличная игра. Можно мне с вами?','<b>join in</b> — присоединиться, включиться в игру.',{B:'<b>go in</b> — войти внутрь, например в дом.',C:'<b>come in</b> — войти. «Can I come in?» спрашивают у двери.'}],
18:['','После праздника ты можешь помочь мне убраться.','<b>clean up</b> — убраться, навести порядок.',{A:'<b>work</b> — работать. С <b>up</b> оно не значит «убраться».',B:'<b>take up</b> — начать чем-то заниматься, например спортом.'}],
19:['','Очень весело, когда мы обмениваемся подарками.','<b>exchange gifts</b> — обмениваться подарками.',{B:'<b>lose</b> — терять. Терять подарки совсем не весело.',C:'<b>return</b> — возвращать. Возвращать подарки совсем не весело.'}],
20:['','Давайте поиграем в музыкальные стулья.','<b>musical chairs</b> — игра на празднике: музыка смолкла, и надо успеть сесть на стул.',{A:'<b>talented</b> — талантливый. Так говорят о людях.',C:'<b>dramatic</b> — драматический. Игры с таким названием нет.'}],
21:['','Он моет машину.','<b>He</b> — он один, значит <b>is</b>.'],
22:['','У нас вечеринка.','<b>We</b> — нас несколько, значит <b>are</b>.'],
23:['','Я ем бутерброд.','С <b>I</b> всегда <b>am</b>.'],
24:['','Они смотрят телевизор?','<b>they</b> — их несколько, значит <b>Are</b>. Это вопрос, поэтому <b>Are</b> стоит впереди.'],
25:['','Она слушает музыку?','<b>she</b> — она одна, значит <b>Is</b>. Это вопрос, поэтому <b>Is</b> стоит впереди.'],
26:['They are from Scunthorpe.','Они из Сканторпа.','Их двое, значит <b>are</b>. Они оттуда родом, это факт, поэтому без <b>-ing</b>.',{is:'<b>is</b> — когда кто-то один: he, she, it.',am:'<b>am</b> — только с <b>I</b>.'}],
27:['Craig and Claire have the same blond hair and blue eyes.','У Крейга и Клэр одинаковые светлые волосы и голубые глаза.','<b>have</b> здесь — «иметь». Это не действие, поэтому без <b>-ing</b>. Их двое, значит <b>have</b>.',{has:'<b>has</b> — когда кто-то один: he, she, it.','are having':'Когда <b>have</b> значит «иметь», <b>-ing</b> не добавляют.'}],
28:['In the picture, Craig is sitting on a swing.','На фотографии Крейг сидит на качелях.',now+' <b>In the picture</b> — на фото, это происходит сейчас. Крейг один, значит <b>is</b>. В <b>sit</b> буква t удваивается.',{sits:'<b>sits</b>'+usual,'are sitting':'<b>are</b> — когда их несколько, а Крейг один.'}],
29:['Claire is holding him.','Клэр держит его.',now+' Это тоже видно на фото. Клэр одна, значит <b>is</b>.',{holds:'<b>holds</b>'+usual,'is hold':'После <b>is</b> не хватает <b>-ing</b>.'}],
30:['They are having a great time.','Они отлично проводят время.',now+' <b>have a great time</b> — веселиться. Это действие, поэтому <b>-ing</b> можно. Их двое, значит <b>are</b>.',{'is having':'<b>is</b> — когда кто-то один, а их двое.',have:'<b>have</b> здесь'+usual}],
31:['','Во что она одета?','Вопрос: сначала <b>What</b>, потом <b>is</b>, потом <b>she</b> и глагол с <b>-ing</b>.'],
32:['','Сьюзан не смотрит фильм.','Сначала кто: <b>Susan</b>. Потом <b>is + not</b>, глагол с <b>-ing</b> и в конце что: <b>a film</b>.'],
33:['','Тебе нравятся твои каникулы?','Вопрос без вопросительного слова: <b>Are</b> стоит впереди, потом <b>you</b> и глагол с <b>-ing</b>.'],
34:['','Синтия сегодня не играет на барабанах.','Сначала кто: <b>Cynthia</b>. Потом <b>is + not</b> и глагол с <b>-ing</b>. Слово <b>today</b> стоит в конце, а можно и в самом начале: <b>Today Cynthia is not …</b>'],
35:['','Почему они не едят бутерброды?','Вопрос: сначала <b>Why</b>, потом <b>are</b>, потом <b>they + not</b> и глагол с <b>-ing</b>.'],
36:['','Как вам праздник? — Он великолепный.','<b>What do you think of …?</b> — спрашивают ваше мнение. Праздник один, поэтому ответ начинается с <b>It’s</b>.',{E:'<b>They’re</b> говорят о нескольких предметах, а праздник один.'}],
37:['','Вы сейчас чем-нибудь заняты? — Нет, не особенно.','На вопрос <b>Are you …?</b> отвечают «да» или «нет».',{D:'Здесь ничего не предлагают, поэтому <b>please</b> не нужно.'}],
38:['','Что вы хотите? — Дюжину белых роз.','<b>What do you have in mind?</b> — так спрашивает продавец цветов. Покупатель называет цветы.'],
39:['','Как бутерброды? — Они ужасные.','<b>What are … like?</b> — какие они? Бутербродов несколько, поэтому <b>They’re</b>.',{C:'<b>It’s</b> говорят об одном предмете, а бутербродов несколько.'}],
40:['','Хотите добавить открытку? — Да, пожалуйста. Она у меня готова.','<b>Would you like …?</b> — вам предлагают. Вежливый ответ: <b>Yes, please</b>. Слово <b>it</b> — это открытка.',{B:'Так отвечают на вопрос <b>Are you …?</b>'}],
41:['','Какая шляпа на Поле? — Праздничный колпак.','В тексте: <b>he is wearing his favourite T-shirt and a party hat</b>.',{'A party horn.':'<b>party horn</b> — праздничная дудочка, в неё дуют.'}],
42:['','Что пьёт Пол? — Апельсиновый сок.','В тексте: <b>drinking some orange juice</b>.'],
43:['','Что едят друзья Пола? — Бутерброды.','В тексте: <b>His friends are eating sandwiches</b>.'],
44:['','Что все слушают? — Весёлую музыку.','В тексте: <b>everybody is listening to happy music</b>.',{'A party horn.':'В дудочку дует Пол, а слушают все музыку.'}],
45:['','Где родители Пола? — На кухне.','В тексте: <b>they are in the kitchen</b>.',{'In the picture.':'В тексте: <b>You can’t see our parents in this picture</b>. На фотографии их нет.'}],
46:['No, that’s my handbag. I’m buying her this <u>lovely watch</u>.','Нет, это моя сумочка. Я покупаю ей эти красивые часы.'],
47:['Why? That <u>T-shirt</u> looks great. — Thanks, but my boss likes me to wear a suit and a tie.','Зачем? Эта футболка отлично смотрится. — Спасибо, но начальнику нравится, когда я в костюме и галстуке. Сейчас на Иэне футболка.'],
48:['Well, Jane is making some sandwiches and I’m <u>bringing a cake</u>.','Джейн делает бутерброды, а я несу торт.'],
49:['But it’s summer, Alan! — I know. That’s why it’s <u>raining</u>.','Но сейчас лето, Алан! — Знаю. Поэтому и идёт дождь. Снег там идёт зимой.'],
50:['No, it <u>starts on the 18th</u> and finishes on the 21st.','Нет, он начинается 18-го и заканчивается 21-го.']};
