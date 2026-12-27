import type { T } from '../lib/i18n.ts'

export type Topic = { id: string; title: T; items: { h: T; b: T }[] }

export const TOPICS: Topic[] = [
  { id: 'basics', title: ['First day basics', 'Podstawy na start'], items: [
    { h: ['Cash first', 'Najpierw gotówka'], b: ['Islands run on cash. ATMs usually charge foreign cards ฿250 to 350 each time, so withdraw larger sums less often. If the screen offers to convert to złoty or euro, decline and pay in baht.', 'Na wyspach płaci się gotówką. Bankomaty zwykle pobierają od zagranicznych kart 250–350 ฿ za wypłatę, więc wypłacajcie rzadziej, a więcej. Gdy ekran proponuje przeliczenie na złote lub euro, odmówcie i wybierzcie baty.'] },
    { h: ['Water', 'Woda'], b: ['Do not drink tap water. Bottled water is everywhere, and tube-shaped ice in restaurants is factory-made and fine.', 'Nie pijcie wody z kranu. Butelkowana jest wszędzie, a lód w kształcie rurek w restauracjach pochodzi z fabryki i jest w porządku.'] },
    { h: ['Power', 'Prąd'], b: ['230 V, 50 Hz. Most sockets take flat and thin round pins, so slim Polish chargers usually fit. Take one adapter for thick plugs.', '230 V, 50 Hz. Większość gniazdek przyjmuje płaskie i cienkie okrągłe bolce, więc płaskie polskie ładowarki zwykle pasują. Do grubych wtyczek weźcie jeden adapter.'] },
    { h: ['Toilets', 'Toalety'], b: ['The hose is a bidet. Paper goes in the bin, not in the bowl. Carry tissues.', 'Wężyk to bidet. Papier wrzuca się do kosza, nie do muszli. Noście chusteczki.'] },
    { h: ['Internet', 'Internet'], b: ['An eSIM bought before departure works from landing. Coverage is good in villages and weaker in the south of Ko Yao Yai.', 'eSIM kupiony przed wyjazdem działa od lądowania. W wioskach zasięg jest dobry, słabszy na południu Ko Yao Yai.'] },
    { h: ['Tips', 'Napiwki'], b: ['Not expected. Round up or leave ฿20 to 50 for good service, and ฿50 to 100 after a massage.', 'Nie są wymagane. Zaokrąglijcie rachunek albo zostawcie 20–50 ฿ za dobrą obsługę, a po masażu 50–100 ฿.'] },
    { h: ['Time', 'Czas'], b: ['Six hours ahead of Poland in winter. It is light from about 6:30 to 18:30.', 'Zimą sześć godzin do przodu względem Polski. Jest jasno mniej więcej od 6:30 do 18:30.'] },
  ] },
  { id: 'manners', title: ['Manners and customs', 'Zwyczaje i kultura'], items: [
    { h: ['The Yao islands are Muslim', 'Wyspy Yao są muzułmańskie'], b: ['Swimwear is for the beach. Cover shoulders and thighs in villages and shops. Many places sell no pork or alcohol, so ask before bringing your own. On Fridays around midday shops may close for prayers.', 'Strój kąpielowy tylko na plaży. W wioskach i sklepach zakryjcie ramiona i uda. W wielu miejscach nie ma wieprzowiny ani alkoholu, więc zapytajcie, zanim przyniesiecie własny. W piątki koło południa sklepy bywają zamknięte na czas modlitwy.'] },
    { h: ['The wai', 'Wai'], b: ['Palms together, small bow. Return it to adults. A smile is enough for children and shop staff.', 'Złożone dłonie i lekki ukłon. Odwzajemniajcie dorosłym. Dzieciom i sprzedawcom wystarczy uśmiech.'] },
    { h: ['Head and feet', 'Głowa i stopy'], b: ['Do not touch anyone’s head, and do not point your feet at people or Buddha images.', 'Nie dotykajcie niczyjej głowy i nie kierujcie stóp w stronę ludzi ani wizerunków Buddy.'] },
    { h: ['Shoes off', 'Zdejmijcie buty'], b: ['At homes, temples, mosques and many small shops and guesthouses. Look for shoes by the door.', 'W domach, świątyniach, meczetach i wielu małych sklepach oraz pensjonatach. Zwróćcie uwagę na buty przy wejściu.'] },
    { h: ['The monarchy', 'Monarchia'], b: ['Never joke about the royal family. Insulting it is a serious crime.', 'Nigdy nie żartujcie z rodziny królewskiej. Jej znieważenie to poważne przestępstwo.'] },
    { h: ['Stay calm', 'Zachowajcie spokój'], b: ['Raised voices get you nowhere. A smile and patience solve most problems.', 'Podnoszenie głosu nic nie da. Uśmiech i cierpliwość rozwiązują większość problemów.'] },
  ] },
  { id: 'around', title: ['Getting around', 'Poruszanie się'], items: [
    { h: ['Scooters', 'Skutery'], b: ['About ฿250 to 350 a day. You need a motorcycle category on your licence and an international permit under the 1968 convention. Without them insurance will probably refuse to pay. Wear a helmet, photograph the scooter before you ride and never leave your passport as a deposit.', 'Około 250–350 ฿ za dzień. Potrzebna jest kategoria motocyklowa w prawie jazdy i międzynarodowe prawo jazdy według konwencji z 1968 r. Bez nich ubezpieczyciel raczej nie zapłaci. Jeździjcie w kasku, zróbcie zdjęcia skutera przed jazdą i nigdy nie zostawiajcie paszportu w zastaw.'] },
    { h: ['Drive on the left', 'Ruch lewostronny'], b: ['Look right first when crossing. Island roads are unlit and have dogs, sand and potholes. Avoid riding after dark.', 'Przechodząc przez ulicę, najpierw patrzcie w prawo. Drogi na wyspach są nieoświetlone, a na nich psy, piach i dziury. Unikajcie jazdy po zmroku.'] },
    { h: ['Without a scooter', 'Bez skutera'], b: ['Shared pick-up taxis meet every boat, and your host can call one. Agree the price before getting in. For four people a driver for half a day is good value.', 'Wspólne taksówki-pickupy czekają na każdą łódź, a gospodarz może zadzwonić po następną. Cenę ustalcie przed wejściem. We czwórkę kierowca na pół dnia to rozsądny wydatek.'] },
    { h: ['Grab and Bolt', 'Grab i Bolt'], b: ['They work on Phuket and at the airport. Do not count on them on the islands.', 'Działają na Phuket i na lotnisku. Na wyspach na nie nie liczcie.'] },
    { h: ['Boats', 'Łodzie'], b: ['Timetables are approximate. Come 30 minutes early, keep valuables in a dry bag and avoid the last boat of the day. In rough weather boats are cancelled.', 'Rozkłady są orientacyjne. Bądźcie 30 minut wcześniej, cenne rzeczy trzymajcie w worku wodoszczelnym i nie planujcie ostatniej łodzi dnia. Przy złej pogodzie rejsy są odwoływane.'] },
  ] },
  { id: 'rules', title: ['Rules worth knowing', 'Przepisy, które warto znać'], items: [
    { h: ['Vapes are illegal', 'E-papierosy są nielegalne'], b: ['Bringing in or having an e-cigarette can mean a fine or arrest. Leave it at home.', 'Za przywóz lub posiadanie e-papierosa grozi grzywna, a nawet areszt. Zostawcie go w domu.'] },
    { h: ['Alcohol', 'Alkohol'], b: ['Shops may sell it from 11:00 to midnight. The island 7-Elevens reportedly do not stock it. Drinking in national parks is not allowed.', 'Sklepy mogą go sprzedawać od 11:00 do północy. W 7-Eleven na wyspach podobno go nie ma. W parkach narodowych nie wolno pić.'] },
    { h: ['Sea and parks', 'Morze i parki'], b: ['Do not touch coral or take shells and sand. Sunscreens with oxybenzone, octinoxate, 4-MBC or butylparaben are banned in national parks.', 'Nie dotykajcie koralowców, nie zabierajcie muszli ani piasku. W parkach narodowych zakazane są kremy z oksybenzonem, oktinoksatem, 4-MBC i butyloparabenem.'] },
    { h: ['Drones', 'Drony'], b: ['They need registration and insurance before the first flight.', 'Przed pierwszym lotem wymagają rejestracji i ubezpieczenia.'] },
    { h: ['Power banks', 'Powerbanki'], b: ['Hand luggage only, at most two per person. Many airlines do not allow using them on board.', 'Tylko w bagażu podręcznym, maksymalnie dwa na osobę. Wiele linii zabrania używania ich na pokładzie.'] },
  ] },
  { id: 'health', title: ['Health', 'Zdrowie'], items: [
    { h: ['Sun and heat', 'Słońce i upał'], b: ['The UV index is extreme around midday. Use SPF 50, a hat and electrolytes, sold at every 7-Eleven.', 'W południe indeks UV jest skrajnie wysoki. SPF 50, kapelusz i elektrolity, które kupicie w każdym 7-Eleven.'] },
    { h: ['Mosquitoes', 'Komary'], b: ['They can carry dengue, also by day. Use repellent with DEET or icaridin. With a high fever take paracetamol, not ibuprofen or aspirin, and see a doctor.', 'Mogą przenosić dengę, także w dzień. Używajcie środka z DEET lub ikarydyną. Przy wysokiej gorączce weźcie paracetamol, nie ibuprofen ani aspirynę, i idźcie do lekarza.'] },
    { h: ['Dogs and monkeys', 'Psy i małpy'], b: ['Do not feed or touch them. After any bite or scratch wash the wound with soap for 15 minutes and get rabies shots the same day.', 'Nie karmcie i nie dotykajcie. Po każdym ugryzieniu lub zadrapaniu myjcie ranę mydłem przez 15 minut i tego samego dnia zgłoście się po szczepienie przeciw wściekliźnie.'] },
    { h: ['Stomach', 'Żołądek'], b: ['Eat where it is busy and cooked to order. Take oral rehydration salts. See a doctor if there is blood, high fever or no improvement after two days.', 'Jedzcie tam, gdzie jest ruch i gotuje się na bieżąco. Weźcie elektrolity doustne. Do lekarza przy krwi, wysokiej gorączce lub braku poprawy po dwóch dniach.'] },
  ] },
  { id: 'seven', title: ['How to use a 7-Eleven', 'Jak korzystać z 7-Eleven'], items: [
    { h: ['Toasties', 'Tosty'], b: ['Pick a sealed ham and cheese toastie from the fridge and hand it over at the till. They grill it for you.', 'Weźcie z lodówki zapakowany tost z szynką i serem i podajcie przy kasie. Podgrzeją go na miejscu.'] },
    { h: ['What to buy', 'Co kupić'], b: ['Electrolyte drinks, big water bottles, sunscreen, repellent, plasters, iced coffee, steamed buns and seaweed snacks.', 'Napoje z elektrolitami, duże butelki wody, krem z filtrem, środek na komary, plastry, mrożoną kawę, bułki na parze i chipsy z alg.'] },
    { h: ['Paying', 'Płatność'], b: ['Cash always works. Card payments often have a minimum amount.', 'Gotówka działa zawsze. Przy karcie często jest kwota minimalna.'] },
  ] },
]

