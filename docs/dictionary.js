(function () {
  'use strict';
  const common = `
der die das den dem des|the; article form depends on case, gender and number
denen|to whom; to those
ein eine einen einem einer eines|a; an; one
kein keine keinen keinem keiner keines|no; not a; not any
ich|I
mich mich selbst|me (accusative)
mir|me; to me (dative)
du|you (informal singular)
dich|you (informal singular, accusative)
dir|you; to you (informal singular, dative)
er|he
ihn|him (accusative)
ihm|him; to him; to it
sie Sie|she; they; formal you
ihr ihre ihren ihrem ihrer ihres|you all; her; their
ihnen Ihnen|to them; to you (formal)
es|it
wir|we
uns|us; to us
euch|you all; to you all
mein meine meinen meinem meiner meines|my
dein deine deinen deinem deiner deines|your (informal singular)
seine seinen seinem seiner seines|his; its
unser unsere unseren unserem unserer|our
euer eure euren eurem eurer|your (informal plural)
dies diese dieser dieses diesen diesem|this; these
jeder jede jedes jeden|every; each
welch welche welcher welches welchen welchem|which
bin bist ist sind seid war waren wäre sein|be; am; is; are; was
habe hast hat haben habt hatte hatten|have; has; had
werde wirst wird werden werdet|become; will
kann kannst können könnt|can; be able to
muss musst müssen|must; have to
darf darfst dürfen|may; be allowed to
will willst wollen|want to
soll sollst sollen|should; be supposed to
möchte möchtest möchten mag mögen|would like; like
und|and
oder|or
aber|but
denn|because; then (in a question)
weil|because
dass|that (conjunction)
wenn|when; if
als|than; as; when
auch|also; too
noch|still; yet; another
schon|already; even
nur|only
nicht|not
nie|never
immer|always
oft|often
manchmal|sometimes
sehr|very
zu|to; too; closed
so|so; like this
hier|here
da dort|there
dann|then
danach|after that
jetzt|now
heute|today
gestern|yesterday
morgen|tomorrow; morning when used as a noun
früh|early
spät|late
gleich sofort|right away
gern gerne|gladly; like to
lieber|rather; preferably
am|on the; at the (an dem)
im|in the (in dem)
ins|into the (in das)
ans|to the; onto the (an das)
zum|to the (zu dem)
zur|to the (zu der)
vom|from the (von dem)
beim|at the; while (bei dem)
mit|with; by
ohne|without
in|in; into
an|at; on; to; also a separable prefix
auf|on; onto; up; also a separable prefix
aus|out of; from
bei|at; with; near
für|for
gegen|against; around (time)
neben|next to
unter|under; among
über|over; above; about
zwischen|between
vor|before; in front of; ago
hinter|behind
nach|to; after
von|from; of
bis|until; up to
seit|since; for
um|at (time); around; in order to
pro|per
wo|where
wohin|where to
woher|where from
wann|when
was|what
wer|who
wen|whom (accusative)
wem|to whom (dative)
wie|how; like; as
warum|why
viel viele|much; many; a lot
wenig wenige|little; few
mehr|more
etwas|something; a little
alles|everything
nichts|nothing
niemand|nobody
man|one; people; you in general
heißt heiße heißen|be called; mean
spricht sprichst spreche sprechen|speak; talk
sieht sehe siehst gesehen sehen|see
liest lese lesen gelesen|read
iss isst esse essen gegessen|eat
trinkt trinkst trinke trinken getrunken|drink
schläft schlafe schlafen geschlafen|sleep
nimmt nimmst nehme nehmen genommen|take
fährt fährst fahre fahren gefahren|go by transport; drive
läuft laufe laufen gelaufen|run; walk
trägt trägst trage tragen|carry; wear
hilft helfe helfen geholfen|help
gibt gebe gibst geben gegeben|give; es gibt means there is or there are
trifft triffst treffe treffen|meet
weiß weißt wissen|know
kennt kenne kennen|know; be familiar with
versteht verstehe verstanden verstehen|understand
geht gehe gehst gegangen gehen|go; walk
kommt komme kommen gekommen|come
bleibt bleiben geblieben|stay
steht stehe stehen gestanden|stand; be upright
liegt liege liegen|lie; be located
sitzt sitze sitzen|sit
hängt hänge hängen|hang
fängt fange|start; catch
ruft rufe anrufen|call; telephone
holt hole abholen|get; pick up
bringt bringe bringen mitbringen|bring
wache wacht aufwachen|wake up
steht auf aufstehen|get up; stand up
schreibt schreibe geschrieben|write
finde findest findet gefunden|find
offen geöffnet|open
zu geschlossen|closed
ein|in; also used as a separable prefix (einkaufen)
ab|off; away; from (also a separable prefix)
mit|with; along (also a separable prefix)
hin her|toward there; toward here
Uhr|clock; o'clock
halb|half; in clock times, half an hour before the hour named
Viertel|quarter
Jahr Jahre Jahren|year; years
Euro Euros|euro; euros
Deutsch|German language
Englisch|English language
Deutschland|Germany
Berlin Hamburg München|German city name
Österreich|Austria
Schweiz|Switzerland
Hause|home in nach Hause or zu Hause
Straße Straßen|street; streets
Zimmer|room; rooms
Bücher Büchern|books (plural of Buch)
Kinder Kindern|children (plural of Kind)
Häuser Häusern|houses (plural of Haus)
Stühle Stühlen|chairs (plural of Stuhl)
Äpfel Äpfeln|apples (plural of Apfel)
Schuhe Schuhen|shoes (plural of Schuh)
Schwestern|sisters
Geschäfte Geschäften|shops; businesses
Fahrkarte Fahrkarten|ticket; tickets (for transport)
Haltestelle Haltestellen|stop; stops (for public transport)
Verspätung|delay
Übung Übungen|exercise; practice
Nummer Nummern|number; numbers
Getränk Getränke|drink; beverage
E-Mail E-Mails|email; emails
guten gute gutes guten|good
leider|unfortunately
bald|soon
fertig|ready; finished
fast|almost
ziemlich|quite; fairly
besonders|especially
zusammen|together
Hund Hunde Hunden|dog; dogs
Apfel|apple
Schlüssel|key; keys
Fahrrad Fahrräder Fahrrädern|bicycle; bicycles
Hotel Hotels|hotel; hotels
Wasser|water
Käse|cheese
Geschäft|shop; business
Anna Paul Lisa|given name
voll volle volles|full
kalt kalte kaltes kalten|cold
warm warme warmes|warm
leicht leichte leichtes|easy; light
schwer schwere schweres|difficult; heavy
billig billige billiges|cheap; inexpensive
lang lange langen|long
warte wartet warten|wait
öffne öffnet öffnen|open
gehöre gehört gehören|belong
lege legt legen|lay; put down
stelle stellt stellen|stand something up; put
ziehe zieht ziehen|pull; move house; draw
beide beiden beides|both
gefällt gefallen|please; appeal to
Lärm|noise
Tor Tore|gate; goal
schlage schlägst schlägt schlagen|hit; strike; beat
Trommel Trommeln|drum; drums
Suppe Suppen|soup; soups
wasche wäscht waschen|wash
Geld|money
Flugzeug Flugzeuge|airplane; airplanes
Preis Preise|price; prices
Pflanze Pflanzen|plant; plants
stirbt sterben|die
Sonne|sun
wächst wachsen|grow
tue tut tun|do
weh|sore; hurts in weh tun
Glück|luck; happiness
höre hört hören|hear; listen
Wetter|weather
Bild Bilder|picture; pictures
Pakistan|Pakistan
stimmt stimmen|be correct; agree
bereit|ready
Becker Schmidt|surname
Tom|given name
geht's|goes; short for geht es in Wie geht’s? (How are you?)
Wiedersehen|seeing each other again; auf Wiedersehen means goodbye
Köln|Cologne
Spanien|Spain
Europa|Europe
Madrid|Madrid
einfach|simple; simply
fülle füllen|fill
kreuzen kreuze|mark with a cross; a part of ankreuzen
bisschen|a little (ein bisschen)
Chinesisch|Chinese language
Nachname Nachnamen|surname; last name
Krankenhaus Krankenhäuser|hospital; hospitals
Freund Freunde|friend; boyfriend
beruflich|for work; professionally
Teilnehmer|participant; participants
Tomate Tomaten|tomato; tomatoes
kocht koche kochen|cook; boil
Termin Termine|appointment; appointments
Licht Lichter|light; lights
komm|come (informal command)
herein|in; inside, towards the speaker
setze setzt setzen|set; put; sit down in sich setzen
sich|oneself; himself; herself; themselves
Bank Banken|bank; banks
Supermarkt Supermärkte|supermarket; supermarkets
geradeaus|straight ahead
biege biegt biegen|bend; turn
nächste nächsten nächster nächstes|next
inbegriffen|included
letzte letzten letzter letztes|last; previous
umgezogen umziehen|moved house; move house
Kopf Köpfe|head; heads
Arzt Ärzte|doctor; doctors
Post|post office; mail
zuerst|first; at first
schicke schickt schicken|send
kurz kurze kurzen kurzer|short; brief
Nachricht Nachrichten|message; messages
vergesse vergisst vergessen|forget; forgotten
Ausweis Ausweise|ID card; ID cards
günstig günstige günstiger|inexpensive; favourable
anfangen|start; begin
pünktlich|on time; punctual
Hausaufgabe Hausaufgaben|homework assignment; homework
abfahren|leave; depart (for a bus, train or other transport)
krank kranke kranken|ill; sick
`;
  const numeric = 'null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn zwanzig'.split(' ');
  const plain = globalThis.DD.plain;
  const entries = new Map();

  function add(key, meaning, lemma = '') {
    key = plain(key);
    if (!key || !meaning) return;
    const known = entries.get(key) ?? [];
    if (!known.some(entry => entry.meaning.toLowerCase() === meaning.toLowerCase()) && known.length < 4) {
      entries.set(key, [...known, { meaning, lemma }]);
    }
  }
  for (const line of common.trim().split('\n')) {
    const [words, meaning] = line.split('|');
    words.split(' ').forEach(word => add(word, meaning));
  }
  numeric.forEach((word, index) => add(word, String(index)));
  for (const card of globalThis.DD.cards) {
    const word = globalThis.DD.wordOf(card);
    if (word) addWord(word);
  }
  for (const entry of globalThis.DD.week) {
    if (entry.de.includes(',')) entry.de.split(',').forEach(de => addWord([de.trim(), entry.en]));
    else addWord([entry.de, entry.en]);
  }
  function addWord([raw, meaning]) {
    const de = raw.replace(/^(der|die|das)\s+/i, '').replace(/\s*\([^)]*\)\s*/g, '').trim();
    add(de, meaning);
  }
  function lookup(word, extras = []) {
    const key = plain(word);
    if (/^\d+$/.test(key)) return [{ meaning: 'Number written in digits: ' + key }];
    const direct = [
      ...entries.get(key) ?? [],
      ...extras.flatMap(card => {
        const pair = globalThis.DD.wordOf(card);
        return pair && plain(pair[0].replace(/^(der|die|das)\s+/i, '')) === key ? [{ meaning: pair[1] }] : [];
      })
    ];
    if (direct.length) return direct;
    const value = key.replace(/^(ge)(?=.{4,})/, '');
    const stems = new Set();
    for (const ending of ['est', 'et', 'st', 't', 'e', 'en', 'em', 'er', 'es', 'n', 's']) {
      if (!value.endsWith(ending) || value.length - ending.length < 3) continue;
      const stem = value.slice(0, -ending.length);
      for (const form of [stem, stem + 'en', stem + 'n', stem + 'e', stem.replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u')]) stems.add(form);
    }
    return Array.from(stems).flatMap(stem => (entries.get(stem) ?? []).map(item => ({ meaning: item.meaning, lemma: stem }))).slice(0, 4);
  }
  globalThis.DD_DICTIONARY = { lookup };
})();
