(function () {
  'use strict';
  const blocks = {
    'nouns-m': [0, 'Learn masculine nouns with der.', `
Where is the table?|Wo ist der Tisch?|der Tisch
The chair is new.|Der Stuhl ist neu.|der Stuhl
The market is open.|Der Markt ist offen.|der Markt
The dog is here.|Der Hund ist hier.|der Hund
Where is the bus?|Wo ist der Bus?|der Bus
The coffee is hot.|Der Kaffee ist heiß.|der Kaffee
The apple is small.|Der Apfel ist klein.|der Apfel
The train is late.|Der Zug hat Verspätung.|der Zug
The key is over there.|Der Schlüssel ist dort.|der Schlüssel
The park is big.|Der Park ist groß.|der Park`],
    'nouns-f': [0, 'Learn feminine nouns with die.', `
Where is the bag?|Wo ist die Tasche?|die Tasche
The school is over there.|Die Schule ist dort.|die Schule
The door is open.|Die Tür ist offen.|die Tür
The bottle is full.|Die Flasche ist voll.|die Flasche
The jacket is new.|Die Jacke ist neu.|die Jacke
The city is big.|Die Stadt ist groß.|die Stadt
Where is the stop?|Wo ist die Haltestelle?|die Haltestelle
The clock is over there.|Die Uhr ist dort.|die Uhr
The kitchen is small.|Die Küche ist klein.|die Küche
The milk is cold.|Die Milch ist kalt.|die Milch`],
    'nouns-n': [0, 'Learn neuter nouns with das.', `
Where is the book?|Wo ist das Buch?|das Buch
The window is closed.|Das Fenster ist zu.|das Fenster
The child is here.|Das Kind ist hier.|das Kind
The car is new.|Das Auto ist neu.|das Auto
The room is clean.|Das Zimmer ist sauber.|das Zimmer
The bread is fresh.|Das Brot ist frisch.|das Brot
Where is the bicycle?|Wo ist das Fahrrad?|das Fahrrad
The phone is over there.|Das Telefon ist dort.|das Telefon
The hotel is big.|Das Hotel ist groß.|das Hotel`],
    'nouns-pl': [0, 'Plural nouns use die in the nominative. Match them with sind.', `
Where are the books?|Wo sind die Bücher?|die Bücher
The children are here.|Die Kinder sind hier.|die Kinder
The apples are fresh.|Die Äpfel sind frisch.|die Äpfel
The shops are open.|Die Geschäfte sind offen.|die Geschäfte
The shoes are new.|Die Schuhe sind neu.|die Schuhe
The windows are closed.|Die Fenster sind zu.|die Fenster`],
    present: [1, 'Match the finite verb to its subject.', `
I live in Berlin.|Ich wohne in Berlin.|wohnen
You live in Hamburg. (Informal singular)|Du wohnst in Hamburg.|wohnen
He comes from Germany.|Er kommt aus Deutschland.|kommen
We are learning German.|Wir lernen Deutsch.|lernen
She reads a book.|Sie liest ein Buch.|lesen
I am eating an apple.|Ich esse einen Apfel.|essen
We are drinking water.|Wir trinken Wasser.|trinken
You speak German. (Informal singular)|Du sprichst Deutsch.|sprechen
I write an email.|Ich schreibe eine E-Mail.|schreiben
Anna works in Berlin.|Anna arbeitet in Berlin.|arbeiten`],
    separable: [1, 'The separable prefix goes to the end of a simple main clause.', `
I get up at seven.|Ich stehe um sieben Uhr auf.|aufstehen
We shop on Saturday.|Wir kaufen am Samstag ein.|einkaufen
Paul calls his mother.|Paul ruft seine Mutter an.|anrufen
I wake up early.|Ich wache früh auf.|aufwachen
The train arrives at eight.|Der Zug kommt um acht Uhr an.|ankommen
She brings a book along.|Sie bringt ein Buch mit.|mitbringen
I pick up Anna.|Ich hole Anna ab.|abholen`],
    adjectives: [2, 'A predicate adjective after sein has no adjective ending.', `
The room is warm.|Das Zimmer ist warm.|warm
The coffee is too hot.|Der Kaffee ist zu heiß.|heiß
The book is interesting.|Das Buch ist interessant.|interessant
This exercise is easy.|Diese Übung ist leicht.|leicht
The city is beautiful.|Die Stadt ist schön.|schön
The bag is heavy.|Die Tasche ist schwer.|schwer
The shoes are cheap.|Die Schuhe sind billig.|billig
I am tired today.|Ich bin heute müde.|müde
The kitchen is clean.|Die Küche ist sauber.|sauber`],
    connectors: [2, 'Use the connector to express contrast, addition or choice.', `
I learn German and English.|Ich lerne Deutsch und Englisch.|und
I am tired, but I am working.|Ich bin müde, aber ich arbeite.|aber
Do you drink coffee or tea? (Informal singular)|Trinkst du Kaffee oder Tee?|oder
I would like a coffee with milk.|Ich möchte einen Kaffee mit Milch.|mit
I am also coming tomorrow.|Ich komme morgen auch.|auch
We already have a table.|Wir haben schon einen Tisch.|schon
I am still waiting.|Ich warte noch.|noch
We are only staying until Friday.|Wir bleiben nur bis Freitag.|nur`],
    time: [3, 'Use um for a clock time and am for a day. Halb acht means half an hour before eight.', `
It is half past seven. (Use halb.)|Es ist halb acht.|halb
It is half past nine. (Use halb.)|Es ist halb zehn.|halb
The lesson starts at eight.|Der Kurs beginnt um acht Uhr.|Uhr
The shop is closed on Sunday.|Das Geschäft ist am Sonntag geschlossen.|Sonntag
I visit Anna on Monday.|Ich besuche Anna am Montag.|Montag
The train leaves at ten.|Der Zug fährt um zehn Uhr ab.|zehn
We open at nine.|Wir öffnen um neun Uhr.|neun
It is quarter past three.|Es ist Viertel nach drei.|Viertel`],
    numbers: [3, 'Read the number aloud and listen for the order of the digits or number parts.', `
I have two sisters.|Ich habe zwei Schwestern.|zwei
The shirt costs twelve euros. (Write the number in words.)|Das Hemd kostet zwölf Euro.|zwölf
The bag costs twenty-one euros. (Write the number in words.)|Die Tasche kostet einundzwanzig Euro.|einundzwanzig
Anna is nineteen years old. (Write the number in words.)|Anna ist neunzehn Jahre alt.|neunzehn
I live at number five. (Write the number in words.)|Ich wohne in Haus Nummer fünf.|fünf
We need three tickets.|Wir brauchen drei Fahrkarten.|drei
I have one euro.|Ich habe einen Euro.|einen
There are four chairs here.|Hier sind vier Stühle.|vier`],
    sounds: [3, 'Listen first, copy the rhythm, then say it again from memory.', `
I buy bread and milk.|Ich kaufe Brot und Milch.|Milch
The book is here.|Das Buch ist hier.|Buch
We play in the park.|Wir spielen im Park.|spielen
The street is long.|Die Straße ist lang.|Straße
I would like cheese.|Ich möchte Käse.|Käse
My sister lives in Munich.|Meine Schwester wohnt in München.|München
I am waiting for the train.|Ich warte auf den Zug.|Zug
The window is beautiful.|Das Fenster ist schön.|schön
I am eating ice cream.|Ich esse Eis.|Eis
That is my car.|Das ist mein Auto.|mein
The mirror is new.|Der Spiegel ist neu.|Spiegel
Where is the school?|Wo ist die Schule?|Schule
I do sports on Monday.|Ich mache am Montag Sport.|Sport
The stone is small.|Der Stein ist klein.|Stein
The house is big.|Das Haus ist groß.|Haus
The tree is tall.|Der Baum ist hoch.|Baum
The people are here.|Die Leute sind hier.|Leute
I buy two apples.|Ich kaufe zwei Äpfel.|Äpfel
I need oil.|Ich brauche Öl.|Öl
There are seven days in a week.|Die Woche hat sieben Tage.|sieben
The language is new to me.|Die Sprache ist neu für mich.|Sprache
I can speak German.|Ich kann Deutsch sprechen.|sprechen
I am here today.|Ich bin heute hier.|heute
I can help.|Ich kann helfen.|ich`],
    accusative: [4, 'A masculine direct object takes den or einen.', `
I see the dog.|Ich sehe den Hund.|den
She buys a coat.|Sie kauft einen Mantel.|einen
I need the key.|Ich brauche den Schlüssel.|den
We take the bus.|Wir nehmen den Bus.|den
He has a brother.|Er hat einen Bruder.|einen
I am looking for the station.|Ich suche den Bahnhof.|den
We see the table.|Wir sehen den Tisch.|den
I am drinking a tea.|Ich trinke einen Tee.|einen`],
    dative: [4, 'The recipient takes the dative. Mit also takes the dative.', `
I give the child a book.|Ich gebe dem Kind ein Buch.|dem
I am helping my brother.|Ich helfe meinem Bruder.|meinem
We are going by bus.|Wir fahren mit dem Bus.|dem
He talks to the woman.|Er spricht mit der Frau.|der
She plays with the children.|Sie spielt mit den Kindern.|den
The book belongs to him.|Das Buch gehört ihm.|ihm
I give her the key.|Ich gebe ihr den Schlüssel.|ihr
I am talking to you. (Informal singular)|Ich spreche mit dir.|dir`],
    endings: [4, 'Check the article, gender and case before choosing an adjective ending.', `
The small dog is here.|Der kleine Hund ist hier.|kleine
I see the small dog.|Ich sehe den kleinen Hund.|kleinen
She buys a red car.|Sie kauft ein rotes Auto.|rotes
I would like a cold drink.|Ich möchte ein kaltes Getränk.|kaltes
He lives in a small town.|Er wohnt in einer kleinen Stadt.|kleinen
The new book is here.|Das neue Buch ist hier.|neue
He is wearing a blue jacket.|Er trägt eine blaue Jacke.|blaue
We are going with the new teacher. (Male teacher)|Wir gehen mit dem neuen Lehrer.|neuen`],
    location: [4, 'With a two-way preposition, a position uses dative and a destination uses accusative.', `
The book is on the table.|Das Buch liegt auf dem Tisch.|dem
I put the book on the table.|Ich lege das Buch auf den Tisch.|den
The coat is hanging in the wardrobe.|Der Mantel hängt im Schrank.|im
I hang the coat in the wardrobe.|Ich hänge den Mantel in den Schrank.|den
The bag is next to the chair.|Die Tasche steht neben dem Stuhl.|dem
She puts the bag next to the chair.|Sie stellt die Tasche neben den Stuhl.|den`],
    order: [5, 'Put the finite verb in the second position of a statement, even after a time phrase.', `
Today I am working. (Start with “today”.)|Heute arbeite ich.|arbeite
Tomorrow we are going to Berlin. (Start with “tomorrow”.)|Morgen fahren wir nach Berlin.|fahren
On Monday she is learning German. (Start with “on Monday”.)|Am Montag lernt sie Deutsch.|lernt
I live in Hamburg. (Start with “in Hamburg”.)|In Hamburg wohne ich.|wohne
I drink coffee in the morning. (Start with “in the morning”.)|Am Morgen trinke ich Kaffee.|trinke
Today Anna is visiting her sister. (Start with “today”.)|Heute besucht Anna ihre Schwester.|besucht`],
    questions: [5, 'Start a yes/no question with the verb. In a W-question, the verb normally follows the question word.', `
Where do you live? (Informal singular)|Wo wohnst du?|wohnst
Where are you from? (Formal)|Woher kommen Sie?|kommen
What is your name? (Formal)|Wie heißen Sie?|heißen
Do you have time? (Informal singular)|Hast du Zeit?|Hast
Are you learning German? (Informal singular)|Lernst du Deutsch?|Lernst
When does the train arrive?|Wann kommt der Zug an?|kommt
How much does the shirt cost?|Wie viel kostet das Hemd?|kostet`],
    negation: [5, 'Use kein with a noun that would take ein or no article. Use nicht to negate the verb, an adjective or other part of the clause.', `
I have no car.|Ich habe kein Auto.|kein
We do not drink coffee.|Wir trinken keinen Kaffee.|keinen
The book is not expensive.|Das Buch ist nicht teuer.|nicht
I am not working today.|Ich arbeite heute nicht.|nicht
She does not have a sister.|Sie hat keine Schwester.|keine
Anna is not from Berlin.|Anna kommt nicht aus Berlin.|nicht
I do not understand.|Ich verstehe nicht.|nicht`],
    modal: [5, 'Conjugate the modal verb. Place the other verb in the infinitive at the end.', `
I can speak German.|Ich kann Deutsch sprechen.|kann
We must work today.|Wir müssen heute arbeiten.|müssen
I would like to buy a ticket.|Ich möchte eine Fahrkarte kaufen.|möchte
May I sit here?|Darf ich hier sitzen?|Darf
She wants to learn German.|Sie will Deutsch lernen.|will
You should drink water. (Informal singular)|Du sollst Wasser trinken.|sollst`],
    perfect: [5, 'Use a form of haben or sein and place the past participle at the end.', `
I bought a book.|Ich habe ein Buch gekauft.|gekauft
We went to Berlin. (By transport)|Wir sind nach Berlin gefahren.|gefahren
She drank coffee.|Sie hat Kaffee getrunken.|getrunken
I worked yesterday.|Ich habe gestern gearbeitet.|gearbeitet
Paul came home.|Paul ist nach Hause gekommen.|gekommen
We played football.|Wir haben Fußball gespielt.|gespielt`]
  };

  const bank = Object.entries(blocks).flatMap(([family, [section, note, rows]]) =>
    rows.trim().split('\n').map(line => {
      const [en, de, focus] = line.split('|');
      return { en, de, focus, family, section, note };
    })
  );

  const weeks = [
    ['Greetings and introductions', 'Names, alphabet, German sounds, sein and simple questions.', 'Introduce yourself in eight short sentences.'],
    ['People, work and hobbies', 'Countries, occupations, gender and noun plurals.', 'Describe where you live, work and what you like.'],
    ['Food, shopping and family', 'Prices, family words and the accusative.', 'Order something and ask how much it costs.'],
    ['Time and appointments', 'Clock times, weekdays, dates and modal verbs.', 'Arrange a time to meet. Do one A1 mock section.'],
    ['Daily routines', 'Separable verbs and everyday instructions.', 'Describe your morning and give a simple instruction.'],
    ['Directions and travel', 'Transport, places, location and destination.', 'Ask for directions and explain how to get there.'],
    ['Housing, weather and health', 'Rooms, forms and short written messages.', 'Describe your home or write a short appointment message.'],
    ['Review and mock exams', 'Mix the weak topics and practise all four exam skills.', 'Use the official A1 sample papers and revisit your error log.']
  ];
  const daily = [
    [
      ['Alphabet and greetings', 'Greet someone and spell your name aloud.', 'sounds questions'],
      ['German sounds and sein', 'Say where you are from and where you live.', 'sounds present'],
      ['Numbers, pronouns and endings', 'Say your age, phone number and house number.', 'numbers present endings'],
      ['Questions, word order and nicht', 'Ask and answer five questions about yourself.', 'questions order negation'],
      ['Formal and informal German', 'Give your address in a conversation using Sie.', 'questions present'],
      ['Introduction checkpoint', 'Introduce yourself in eight sentences from memory.', 'present questions sounds'],
      ['Week 1 review', 'Repeat your introduction and revisit the sounds you found difficult.', 'sounds numbers questions present']
    ],
    [
      ['Regular present-tense verbs', 'Describe where you work and what languages you speak.', 'present order'],
      ['Haben and occupations', 'Ask someone about their job and say what you have.', 'present questions accusative'],
      ['Gender and plurals', 'Say a singular and plural form for five nouns.', 'nouns-m nouns-f nouns-n nouns-pl'],
      ['Numbers from 20 to 100', 'Read five two-digit numbers aloud.', 'numbers time'],
      ['Hobbies and gern', 'Say what you like doing and ask someone about their hobbies.', 'present connectors questions'],
      ['Interview checkpoint', 'Interview someone about work, family, and free time.', 'questions present nouns-pl'],
      ['Week 2 review', 'Repeat a short description of your work and hobbies.', 'present numbers nouns-pl']
    ],
    [
      ['Accusative articles', 'Name what you are buying or looking for.', 'accusative nouns-m'],
      ['Kein, nicht and possessions', 'Say three things you do or do not have at home.', 'negation accusative endings'],
      ['Ordering with möchten', 'Order a drink and something to eat.', 'modal accusative'],
      ['Shopping and prices', 'Ask the price, listen to the answer and repeat it.', 'questions numbers accusative'],
      ['Family and possessives', 'Describe three people in your family.', 'endings present nouns-pl'],
      ['Shopping and speaking checkpoint', 'Make a request, then answer a question about the price.', 'modal questions numbers'],
      ['Week 3 review', 'Redo the food and shopping sentences you missed.', 'accusative negation modal']
    ],
    [
      ['Formal and everyday clock time', 'Say the same appointment time in two ways.', 'time numbers'],
      ['Weekdays, months and dates', 'Say when your next appointments are.', 'time order numbers'],
      ['Können and müssen', 'Tell someone what you can do and what you have to do today.', 'modal order'],
      ['Dürfen and wollen', 'Ask permission and explain what you want to do.', 'modal questions'],
      ['Listening and reading checkpoint', 'Use the study plan to open an official A1 sample section.', 'time numbers questions'],
      ['Writing and speaking checkpoint', 'Suggest a time to meet and reply to an invitation.', 'modal time questions'],
      ['Week 4 review', 'Review clock times and the verb at the end of a modal sentence.', 'time modal order']
    ],
    [
      ['Separable verbs and daily routines', 'Describe what you do first thing in the morning.', 'separable order'],
      ['Separable verbs and questions', 'Ask when someone gets up or arrives.', 'separable questions time'],
      ['Giving simple instructions', 'Practise asking someone to wait, sit, or come in.', 'imperative questions'],
      ['Invitations and replies', 'Invite someone and give a short reply.', 'modal questions connectors'],
      ['First dative patterns', 'Give a person something and say who comes with you.', 'dative location'],
      ['Requests checkpoint', 'Make a polite request and respond to it.', 'modal imperative dative'],
      ['Week 5 review', 'Give a short recap of your day and repeat your errors.', 'separable dative imperative']
    ],
    [
      ['Location with wo', 'Say where three objects or places are.', 'location dative'],
      ['Destination with wohin', 'Say where you are going or where you put an object.', 'location accusative'],
      ['Directions around town', 'Ask for directions and give two steps.', 'directions imperative questions'],
      ['Public transport', 'Say where you are going and how you will get there.', 'dative time directions'],
      ['Hotels and holidays', 'Ask about a room, its price and breakfast.', 'questions numbers directions'],
      ['Travel checkpoint', 'Describe a journey and when the train leaves.', 'time directions order'],
      ['Week 6 review', 'Explain a route and revisit location versus destination.', 'location directions dative']
    ],
    [
      ['Rooms and furniture', 'Describe where furniture is in your home.', 'location nouns-n adjectives'],
      ['Renting and the first Perfekt', 'Describe a flat and say what you did yesterday.', 'perfect adjectives location'],
      ['Health and appointments', 'Say what hurts and ask for an appointment.', 'health modal time'],
      ['Services and forms', 'Ask for a form and say which details you need.', 'service questions accusative'],
      ['Short messages', 'Write three lines to change an appointment.', 'service order time'],
      ['Perfekt checkpoint', 'Retell your day using haben and sein.', 'perfect order'],
      ['Week 7 review', 'Describe your home and repeat a short past-tense recap.', 'location perfect health']
    ],
    [
      ['Mixed repair day', 'Revisit the patterns that come up most in your error log.', 'dative accusative order'],
      ['Mock exam A warm-up', 'Practise introductions, listening and form details.', 'questions numbers service'],
      ['Word order repair', 'Rewrite missed statements and separable verbs.', 'order separable modal'],
      ['Mock exam B warm-up', 'Review clock times, directions and polite requests.', 'time directions modal'],
      ['Endings and articles repair', 'Say which case each example uses.', 'endings dative accusative'],
      ['Mock exam C warm-up', 'Practise a short message and a spoken past-tense recap.', 'service perfect order'],
      ['Final mixed review', 'Note which topics you can use comfortably without help.', 'questions negation perfect location']
    ]
  ].map(week => week.map(([title, task, topics]) => ({ title, task, topics: topics.split(' ') })));

  const extra = {
    0: [
      ['Good morning, Ms Keller.', 'Guten Morgen, Frau Keller.', 'sounds'],
      ['My last name is Keller.', 'Mein Nachname ist Keller.', 'present'],
      ['What is your first name? (Formal)', 'Wie ist Ihr Vorname?', 'questions'],
      ['I come from Pakistan.', 'Ich komme aus Pakistan.', 'present'],
      ['I am twenty years old.', 'Ich bin zwanzig Jahre alt.', 'numbers'],
      ['Can you repeat that, please? (Formal)', 'Können Sie das bitte wiederholen?', 'questions']
    ],
    1: [
      ['I work in a hospital.', 'Ich arbeite in einem Krankenhaus.', 'present'],
      ['My friend is a teacher. (Male teacher)', 'Mein Freund ist Lehrer.', 'present'],
      ['The tickets are here.', 'Die Fahrkarten sind hier.', 'nouns-pl'],
      ['She likes listening to music.', 'Sie hört gern Musik.', 'present'],
      ['What do you do for work? (Formal)', 'Was machen Sie beruflich?', 'questions'],
      ['The course has thirty participants.', 'Der Kurs hat dreißig Teilnehmer.', 'numbers']
    ],
    2: [
      ['I would like an apple, please.', 'Ich möchte bitte einen Apfel.', 'modal'],
      ['I buy the bread at the market.', 'Ich kaufe das Brot auf dem Markt.', 'accusative'],
      ['We have no milk.', 'Wir haben keine Milch.', 'negation'],
      ['How much do the tomatoes cost?', 'Wie viel kosten die Tomaten?', 'questions'],
      ['My sister cooks the soup.', 'Meine Schwester kocht die Suppe.', 'endings'],
      ['The cheese costs four euros.', 'Der Käse kostet vier Euro.', 'numbers']
    ],
    3: [
      ['The appointment is on Tuesday.', 'Der Termin ist am Dienstag.', 'time'],
      ['We meet at half past four. (Use halb.)', 'Wir treffen uns um halb fünf.', 'time'],
      ['I have to go now.', 'Ich muss jetzt gehen.', 'modal'],
      ['Can we meet on Friday?', 'Können wir uns am Freitag treffen?', 'modal'],
      ['May I call you tomorrow? (Formal)', 'Darf ich Sie morgen anrufen?', 'modal'],
      ['Is Monday a good day for you? (Formal)', 'Passt Ihnen Montag?', 'questions']
    ],
    4: [
      ['I switch on the light.', 'Ich mache das Licht an.', 'separable'],
      ['When do you get up? (Informal singular)', 'Wann stehst du auf?', 'separable'],
      ['Please wait here. (Formal)', 'Warten Sie bitte hier.', 'imperative'],
      ['Come in! (Informal singular)', 'Komm herein!', 'imperative'],
      ['Please sit down. (Formal)', 'Setzen Sie sich bitte.', 'imperative'],
      ['I will bring you a coffee. (Informal singular)', 'Ich bringe dir einen Kaffee.', 'dative'],
      ['Can you help me, please? (Formal)', 'Können Sie mir bitte helfen?', 'modal']
    ],
    5: [
      ['The bus stop is in front of the bank.', 'Die Haltestelle ist vor der Bank.', 'location'],
      ['I am going to the supermarket.', 'Ich gehe in den Supermarkt.', 'location'],
      ['Go straight ahead. (Formal)', 'Gehen Sie geradeaus.', 'directions'],
      ['Turn right at the next street. (Formal)', 'Biegen Sie an der nächsten Straße rechts ab.', 'directions'],
      ['Which bus goes to the station?', 'Welcher Bus fährt zum Bahnhof?', 'directions'],
      ['Is breakfast included?', 'Ist das Frühstück inbegriffen?', 'questions'],
      ['How much is one night?', 'Wie viel kostet eine Nacht?', 'numbers'],
      ['The train to Berlin leaves at six.', 'Der Zug nach Berlin fährt um sechs Uhr ab.', 'time']
    ],
    6: [
      ['My apartment has two rooms.', 'Meine Wohnung hat zwei Zimmer.', 'location'],
      ['The sofa is next to the window.', 'Das Sofa steht neben dem Fenster.', 'location'],
      ['We moved last week.', 'Wir sind letzte Woche umgezogen.', 'perfect'],
      ['My head hurts.', 'Mein Kopf tut weh.', 'health'],
      ['I need a doctor. (Use Arzt.)', 'Ich brauche einen Arzt.', 'health'],
      ['I would like an appointment for tomorrow.', 'Ich möchte einen Termin für morgen.', 'health'],
      ['Please fill in this form. (Formal)', 'Füllen Sie bitte dieses Formular aus.', 'service'],
      ['I cannot come today.', 'Ich kann heute nicht kommen.', 'service'],
      ['I was at the post office yesterday.', 'Ich war gestern auf der Post.', 'service']
    ],
    7: [
      ['First I work, then I shop.', 'Zuerst arbeite ich, dann kaufe ich ein.', 'order'],
      ['I am sending you a short message. (Formal)', 'Ich schicke Ihnen eine kurze Nachricht.', 'service'],
      ['I forgot the number.', 'Ich habe die Nummer vergessen.', 'perfect'],
      ['She put the keys on the table.', 'Sie hat die Schlüssel auf den Tisch gelegt.', 'location'],
      ['We went home by bus.', 'Wir sind mit dem Bus nach Hause gefahren.', 'perfect'],
      ['Please bring your ID with you. (Formal)', 'Bringen Sie bitte Ihren Ausweis mit.', 'imperative']
    ]
  };
  const topicNotes = {
    imperative: [5, 'In a formal request, put the verb first, followed by Sie. Bitte softens the request.'],
    directions: [5, 'Use short instructions and landmarks to give a route.'],
    health: [5, 'Say what hurts, then ask for help or an appointment.'],
    service: [5, 'Give the date and purpose clearly when making a request or writing a short message.']
  };
  const courseBank = Object.entries(extra).flatMap(([week, pairs]) => pairs.map(([en, de, family]) => {
    const base = bank.find(pair => pair.family === family);
    const [section, note] = topicNotes[family] ?? [base.section, base.note];
    return { en, de, family, section, note, week: Number(week) };
  }));
  globalThis.DD_LESSONS = { bank, weeks, daily, courseBank };
})();