/** Thai script, English reading, Polish reading, meaning. {k} is replaced by the polite particle. */
export type Phrase = { th: string; en: string; pl: string; m: T }
export type PhraseGroup = { title: T; list: Phrase[] }
const ph = (th: string, en: string, pl: string, mEn: string, mPl: string): Phrase => ({ th, en, pl, m: [mEn, mPl] })

export const PHRASES: PhraseGroup[] = [
  { title: ['Every day', 'Na co dzień'], list: [
    ph('สวัสดี{k}', 'sawatdee {k}', 'sałatdii {k}', 'Hello, goodbye', 'Dzień dobry, do widzenia'),
    ph('ขอบคุณ{k}', 'khop khun {k}', 'khop khun {k}', 'Thank you', 'Dziękuję'),
    ph('ขอโทษ{k}', 'kho thot {k}', 'kho thoot {k}', 'Sorry, excuse me', 'Przepraszam'),
    ph('ใช่{k}', 'chai {k}', 'czaj {k}', 'Yes, that’s right', 'Tak, zgadza się'),
    ph('ไม่ใช่{k}', 'mai chai {k}', 'maj czaj {k}', 'No, that’s not it', 'Nie, to nie to'),
    ph('ไม่เป็นไร{k}', 'mai pen rai {k}', 'maj pen raj {k}', 'No problem, never mind', 'Nic nie szkodzi'),
    ph('ไม่เข้าใจ{k}', 'mai khao jai {k}', 'maj khał dżaj {k}', 'I don’t understand', 'Nie rozumiem'),
    ph('พูดภาษาอังกฤษได้ไหม{k}', 'phut phasa angkrit dai mai {k}', 'phuut phasaa angkrit daj maj {k}', 'Do you speak English?', 'Czy mówisz po angielsku?'),
    ph('มาจากโปแลนด์', 'ma jak Poland', 'maa dżaak Poolend', 'From Poland', 'Z Polski'),
  ] },
  { title: ['Eating', 'Jedzenie'], list: [
    ph('ขออันนี้{k}', 'kho an nee {k}', 'kho an nii {k}', 'This one, please', 'Poproszę to'),
    ph('ไม่เผ็ด{k}', 'mai phet {k}', 'maj phet {k}', 'Not spicy', 'Nieostre'),
    ph('เผ็ดนิดหน่อย', 'phet nit noi', 'phet nit noj', 'A little spicy', 'Lekko ostre'),
    ph('อร่อยมาก{k}', 'aroi mak {k}', 'aroj maak {k}', 'Delicious', 'Bardzo smaczne'),
    ph('ขอน้ำเปล่า{k}', 'kho nam plao {k}', 'kho naam plał {k}', 'Water, please', 'Poproszę wodę'),
    ph('ไม่ใส่น้ำตาล', 'mai sai namtan', 'maj saj namtaan', 'No sugar', 'Bez cukru'),
    ph('เช็คบิล{k}', 'chek bin {k}', 'czek bin {k}', 'The bill, please', 'Poproszę rachunek'),
    ph('อาหารฮาลาลไหม{k}', 'ahan halal mai {k}', 'aahaan halaal maj {k}', 'Is the food halal?', 'Czy jedzenie jest halal?'),
  ] },
  { title: ['Shopping and transport', 'Zakupy i transport'], list: [
    ph('เท่าไหร่{k}', 'thao rai {k}', 'thał raj {k}', 'How much?', 'Ile to kosztuje?'),
    ph('แพงไป{k}', 'phaeng pai {k}', 'pheng paj {k}', 'Too expensive', 'Za drogo'),
    ph('ลดได้ไหม{k}', 'lot dai mai {k}', 'lot daj maj {k}', 'Can you lower the price?', 'Czy może być taniej?'),
    ph('ห้องน้ำอยู่ที่ไหน{k}', 'hong nam yu thi nai {k}', 'hong naam juu thii naj {k}', 'Where is the toilet?', 'Gdzie jest toaleta?'),
    ph('ไปท่าเรือ{k}', 'pai tha ruea {k}', 'paj thaa rya {k}', 'To the pier, please', 'Na przystań poproszę'),
    ph('เรือออกกี่โมง{k}', 'ruea ok kee mong {k}', 'rya ook kii moong {k}', 'What time does the boat leave?', 'O której odpływa łódź?'),
    ph('จอดตรงนี้{k}', 'jot trong nee {k}', 'dżoot trong nii {k}', 'Stop here, please', 'Proszę się tu zatrzymać'),
    ph('เช่ามอเตอร์ไซค์', 'chao motorsai', 'czał mootesaj', 'Rent a scooter', 'Wypożyczyć skuter'),
  ] },
  { title: ['Emergency', 'Nagłe sytuacje'], list: [
    ph('ช่วยด้วย', 'chuai duai', 'człaj dłaj', 'Help!', 'Pomocy!'),
    ph('เรียกรถพยาบาล', 'riak rot phayaban', 'riak rot phajaabaan', 'Call an ambulance', 'Wezwij karetkę'),
    ph('ไปโรงพยาบาล', 'pai rong phayaban', 'paj roong phajaabaan', 'To the hospital', 'Do szpitala'),
    ph('ไม่สบาย', 'mai sabai', 'maj sabaaj', 'I feel ill', 'Źle się czuję'),
    ph('เจ็บตรงนี้', 'jep trong nee', 'dżep trong nii', 'It hurts here', 'Boli tutaj'),
    ph('หลงทาง', 'long thang', 'long thaang', 'I’m lost', 'Zgubiłem / zgubiłam się'),
  ] },
]

