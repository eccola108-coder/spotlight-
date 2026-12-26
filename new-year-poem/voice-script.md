# Текст для озвучки: It’s New Year’s Day!

Один голос, тёплый и озорной: мальчик (или рассказчик), который верит в каждый свой план.
Британский английский. Обычный спокойный темп, около 3 слов в секунду; готовую запись не растягивать. Пауза между строчками 0,6–0,85 с, между куплетами 1,2–1,5 с.
Каждая строчка записывается отдельным файлом: `voice/L01.mp3` … `voice/L20.mp3`. Ударные слова выделены.

| Файл | Текст | Как читать |
|---|---|---|
| L01 | **Hurray! Hurray!** It’s New Year’s **Day!** | радостно, после каждого Hurray короткая пауза |
| L02 | The **day** we start a**new**. | мягко, спокойно, /əˈnjuː/ |
| L03 | So **this** year I’ve de**cid**ed | серьёзно, голос вверх: сейчас будет сюрприз |
| L04 | To be**come** a kanga**roo**. | весело, с гордостью |
| L05 | Or **may**be I will learn to **fly**, | мечтательно |
| L06 | Or **how** to walk through **walls**, | таинственно, тише |
| L07 | Or **how** to turn in**vis**ible, | почти шёпотом |
| L08 | Or **surf wa**terfalls. | громче, с восторгом |
| L09 | I’ll **make** myself e**las**tic | тянуть слово elastic: e-laaas-tic |
| L10 | And I’ll **teach** myself to **shrink**. | голос становится тоньше и тише |
| L11 | I’ll **turn** into a **li**quid | плавно, «льётся» |
| L12 | And I’ll **pour** me down the **sink**. | со смехом |
| L13 | I’ll **vi**sit other **pla**nets | широко, торжественно |
| L14 | And meet **a**liens ga**lore**. | удивлённо, /ɡəˈlɔː/ |
| L15 | I’ll **tra**vel to the distant **past** | как рассказчик сказки |
| L16 | And ride a **di**nosaur. | гордо |
| L17 | I’ve got **so** many **won**drous plans, | взволнованно, /ˈwʌndrəs/ |
| L18 | I’m **start**ing right a**way**. | бодро, решительно |
| L19 | **Yes**, this will be the **best** year **yet**, | уверенно, голос растёт |
| L20 | Hur**ray!** It’s New Year’s **Day!** | самый праздничный момент |

## Слова (по желанию): `voice/W01.mp3` … `voice/W12.mp3`

W01 anew /əˈnjuː/ · W02 decide /dɪˈsaɪd/ · W03 invisible /ɪnˈvɪzəbl/ · W04 waterfall /ˈwɔːtəfɔːl/ · W05 elastic /ɪˈlæstɪk/ · W06 shrink /ʃrɪŋk/ · W07 liquid /ˈlɪkwɪd/ · W08 pour /pɔː/ · W09 sink /sɪŋk/ · W10 galore /ɡəˈlɔː/ · W11 distant past /ˌdɪstənt ˈpɑːst/ · W12 wondrous /ˈwʌndrəs/

## Как голос попадёт в презентацию

1. Положить файлы в папку `voice/`.
2. Рядом положить `timings.json`: для каждого файла начало и конец каждого слова в секундах, например
   `{"L02": [[0.05, 0.22], [0.25, 0.6], [0.62, 0.8], [0.84, 1.3], [1.36, 2.1]]}`. Без него слова подсвечиваются в среднем темпе.
3. Запустить `node build.mjs`. Кнопка ▶ сразу начнёт говорить на слайдах куплетов, «Learn by heart» и в фильме, а на слайде слов она появится сама.
