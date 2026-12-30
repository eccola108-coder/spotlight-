'use strict';
// The test itself: words, order and marks as in the Test Booklet, pages 39-42
// What only this variant has: its name, its pages in the booklet, the story and the photos
const TEST={letter:'B',key:'spotlight6-test5b-v1',from:39,binCols:2,
 story:'This <i>e.g.</i> <i><b>is</b></i> <b>(be)</b> Mandy Lambert and her mother, Liz. They {26} from Barnsley. Everyone says Mandy {27} like Liz. In the picture, she {28} on a boat. Mandy and Liz {29} and they {30} a great time.',
 E:{alt:'Mandy and her mother Liz on a boat',size:'1055/720'},H:{alt:'Claire in a party hat with her friend',size:'1/1'},
 example:['What is Claire wearing?','Her favourite T-shirt.']};
const chapters=[
['A','Vocabulary','Fill in the correct word.',1,10,1],
['B','Vocabulary','Underline the correct word.',11,15,1],
['C','Vocabulary','Choose the correct item.',16,20,2],
['D','Grammar','Underline the correct word.',21,25,1],
['E','Grammar','Write the correct form of the verb in brackets.',26,30,2],
['F','Grammar','Put the words in the correct order to make sentences.',31,35,2],
['G','Everyday English','Match the questions to the responses.',36,40,2],
['H','Reading','Read the text and answer the questions.',41,45,2],
['I','Listening','For questions 46–50, listen and tick the correct box.',46,50,2]
].map(([id,title,task,from,to,per],ix)=>({id,title,task,from,to,per,ix,max:(to-from+1)*per,ids:Array.from({length:to-from+1},(_,i)=>from+i)}));
const bank=['dusting','cake','phone','decorations','homework','celebrate','fireworks','tea','gardening','flowers','costumes'];
const blanks=['The room looks lovely with all the _ on the walls.','Can I make a _ call?','The living room is dirty. We must do some _.','I’m sorry. I can’t go out tonight because I’m doing my _.','Mum is making a _ for my birthday!','At Halloween, we all wear strange _.','Susan is doing the _. She loves plants and flowers.','He loves to watch the _ in the sky on Guy Fawkes’ Night.','Are you thirsty? Molly is making some _.','He gives his mother _ on her birthday.'];
const two={
11:['They _ wreaths at this time of year.','do','make'],12:['Dad _ a special dish on his birthday.','does','makes'],13:['Please _ the dusting today.','do','make'],14:['She is _ the washing-up.','doing','making'],15:['Mum is _ the shopping.','doing','making'],
21:['They _ having a party.','is','are'],22:['She _ washing the car.','is','are'],23:['They _ watching a film.','is','are'],24:['_ she listening to the radio?','Is','Are'],25:['_ you eating my sandwich?','Is','Are']};
const three=[['The house is very messy. You can help me to …… up.','work','take','clean'],['On New Year’s Day, we like to …… TV.','listen','watch','eat'],['This is a great game. Why don’t you …… in?','join','go','come'],['She wants to play a game of …… chairs.','talented','musical','dramatic'],['I love it when we …… gifts.','exchange','lose','return']];
const verbs=['be','look','sit','smile','have'];
// the answers to E, mixed: the keyboard is not needed
const answersE=['is sitting','are having','looks','are smiling','are'];
const prompts=['are/wearing/what/they?','is/guitar/not/Susan/today/playing/the.','the/eating/is/why/not/sandwiches/he?','watching/not/Brian/is/TV.','they/enjoying/their/holiday/are?'];
const matchQ=['Do you like the party?','What do you have in mind?','Would you like to include a card?','What are the sandwiches like?','Are you doing anything at the moment?'];
const matchA=['Yes, please. I have it ready.','A dozen white roses.','Yes, it’s fantastic.','No, not really.','They’re horrible.','Yes, we are.'];
const story='This is a picture of my sister at her birthday party. Her name is Claire and in this picture [41:she is wearing her favourite <span class="nb">T-shirt</span> and a party hat]. Our house is full of decorations and Claire is having a great time. [42:She is laughing with her friends.] [43:They are eating sandwiches] and [44:everybody is listening to happy music]. You can’t see our parents in this picture because [45:they are in the kitchen]. They are making all the food and drinks.';
const reading=['What kind of hat is Claire wearing?','What is Claire doing?','What are Claire’s friends eating?','What is everybody listening to?','Where are Claire’s parents?'];
// the answers to H, mixed
const answersH=['Sandwiches.','In the kitchen.','A party hat.','Laughing with her friends.','Happy music.'];
const soundQ=[['What is Marian doing to prepare for the party?','making the decorations','doing the dusting','doing the shopping'],['What is Gladys buying Brenda for her birthday?','a necklace','a watch','a handbag'],['What is Ian wearing?','a T-shirt','a suit','a tie'],['What is Leroy taking to the party?','sandwiches','a cake','soft drinks'],['What is the weather like in Wigan today?','snowy','sunny','rainy'],['What date is the festival?','17 November','18 November','21 March']];
const marks=[0,43.18,86.72,122.82,159.41,189.89];   // where the example and each question begin in the recording
const letters='ABCDEF';
const solutions=[null,'decorations','phone','dusting','homework','cake','costumes','gardening','fireworks','tea','flowers','make','makes','do','doing','doing','C','B','A','B','A','are','is','are','Is','Are','are','looks','is sitting','are smiling','are having',
'What are they wearing?','Susan is not playing the guitar today.','Why is he not eating the sandwiches?','Brian is not watching TV.','Are they enjoying their holiday?','C','B','A','E','D','A party hat.','Laughing with her friends.','Sandwiches.','Happy music.','In the kitchen.','B','A','B','C','B'];
const also={32:'Today Susan is not playing the guitar.'};