export const NUMBERS: [string, string, string][] = [
  ['1', 'nueng', 'nyng'], ['2', 'song', 'soong'], ['3', 'sam', 'saam'], ['4', 'see', 'sii'], ['5', 'ha', 'haa'],
  ['6', 'hok', 'hok'], ['7', 'jet', 'dżet'], ['8', 'paet', 'peet'], ['9', 'kao', 'kał'], ['10', 'sip', 'sip'],
  ['20', 'yee sip', 'jii sip'], ['50', 'ha sip', 'haa sip'], ['100', 'nueng roi', 'nyng rooj'], ['1000', 'nueng phan', 'nyng phan'],
]

export type Dish = { name: string; th: string; heat: 0 | 1 | 2 | 3; text: T }
const d = (name: string, th: string, heat: Dish['heat'], en: string, pl: string): Dish => ({ name, th, heat, text: [en, pl] })
export const DISHES: { title: T; list: Dish[] }[] = [
  { title: ['Southern specialities', 'Specjały południa'], list: [
    d('Kaeng som', 'แกงส้ม', 3, 'Sour orange fish curry without coconut milk. The most southern dish of all, and fierce.', 'Kwaśne pomarańczowe curry z rybą, bez mleka kokosowego. Najbardziej południowe danie, naprawdę ostre.'),
    d('Khua kling', 'คั่วกลิ้ง', 3, 'Dry-fried minced meat with curry paste and lime leaves.', 'Mielone mięso smażone na sucho z pastą curry i liśćmi limonki.'),
    d('Massaman', 'แกงมัสมั่น', 1, 'Mild, nutty curry with potato and beef or chicken. Contains peanuts.', 'Łagodne orzechowe curry z ziemniakami i wołowiną lub kurczakiem. Zawiera orzeszki ziemne.'),
    d('Khao mok gai', 'ข้าวหมกไก่', 0, 'Thai Muslim biryani: yellow rice, chicken and a green mint sauce.', 'Tajskie biryani: żółty ryż, kurczak i zielony sos miętowy.'),
    d('Khao yam', 'ข้าวยำ', 1, 'Rice salad with herbs, coconut and fermented fish dressing. A popular breakfast.', 'Sałatka ryżowa z ziołami, kokosem i sosem rybnym. Popularne śniadanie.'),
    d('Kanom jeen', 'ขนมจีน', 2, 'Cool rice noodles with ladled curry and a plate of raw herbs.', 'Chłodny makaron ryżowy polany curry, z talerzem świeżych ziół.'),
    d('Pla thot khamin', 'ปลาทอดขมิ้น', 0, 'Whole fish fried with turmeric and garlic.', 'Cała ryba smażona z kurkumą i czosnkiem.'),
  ] },
  { title: ['Safe first orders', 'Bezpieczne na początek'], list: [
    d('Khao phat', 'ข้าวผัด', 0, 'Fried rice with egg and your choice of meat or seafood.', 'Smażony ryż z jajkiem i wybranym mięsem lub owocami morza.'),
    d('Pad thai', 'ผัดไทย', 0, 'Rice noodles, egg, tofu and prawns. Contains peanuts.', 'Makaron ryżowy, jajko, tofu i krewetki. Zawiera orzeszki ziemne.'),
    d('Pad see ew', 'ผัดซีอิ๊ว', 0, 'Wide noodles with soy sauce and greens.', 'Szeroki makaron z sosem sojowym i zielonymi warzywami.'),
    d('Pad kra pao', 'ผัดกะเพรา', 2, 'Minced meat with holy basil. Ask for a fried egg on top.', 'Mielone mięso z tajską bazylią. Poproście o jajko sadzone.'),
    d('Tom kha gai', 'ต้มข่าไก่', 1, 'Creamy coconut soup with chicken and galangal.', 'Kremowa zupa kokosowa z kurczakiem i galangalem.'),
    d('Tom yum', 'ต้มยำ', 2, 'Hot and sour soup, usually with prawns.', 'Ostro-kwaśna zupa, zwykle z krewetkami.'),
    d('Som tam', 'ส้มตำ', 3, 'Pounded green papaya salad. Say “mai phet” unless you like heat. Contains peanuts.', 'Sałatka z zielonej papai. Mówcie „maj phet”, jeśli nie lubicie ostrego. Zawiera orzeszki ziemne.'),
    d('Pak bung', 'ผัดผักบุ้ง', 1, 'Morning glory greens with garlic. Goes with everything.', 'Szpinak wodny z czosnkiem. Pasuje do wszystkiego.'),
  ] },
  { title: ['Sweet things and drinks', 'Słodkości i napoje'], list: [
    d('Roti kluai', 'โรตีกล้วย', 0, 'Crisp pancake with banana and condensed milk. The islands’ favourite dessert.', 'Chrupiący placek z bananem i mlekiem skondensowanym. Ulubiony deser wysp.'),
    d('Khao niao mamuang', 'ข้าวเหนียวมะม่วง', 0, 'Mango with sticky rice and coconut cream.', 'Mango z kleistym ryżem i kremem kokosowym.'),
    d('O-aew', 'โอ้เอ๋ว', 0, 'Phuket shaved ice with clear jelly, beans and syrup.', 'Deser z Phuket: kruszony lód z galaretką, fasolą i syropem.'),
    d('I-tim kathi', 'ไอติมกะทิ', 0, 'Coconut ice cream, often served in a coconut shell. Contains peanuts if you take the topping.', 'Lody kokosowe, często w skorupie kokosa. Posypka zawiera orzeszki ziemne.'),
    d('Cha yen', 'ชาเย็น', 0, 'Orange iced tea with milk. Very sweet.', 'Pomarańczowa mrożona herbata z mlekiem. Bardzo słodka.'),
    d('Ma phrao', 'มะพร้าว', 0, 'Fresh coconut to drink.', 'Świeży kokos do picia.'),
  ] },
]

