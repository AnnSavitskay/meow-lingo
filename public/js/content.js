// Built-in prompts so exercises can start instantly, before any AI call.
// Phrases are [text, English translation, romanization (non-Latin scripts only)].

export const WRITING_TOPICS = {
  easy: [
    'Describe your day.',
    'Introduce yourself and your family.',
    'What do you eat for breakfast?',
    'Describe your bedroom.',
    'What is your favourite animal and why?',
    'What is the weather like today?',
  ],
  medium: [
    'Tell me about your last weekend.',
    'Describe a trip you would like to take.',
    'Write a message inviting a friend to dinner.',
    'What did you do on your last birthday?',
    'Describe your best friend.',
    'Write about a film or book you enjoyed recently.',
  ],
  hard: [
    'Is it better to live in the city or the countryside? Argue your opinion.',
    'Write a complaint to a hotel about a disappointing stay.',
    'How will technology change the way we work in 20 years?',
    'Describe a moment that changed the way you think.',
    'Should homework be banned in schools? Give reasons.',
    'Write a short story that begins with a knock at the door.',
  ],
};

export const STARTER_PHRASES = {
  es: {
    easy: [['¿Dónde está el baño?', 'Where is the bathroom?'], ['Me llamo Ana y tengo un perro.', 'My name is Ana and I have a dog.']],
    medium: [['El tren llega a las cuatro y media.', 'The train arrives at half past four.'], ['Mañana vamos a la playa con mis primos.', 'Tomorrow we are going to the beach with my cousins.']],
    hard: [['Si hubiera sabido la verdad, no habría venido.', 'If I had known the truth, I would not have come.'], ['El ferrocarril recorre la sierra junto al río.', 'The railway runs through the mountains beside the river.']],
  },
  fr: {
    easy: [['Où sont les toilettes ?', 'Where is the bathroom?'], ['Je voudrais un croissant, s’il vous plaît.', 'I would like a croissant, please.']],
    medium: [['Nous sommes allés au marché ce matin.', 'We went to the market this morning.'], ['Il pleut depuis trois jours en Bretagne.', 'It has been raining for three days in Brittany.']],
    hard: [['Bien qu’il soit fatigué, il continue de travailler.', 'Although he is tired, he keeps working.'], ['Les chaussettes de l’archiduchesse sont-elles sèches ?', 'Are the archduchess’s socks dry?']],
  },
  de: {
    easy: [['Wo ist die Toilette?', 'Where is the bathroom?'], ['Ich heiße Max und wohne in Berlin.', 'My name is Max and I live in Berlin.']],
    medium: [['Am Wochenende fahren wir in die Berge.', 'At the weekend we are going to the mountains.'], ['Könnten Sie mir bitte helfen?', 'Could you please help me?']],
    hard: [['Obwohl es regnete, gingen wir spazieren.', 'Although it was raining, we went for a walk.'], ['Fischers Fritz fischt frische Fische.', 'Fisherman Fritz catches fresh fish.']],
  },
  it: {
    easy: [['Dov’è il bagno?', 'Where is the bathroom?'], ['Mi chiamo Luca e ho due gatti.', 'My name is Luca and I have two cats.']],
    medium: [['Ieri sera abbiamo mangiato una pizza buonissima.', 'Last night we ate a delicious pizza.'], ['Il treno per Firenze parte alle otto.', 'The train to Florence leaves at eight.']],
    hard: [['Se avessi più tempo, imparerei a suonare il pianoforte.', 'If I had more time, I would learn to play the piano.'], ['Trentatré trentini entrarono a Trento.', 'Thirty-three people from Trento entered Trento.']],
  },
  pt: {
    easy: [['Onde fica a casa de banho?', 'Where is the bathroom?'], ['Eu gosto muito de pão com manteiga.', 'I really like bread with butter.']],
    medium: [['Amanhã vamos visitar os nossos avós.', 'Tomorrow we are going to visit our grandparents.'], ['O autocarro chegou atrasado outra vez.', 'The bus arrived late again.']],
    hard: [['Se eu tivesse dinheiro, viajaria pelo mundo inteiro.', 'If I had money, I would travel the whole world.'], ['O rato roeu a roupa do rei de Roma.', 'The rat gnawed the clothes of the king of Rome.']],
  },
  en: {
    easy: [['Where is the bathroom?', 'Where is the bathroom?'], ['I would like a cup of tea.', 'I would like a cup of tea.']],
    medium: [['We thought about it through the night.', 'We thought about it through the night.'], ['Three free throws were thrown.', 'Three free throws were thrown.']],
    hard: [['She sells seashells by the seashore.', 'She sells seashells by the seashore.'], ['Although it was thorough, the report was rather rough.', 'Although it was thorough, the report was rather rough.']],
  },
  nl: {
    easy: [['Waar is de wc?', 'Where is the toilet?'], ['Ik heet Sanne en ik woon in Utrecht.', 'My name is Sanne and I live in Utrecht.']],
    medium: [['Gisteren zijn we naar het strand gefietst.', 'Yesterday we cycled to the beach.'], ['Kunt u mij vertellen hoe laat de trein vertrekt?', 'Can you tell me what time the train leaves?']],
    hard: [['Als ik het eerder had geweten, was ik gekomen.', 'If I had known earlier, I would have come.'], ['Achtentachtig prachtige grachten.', 'Eighty-eight beautiful canals.']],
  },
  pl: {
    easy: [['Gdzie jest toaleta?', 'Where is the toilet?'], ['Mam na imię Ola i mam kota.', 'My name is Ola and I have a cat.']],
    medium: [['Wczoraj poszliśmy z przyjaciółmi do kina.', 'Yesterday we went to the cinema with friends.'], ['Przepraszam, ile kosztuje bilet do Krakowa?', 'Excuse me, how much is a ticket to Kraków?']],
    hard: [['Gdybym wiedział wcześniej, przyjechałbym.', 'If I had known earlier, I would have come.'], ['W Szczebrzeszynie chrząszcz brzmi w trzcinie.', 'In Szczebrzeszyn a beetle buzzes in the reeds.']],
  },
  tr: {
    easy: [['Tuvalet nerede?', 'Where is the toilet?'], ['Benim adım Ayşe, öğrenciyim.', 'My name is Ayşe, I am a student.']],
    medium: [['Dün arkadaşlarımla sinemaya gittik.', 'Yesterday I went to the cinema with my friends.'], ['Affedersiniz, otobüs durağı nerede?', 'Excuse me, where is the bus stop?']],
    hard: [['Daha önce bilseydim, mutlaka gelirdim.', 'If I had known earlier, I would definitely have come.'], ['Şu köşe yaz köşesi, şu köşe kış köşesi.', 'This corner is the summer corner, that corner is the winter corner.']],
  },
  ru: {
    easy: [['Где находится туалет?', 'Where is the bathroom?', 'Gde nakhoditsya tualet?'], ['Меня зовут Анна, я из Москвы.', 'My name is Anna, I am from Moscow.', 'Menya zovut Anna, ya iz Moskvy.']],
    medium: [['Вчера мы ходили в кино с друзьями.', 'Yesterday we went to the cinema with friends.', 'Vchera my khodili v kino s druzyami.'], ['Скажите, пожалуйста, сколько это стоит?', 'Tell me, please, how much does this cost?', 'Skazhite, pozhaluysta, skolko eto stoit?']],
    hard: [['Если бы я знал об этом раньше, я бы приехал.', 'If I had known about this earlier, I would have come.', 'Yesli by ya znal ob etom ranshe, ya by priyekhal.'], ['Шла Саша по шоссе и сосала сушку.', 'Sasha walked along the highway sucking on a dry bagel.', 'Shla Sasha po shosse i sosala sushku.']],
  },
  uk: {
    easy: [['Де туалет?', 'Where is the toilet?', 'De tualet?'], ['Мене звати Олена, я з Києва.', 'My name is Olena, I am from Kyiv.', 'Mene zvaty Olena, ya z Kyieva.']],
    medium: [['Вчора ми гуляли в парку з друзями.', 'Yesterday we walked in the park with friends.', 'Vchora my hulialy v parku z druziamy.'], ['Скажіть, будь ласка, котра година?', 'Tell me, please, what time is it?', 'Skazhit, bud laska, kotra hodyna?']],
    hard: [['Якби я знав про це раніше, я б приїхав.', 'If I had known about this earlier, I would have come.', 'Yakby ya znav pro tse ranishe, ya b pryikhav.'], ['Бабин біб розцвів у дощ — буде бабі біб у борщ.', 'Grandma’s beans bloomed in the rain - there will be beans for her borscht.', 'Babyn bib roztsviv u doshch — bude babi bib u borshch.']],
  },
  zh: {
    easy: [['洗手间在哪里？', 'Where is the bathroom?', 'Xǐshǒujiān zài nǎlǐ?'], ['我叫小明，我是学生。', 'My name is Xiaoming, I am a student.', 'Wǒ jiào Xiǎomíng, wǒ shì xuéshēng.']],
    medium: [['昨天我和朋友去公园散步了。', 'Yesterday I went for a walk in the park with a friend.', 'Zuótiān wǒ hé péngyou qù gōngyuán sànbù le.'], ['请问，去火车站怎么走？', 'Excuse me, how do I get to the train station?', 'Qǐngwèn, qù huǒchēzhàn zěnme zǒu?']],
    hard: [['如果明天不下雨，我们就去爬山。', 'If it does not rain tomorrow, we will go hiking.', 'Rúguǒ míngtiān bù xià yǔ, wǒmen jiù qù páshān.'], ['四是四，十是十，十四是十四，四十是四十。', 'Four is four, ten is ten, fourteen is fourteen, forty is forty.', 'Sì shì sì, shí shì shí, shísì shì shísì, sìshí shì sìshí.']],
  },
  ja: {
    easy: [['トイレはどこですか？', 'Where is the bathroom?', 'Toire wa doko desu ka?'], ['私の名前はさくらです。', 'My name is Sakura.', 'Watashi no namae wa Sakura desu.']],
    medium: [['昨日、友達と映画を見に行きました。', 'Yesterday I went to see a movie with a friend.', 'Kinō, tomodachi to eiga o mi ni ikimashita.'], ['すみません、駅までどうやって行きますか？', 'Excuse me, how do I get to the station?', 'Sumimasen, eki made dō yatte ikimasu ka?']],
    hard: [['もっと早く知っていたら、手伝ったのに。', 'If I had known sooner, I would have helped.', 'Motto hayaku shitte itara, tetsudatta noni.'], ['東京特許許可局', 'Tokyo Patent Approval Office (a classic tongue twister)', 'Tōkyō tokkyo kyoka kyoku']],
  },
  ko: {
    easy: [['화장실이 어디예요?', 'Where is the bathroom?', 'Hwajangsiri eodiyeyo?'], ['저는 민수예요. 학생이에요.', 'I am Minsu. I am a student.', 'Jeoneun Minsuyeyo. Haksaengieyo.']],
    medium: [['어제 친구랑 같이 영화를 봤어요.', 'Yesterday I watched a movie with a friend.', 'Eoje chingurang gachi yeonghwareul bwasseoyo.'], ['이 버스가 시청에 가요?', 'Does this bus go to City Hall?', 'I beoseuga sicheonge gayo?']],
    hard: [['시간이 있었다면 더 많이 도와줬을 거예요.', 'If I had had time, I would have helped more.', 'Sigani isseotdamyeon deo mani dowajwosseul geoyeyo.'], ['간장 공장 공장장은 강 공장장이다.', 'The soy sauce factory manager is factory manager Kang.', 'Ganjang gongjang gongjangjangeun Gang gongjangjangida.']],
  },
};

export const pickRandom = (list, not) => {
  const options = list.length > 1 ? list.filter((x) => x !== not) : list;
  return options[Math.floor(Math.random() * options.length)];
};