// Why it is so: the sentence, its Russian, the reason, and what is wrong with the other choices
const doMake='<b>do</b> — выполняем дело, работу. <b>make</b> — создаём что-то новое.',beRule='<b>I am</b>, <b>he / she / it is</b>, <b>we / you / they are</b>.',now='Прямо сейчас: <b>am / is / are</b> + глагол с <b>-ing</b>.',usual=' говорят о том, что бывает обычно.';
const why={
1:['','Комната очень красивая со всеми этими украшениями на стенах.','<b>on the walls</b> — на стенах. Стены украшают к празднику.',{flowers:'Цветы нужны в предложении 10: их дарят маме.'}],
2:['','Можно мне позвонить?','<b>make a phone call</b> — позвонить. Это выражение запоминают целиком.'],
3:['','В гостиной грязно. Нам нужно вытереть пыль.','<b>dirty</b> — грязный. Когда в комнате грязно, вытирают пыль: <b>do some dusting</b>.',{gardening:'<b>gardening</b> — работа в саду, а грязно в гостиной.'}],
4:['','Извини. Я не могу пойти гулять сегодня вечером, потому что делаю уроки.','<b>do my homework</b> — делать домашнее задание. Из-за уроков остаются дома.'],
5:['','Мама печёт торт на мой день рождения!','<b>for my birthday</b> — на день рождения. К нему пекут торт: <b>make a cake</b>.',{tea:'Перед <b>tea</b> не ставят <b>a</b>. Чай нужен в предложении 9: там хотят пить.'}],
6:['','На Хэллоуин мы все надеваем необычные костюмы.','<b>wear</b> — носить, надевать. Из всех слов надеть можно только <b>costumes</b>.'],
7:['','Сьюзан работает в саду. Она любит растения и цветы.','<b>do the gardening</b> — ухаживать за садом. Подсказка дальше: она любит растения и цветы.',{dusting:'<b>dusting</b> — вытирать пыль. А Сьюзан любит растения и цветы, значит она в саду.'}],
8:['','Он любит смотреть салют в небе в Ночь Гая Фокса.','Подсказка — <b>in the sky</b>, в небе. Там мы видим салют.'],
9:['','Хотите пить? Молли делает чай.','<b>thirsty</b> — хочется пить. Из всех слов напиток только один: <b>tea</b>.',{cake:'<b>thirsty</b> — хочется пить, а торт едят. Торт нужен в предложении 5.'}],
10:['','Он дарит маме цветы на день рождения.','Перед пропуском нет <b>a</b>, значит предметов несколько. Маме дарят цветы.',{cake:'Перед <b>cake</b> нужно <b>a</b>, а его здесь нет.',decorations:'Украшения висят на стенах, они нужны в предложении 1.'}],
11:['','В это время года они делают венки.','Венки мастерят своими руками. Появляется новая вещь.'],
12:['','Папа готовит особое блюдо на свой день рождения.','Блюда ещё не было. Папа готовит, и оно появляется.'],
13:['','Пожалуйста, вытри сегодня пыль.','Вытирать пыль — домашняя работа. Новая вещь не появляется.'],
14:['','Она моет посуду.','Мыть посуду — домашняя работа. Тарелки уже есть, мы их только моем.'],
15:['','Мама делает покупки.','Покупки — это дело, которое надо выполнить. Мы ничего не создаём.'],
16:['','В доме большой беспорядок. Ты можешь помочь мне убраться.','<b>clean up</b> — убраться, навести порядок. Подсказка — <b>messy</b>, в беспорядке.',{A:'<b>work</b> — работать. С <b>up</b> оно не значит «убраться».',B:'<b>take up</b> — начать чем-то заниматься, например спортом.'}],
17:['','В первый день Нового года мы любим смотреть телевизор.','<b>watch TV</b> — смотреть телевизор.',{A:'<b>listen</b> — слушать, и после него нужно <b>to</b>: listen to music.',C:'<b>eat</b> — есть. Телевизор не едят.'}],
18:['','Это отличная игра. Почему бы тебе не поиграть с нами?','<b>join in</b> — присоединиться, включиться в игру.',{B:'<b>go in</b> — войти внутрь, например в дом.',C:'<b>come in</b> — войти. «Can I come in?» спрашивают у двери.'}],
19:['','Она хочет поиграть в музыкальные стулья.','<b>musical chairs</b> — игра на празднике: музыка смолкла, и надо успеть сесть на стул.',{A:'<b>talented</b> — талантливый. Так говорят о людях.',C:'<b>dramatic</b> — драматический. Игры с таким названием нет.'}],
20:['','Я очень люблю, когда мы обмениваемся подарками.','<b>exchange gifts</b> — обмениваться подарками.',{B:'<b>lose</b> — терять. Терять подарки совсем не весело.',C:'<b>return</b> — возвращать. Возвращать подарки совсем не весело.'}],
21:['','У них вечеринка.','<b>They</b> — их несколько, значит <b>are</b>.'],
22:['','Она моет машину.','<b>She</b> — она одна, значит <b>is</b>.'],
23:['','Они смотрят фильм.','<b>They</b> — их несколько, значит <b>are</b>.'],
24:['','Она слушает радио?','<b>she</b> — она одна, значит <b>Is</b>. Это вопрос, поэтому <b>Is</b> стоит впереди.'],
25:['','Ты ешь мой бутерброд?','С <b>you</b> всегда <b>are</b>. Это вопрос, поэтому <b>Are</b> стоит впереди.'],
26:['They are from Barnsley.','Они из Барнсли.','Их двое, значит <b>are</b>. Они оттуда родом, это факт, поэтому без <b>-ing</b>.'],
27:['Everyone says Mandy looks like Liz.','Все говорят, что Мэнди похожа на Лиз.','<b>look like</b> — быть похожим. Это не действие, поэтому без <b>-ing</b>. Мэнди одна, значит на конце <b>-s</b>: <b>looks</b>.'],
28:['In the picture, she is sitting on a boat.','На фотографии она сидит в лодке.',now+' <b>In the picture</b> — на фото, это происходит сейчас. Она одна, значит <b>is</b>. В <b>sit</b> буква t удваивается.'],
29:['Mandy and Liz are smiling.','Мэнди и Лиз улыбаются.',now+' Это тоже видно на фото. Их двое, значит <b>are</b>. В <b>smile</b> буква e выпадает: <b>smiling</b>.'],
30:['They are having a great time.','Они отлично проводят время.',now+' <b>have a great time</b> — веселиться. Это действие, поэтому <b>-ing</b> можно. Их двое, значит <b>are</b>. В <b>have</b> буква e выпадает.'],
31:['','Во что они одеты?','Вопрос: сначала <b>What</b>, потом <b>are</b>, потом <b>they</b> и глагол с <b>-ing</b>.'],
32:['','Сьюзан сегодня не играет на гитаре.','Сначала кто: <b>Susan</b>. Потом <b>is + not</b> и глагол с <b>-ing</b>. Слово <b>today</b> стоит в конце, а можно и в самом начале: <b>Today Susan is not …</b>'],
33:['','Почему он не ест бутерброды?','Вопрос: сначала <b>Why</b>, потом <b>is</b>, потом <b>he + not</b> и глагол с <b>-ing</b>.'],
34:['','Брайан не смотрит телевизор.','Сначала кто: <b>Brian</b>. Потом <b>is + not</b>, глагол с <b>-ing</b> и в конце что: <b>TV</b>.'],
35:['','Им нравятся их каникулы?','Вопрос без вопросительного слова: <b>Are</b> стоит впереди, потом <b>they</b> и глагол с <b>-ing</b>.'],
36:['','Вам нравится праздник? — Да, он великолепный.','На вопрос <b>Do you …?</b> отвечают «да» или «нет». Слово <b>it</b> — это праздник.',{D:'Этот ответ нужен вопросу 40: там спрашивают, заняты ли вы.',A:'Здесь ничего не предлагают, поэтому <b>please</b> не нужно.',E:'<b>They’re</b> говорят о нескольких предметах, а праздник один.'}],
37:['','Что вы хотите? — Дюжину белых роз.','<b>What do you have in mind?</b> — так спрашивает продавец цветов. Покупатель называет цветы.'],
38:['','Хотите добавить открытку? — Да, пожалуйста. Она у меня готова.','<b>Would you like …?</b> — вам предлагают. Вежливый ответ: <b>Yes, please</b>. Слово <b>it</b> — это открытка.',{C:'<b>it’s fantastic</b> — так хвалят праздник, это ответ на вопрос 36.',D:'Так отвечают на вопрос <b>Are you …?</b>'}],
39:['','Как бутерброды? — Они ужасные.','<b>What are … like?</b> — какие они? Бутербродов несколько, поэтому <b>They’re</b>.',{C:'<b>it’s</b> говорят об одном предмете, а бутербродов несколько.'}],
40:['','Вы сейчас чем-нибудь заняты? — Нет, не особенно.','На вопрос <b>Are you …?</b> отвечают «да» или «нет».',{A:'Здесь ничего не предлагают, поэтому <b>please</b> не нужно.',C:'<b>it’s fantastic</b> — так хвалят праздник, а здесь спрашивают, заняты ли вы.'}],
41:['','Какая шляпа на Клэр? — Праздничный колпак.','В тексте: <b>she is wearing her favourite T-shirt and a party hat</b>.'],
42:['','Что делает Клэр? — Смеётся вместе с друзьями.','В тексте: <b>She is laughing with her friends</b>.'],
43:['','Что едят друзья Клэр? — Бутерброды.','В тексте: <b>They are eating sandwiches</b>.'],
44:['','Что все слушают? — Весёлую музыку.','В тексте: <b>everybody is listening to happy music</b>.'],
45:['','Где родители Клэр? — На кухне.','В тексте: <b>they are in the kitchen</b>.'],
46:['No, that’s my handbag. I’m buying her this <u>lovely watch</u>.','Нет, это моя сумочка. Я покупаю ей эти красивые часы.'],
47:['Why? That <u>T-shirt</u> looks great. — Thanks, but my boss likes me to wear a suit and a tie.','Зачем? Эта футболка отлично смотрится. — Спасибо, но начальнику нравится, когда я в костюме и галстуке. Сейчас на Иэне футболка.'],
48:['Well, Jane is making some sandwiches and I’m <u>bringing a cake</u>.','Джейн делает бутерброды, а я несу торт.'],
49:['But it’s summer, Alan! — I know. That’s why it’s <u>raining</u>.','Но сейчас лето, Алан! — Знаю. Поэтому и идёт дождь. Снег там идёт зимой.'],
50:['No, it <u>starts on the 18th</u> and finishes on the 21st.','Нет, он начинается 18-го и заканчивается 21-го.']};