/** Cards avoid gendered pronouns so anyone can show them. */
export const DIET_CARDS: { title: T; th: string }[] = [
  { title: ['Peanut allergy', 'Alergia na orzeszki ziemne'], th: 'แพ้ถั่วลิสงอย่างรุนแรง กินไม่ได้เลย กรุณาอย่าใส่ถั่วลิสงหรือน้ำมันถั่วลิสง' },
  { title: ['Shellfish allergy', 'Alergia na skorupiaki'], th: 'แพ้กุ้ง ปู และหอยอย่างรุนแรง กินไม่ได้เลย กรุณาอย่าใส่กุ้งแห้ง กะปิ หรือน้ำมันหอย' },
  { title: ['Fish allergy', 'Alergia na ryby'], th: 'แพ้ปลาอย่างรุนแรง กินไม่ได้เลย กรุณาอย่าใส่ปลาหรือน้ำปลา' },
  { title: ['Egg allergy', 'Alergia na jajka'], th: 'แพ้ไข่อย่างรุนแรง กินไม่ได้เลย กรุณาอย่าใส่ไข่ทุกชนิด' },
  { title: ['Milk allergy', 'Alergia na mleko'], th: 'แพ้นมวัวอย่างรุนแรง กินไม่ได้เลย กรุณาอย่าใส่นม เนย ชีส หรือนมข้น' },
  { title: ['No gluten', 'Bez glutenu'], th: 'แพ้กลูเตน กินแป้งสาลีไม่ได้ กรุณาอย่าใส่ซีอิ๊ว ซอสหอยนางรม บะหมี่ หรือแป้งสาลี' },
  { title: ['Vegetarian', 'Wegetariańskie'], th: 'กินมังสวิรัติ ไม่กินเนื้อสัตว์ ไก่ หมู ปลา หรืออาหารทะเล กรุณาอย่าใส่น้ำปลาหรือกะปิ กินไข่และนมได้' },
  { title: ['Not spicy at all', 'Zupełnie nieostre'], th: 'กินเผ็ดไม่ได้เลย กรุณาอย่าใส่พริก' },
]

