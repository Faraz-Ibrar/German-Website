from reportlab.platypus import SimpleDocTemplate, Paragraph, Table, TableStyle, Spacer, PageBreak
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

pdfmetrics.registerFont(TTFont('Arial', r'C:\Windows\Fonts\arial.ttf'))
pdfmetrics.registerFont(TTFont('ArialBold', r'C:\Windows\Fonts\arialbd.ttf'))
styles=getSampleStyleSheet()
for s in styles.byName.values(): s.fontName='Arial'
styles['Title'].fontName='ArialBold'; styles['Title'].fontSize=20; styles['Title'].leading=24; styles['Title'].textColor=colors.HexColor('#195d4c')
styles['Heading2'].fontName='ArialBold'; styles['Heading2'].textColor=colors.HexColor('#a03a3a'); styles['Heading2'].spaceBefore=10; styles['Heading2'].spaceAfter=5
styles['BodyText'].fontSize=9.5; styles['BodyText'].leading=14
doc=SimpleDocTemplate('German_Grammar_Reference.pdf',pagesize=(210*mm,297*mm),rightMargin=17*mm,leftMargin=17*mm,topMargin=16*mm,bottomMargin=16*mm)
story=[]
def p(x): story.append(Paragraph(x,styles['BodyText']))
def h(x): story.append(Paragraph(x,styles['Heading2']))
def tab(rows,widths=None):
 t=Table(rows,colWidths=widths,repeatRows=1,hAlign='LEFT'); t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),colors.HexColor('#195d4c')),('TEXTCOLOR',(0,0),(-1,0),colors.white),('FONTNAME',(0,0),(-1,0),'ArialBold'),('FONTNAME',(0,1),(-1,-1),'Arial'),('FONTSIZE',(0,0),(-1,-1),9),('LEADING',(0,0),(-1,-1),12),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.HexColor('#f1f7f3'),colors.white]),('GRID',(0,0),(-1,-1),.35,colors.HexColor('#cbdad1')),('VALIGN',(0,0),(-1,-1),'MIDDLE'),('TOPPADDING',(0,0),(-1,-1),5),('BOTTOMPADDING',(0,0),(-1,-1),5)])); story.append(t); story.append(Spacer(1,5*mm))
story.append(Paragraph('German grammar reference',styles['Title']))
p('A1 study tables | Nominative, accusative and dative')
h('1  Personal pronouns')
tab([['Meaning','Nominative','Accusative','Dative'],['I / me','ich','mich','mir'],['you (informal singular)','du','dich','dir'],['he / him','er','ihn','ihm'],['she / her','sie','sie','ihr'],['it','es','es','ihm'],['we / us','wir','uns','uns'],['you (informal plural)','ihr','euch','euch'],['they / them','sie','sie','ihnen'],['you (formal)','Sie','Sie','Ihnen']],[140,115,115,115])
p('Nominative often marks the subject; accusative often marks the direct object; dative often marks the recipient. Verbs and prepositions also determine case.')
h('2  Definite and indefinite articles')
tab([['Case','Masculine','Feminine','Neuter','Plural'],['Nominative','der / ein','die / eine','das / ein','die / -'],['Accusative','den / einen','die / eine','das / ein','die / -'],['Dative','dem / einem','der / einer','dem / einem','den / -']],[105,95,95,95,95])
p('There is no plural form of ein. Use keine for “no” or omit the article. Dative plural nouns usually add -n if they do not already end in -n or -s: mit den Kindern.')
story.append(PageBreak())
h('3  Possessives before nouns')
p('Choose the stem for the owner, then the ending for the gender, number and case of the noun owned. These are possessive determiners, such as mein Buch.')
tab([['Owner','Stem','Meaning'],['ich','mein-','my'],['du','dein-','your (informal singular)'],['er / es','sein-','his / its'],['sie','ihr-','her'],['wir','unser-','our'],['ihr','euer-','your (informal plural)'],['sie / Sie','ihr- / Ihr-','their / your (formal)']],[140,110,235])
h('Possessive endings: example with mein-')
tab([['Case','Masculine','Feminine','Neuter','Plural'],['Nominative','mein','meine','mein','meine'],['Accusative','meinen','meine','mein','meine'],['Dative','meinem','meiner','meinem','meinen']],[105,95,95,95,95])
p('Examples: mein Ball, meine Tasche, mein Buch, meine Bücher; mit meinem Buch. Euer often drops its second e before an ending: eure, euren, eurem.')
p('Capital Ihr- refers to formal “your”; lower-case ihr- means “her” or “their.”')
story.append(PageBreak())
h('4  Adjective endings before a noun')
p('The adjective ending depends on the article, case, gender and number. The examples use klein (small).')
h('After a definite article: der, die, das')
tab([['Case','Masculine','Feminine','Neuter','Plural'],['Nominative','der kleine','die kleine','das kleine','die kleinen'],['Accusative','den kleinen','die kleine','das kleine','die kleinen'],['Dative','dem kleinen','der kleinen','dem kleinen','den kleinen']],[105,95,95,95,95])
h('After ein, eine or a possessive')
tab([['Case','Masculine','Feminine','Neuter','Plural*'],['Nominative','ein kleiner','eine kleine','ein kleines','meine kleinen'],['Accusative','einen kleinen','eine kleine','ein kleines','meine kleinen'],['Dative','einem kleinen','einer kleinen','einem kleinen','meinen kleinen']],[105,95,95,95,95])
p('* Ein has no plural; meine shows the pattern with a possessive. Examples: ein kleiner Ball; das kleine Haus; mit meinem kleinen Buch.')
h('Without an article')
tab([['Case','Masculine','Feminine','Neuter','Plural'],['Nominative','kleiner','kleine','kleines','kleine'],['Accusative','kleinen','kleine','kleines','kleine'],['Dative','kleinem','kleiner','kleinem','kleinen']],[105,95,95,95,95])
p('After a linking verb such as sein, the adjective has no ending: Das Haus ist klein.')
story.append(PageBreak())
h('5  Accusative and dative prepositions')
tab([['Always accusative','Common meaning','Always dative','Common meaning'],['durch','through','aus','out of / from'],['für','for','außer','except / apart from'],['gegen','against / around','bei','at / near'],['ohne','without','mit','with'],['um','around / at (time)','nach','to / after'],['bis*','until / up to','seit','since / for'],['entlang**','along','von','from / of'],['','','zu','to'],['','','gegenüber','opposite']],[120,120,120,125])
p('* Bis is often used without an article or with another preposition: bis zum Bahnhof. ** Entlang commonly follows its accusative noun: den Fluss entlang.')
h('Two-way prepositions: location or destination')
p('an, auf, hinter, in, neben, über, unter, vor, zwischen')
tab([['Question','Case','Example'],['Where? Location','Dative','Das Buch liegt auf dem Tisch.'],['Where to? Destination','Accusative','Ich lege das Buch auf den Tisch.']],[115,105,265])
p('The distinction is location versus destination, not movement alone: Ich laufe im Park means I run within the park (dative). Ich laufe in den Park means I run into the park (accusative).')
p('Useful contractions: in dem = im; an dem = am; in das = ins; an das = ans. In dem Haus and im Haus are both correct.')
def footer(c,d):
 c.setFont('Arial',8); c.setFillColor(colors.HexColor('#68796f')); c.drawString(17*mm,10*mm,'GERMAN GRAMMAR  |  A1 REFERENCE'); c.drawRightString(193*mm,10*mm,str(d.page))
doc.build(story,onFirstPage=footer,onLaterPages=footer)