export type Check = { id: string; text: T; hint?: T; link?: string }
export const CHECKLIST: { title: T; list: Check[] }[] = [
  { title: ['Entry to Thailand', 'Wjazd do Tajlandii'], list: [
    { id: 'pass', text: ['Passport valid at least 6 months from entry', 'Paszport ważny co najmniej 6 miesięcy od wjazdu'] },
    { id: 'tdac', text: ['Digital arrival card (TDAC), one per person', 'Cyfrowa karta wjazdowa (TDAC), osobno dla każdej osoby'], hint: ['Free, on the official site only, no earlier than 3 days before arrival. Save the QR code offline.', 'Bezpłatna, tylko na oficjalnej stronie, najwcześniej 3 dni przed przylotem. Kod QR zapiszcie offline.'], link: 'https://tdac.immigration.go.th' },
    { id: 'visa', text: ['No visa needed for a stay up to 30 days', 'Pobyt do 30 dni bez wizy'], hint: ['Polish passports, shortened from 60 days in September 2026.', 'Dotyczy polskich paszportów, od września 2026 r. zamiast 60 dni.'] },
    { id: 'return', text: ['Return ticket and first hotel booking saved offline', 'Bilet powrotny i rezerwacja pierwszego hotelu zapisane offline'] },
  ] },
  { title: ['Before you leave', 'Przed wyjazdem'], list: [
    { id: 'ins', text: ['Travel insurance with medical transport and water sports', 'Ubezpieczenie z transportem medycznym i sportami wodnymi'], hint: ['Riding a scooter? Check that the policy covers it and what licence it requires.', 'Planujecie skuter? Sprawdźcie, czy polisa go obejmuje i jakiego prawa jazdy wymaga.'] },
    { id: 'idp', text: ['International driving permit (1968) for scooter riders', 'Międzynarodowe prawo jazdy (1968) dla kierowców skuterów'] },
    { id: 'esim', text: ['eSIM installed', 'Zainstalowany eSIM'] },
    { id: 'card', text: ['Travel card ready, bank told about the trip', 'Karta wielowalutowa gotowa, bank poinformowany o wyjeździe'] },
    { id: 'odyssey', text: ['Trip registered in Odyseusz', 'Podróż zgłoszona w systemie Odyseusz'], link: 'https://odyseusz.msz.gov.pl' },
    { id: 'offline', text: ['This app installed, unlocked and tested in flight mode', 'Ta aplikacja zainstalowana, odblokowana i sprawdzona w trybie samolotowym'] },
    { id: 'checkin', text: ['Online check-in done', 'Odprawa online zrobiona'] },
  ] },
  { title: ['Packing', 'Pakowanie'], list: [
    { id: 'dry', text: ['Dry bag for the boats', 'Worek wodoszczelny na łodzie'] },
    { id: 'sun', text: ['Reef-safe SPF 50, hat, sunglasses', 'Krem SPF 50 bezpieczny dla rafy, kapelusz, okulary'] },
    { id: 'mosq', text: ['Repellent with DEET or icaridin', 'Środek na komary z DEET lub ikarydyną'] },
    { id: 'cover', text: ['Light clothes covering shoulders and knees', 'Lekkie ubrania zakrywające ramiona i kolana'] },
    { id: 'shoes', text: ['Water shoes and sandals that slip off easily', 'Buty do wody i łatwe do zdjęcia sandały'] },
    { id: 'torch', text: ['Head torch for unlit roads', 'Czołówka na nieoświetlone drogi'] },
    { id: 'power', text: ['Adapter and power bank (hand luggage)', 'Adapter i powerbank (bagaż podręczny)'] },
    { id: 'meds', text: ['Medicines, rehydration salts, plasters, antiseptic', 'Leki, elektrolity, plastry, środek odkażający'] },
    { id: 'snork', text: ['Snorkel mask', 'Maska do snorkelingu'] },
    { id: 'layer', text: ['Warm layer for the plane and air conditioning', 'Coś ciepłego do samolotu i na klimatyzację'] },
  ] },
]

export type Contact = { name: T; tel: string; note?: T }
export const URGENT: Contact[] = [
  { name: ['Ambulance', 'Pogotowie'], tel: '1669' },
  { name: ['Tourist police', 'Policja turystyczna'], tel: '1155', note: ['Speaks English', 'Mówią po angielsku'] },
  { name: ['Police', 'Policja'], tel: '191' },
  { name: ['Fire', 'Straż pożarna'], tel: '199' },
]
export const MEDICAL: (Contact & { lat: number; lon: number })[] = [
  { name: ['Koh Yao Chaipat Hospital, Ko Yao Noi', 'Szpital Koh Yao Chaipat, Ko Yao Noi'], tel: '+6676597109', lat: 8.11287, lon: 98.59942, note: ['The government hospital for both islands', 'Szpital państwowy dla obu wysp'] },
  { name: ['Andaman International Clinic, Ko Yao Yai', 'Andaman International Clinic, Ko Yao Yai'], tel: '+66632680303', lat: 8.04438, lon: 98.60282, note: ['Advertises 24-hour service', 'Reklamuje całodobową pomoc'] },
  { name: ['Koh Yao Takecare Clinic, Ko Yao Yai', 'Koh Yao Takecare Clinic, Ko Yao Yai'], tel: '+66805705551', lat: 8.06771, lon: 98.58475, note: ['Near the northern 7-Eleven, also visits hotels', 'Przy północnym 7-Eleven, także wizyty w hotelu'] },
  { name: ['Bangkok Hospital Phuket', 'Bangkok Hospital Phuket'], tel: '+6676254425', lat: 7.90411, lon: 98.376, note: ['Large private hospital in Phuket Town', 'Duży prywatny szpital w Phuket Town'] },
]
export const EMBASSY: Contact[] = [
  { name: ['Polish Embassy in Bangkok', 'Ambasada RP w Bangkoku'], tel: '+6620797300', note: ['Weekdays 8:15 to 16:15', 'Dni robocze 8:15–16:15'] },
  { name: ['Consul on duty', 'Dyżurny konsul'], tel: '+66819364618', note: ['Accidents and arrests, outside office hours', 'Wypadki i zatrzymania, poza godzinami pracy'] },
]
export const FIRST_AID: { h: T; b: T }[] = [
  { h: ['Jellyfish sting', 'Oparzenie meduzy'], b: ['Leave the water. Pour vinegar over the sting for at least 30 seconds. Do not rub it or rinse with fresh water. If breathing is hard or the person faints, call 1669 and start CPR.', 'Wyjdźcie z wody. Polewajcie miejsce octem przez co najmniej 30 sekund. Nie trzyjcie i nie spłukujcie słodką wodą. Przy trudnościach z oddychaniem lub omdleniu dzwońcie pod 1669 i zacznijcie resuscytację.'] },
  { h: ['Rip current', 'Prąd wsteczny'], b: ['Do not fight it. Float, wave for help, and swim along the shore until the pull stops.', 'Nie walczcie z nim. Unoście się na wodzie, machajcie o pomoc i płyńcie wzdłuż brzegu, aż przestanie ciągnąć.'] },
  { h: ['Scooter crash', 'Wypadek na skuterze'], b: ['Call 1669 for injuries, then the tourist police and your insurer. Photograph everything. Do not hand over your passport.', 'Przy obrażeniach dzwońcie pod 1669, potem na policję turystyczną i do ubezpieczyciela. Zróbcie zdjęcia. Nie oddawajcie paszportu.'] },
  { h: ['Heatstroke', 'Udar cieplny'], b: ['Confusion or hot skin after sun: move to shade, cool with water and wet cloths, call 1669.', 'Dezorientacja lub gorąca skóra po słońcu: do cienia, chłodzić wodą i mokrymi okładami, dzwonić pod 1669.'] },
  { h: ['Sea urchin or cut from coral', 'Jeżowiec lub skaleczenie koralowcem'], b: ['Rinse, remove visible spines, disinfect well. Coral cuts get infected easily, so watch for redness.', 'Przepłukać, usunąć widoczne kolce, dobrze odkazić. Rany od koralowca łatwo się zakażają, obserwujcie zaczerwienienie.'] },
]
