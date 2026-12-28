import json,random,os,sys,datetime as dt,shutil
from PIL import Image,ImageDraw
random.seed(7)
out=sys.argv[1]; os.makedirs(out+'/fotos',exist_ok=True)
base=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','beispiel.json')))
D={k:v for k,v in base.items()}
D.pop('beispiel',None)
D['rev']=1
# Fotos
files=[]
for i in range(40):
    h=''.join(random.choice('0123456789abcdef') for _ in range(24))
    im=Image.new('RGB',(800,600),(random.randint(20,120),random.randint(80,200),random.randint(20,120))); dr=ImageDraw.Draw(im)
    for _ in range(25): x,y=random.randint(0,800),random.randint(0,600); dr.ellipse((x,y,x+random.randint(20,120),y+random.randint(20,120)),fill=(random.randint(0,90),random.randint(120,255),random.randint(0,90)))
    dr.text((20,20),f'Testfoto {i}',fill='white'); im.save(f'{out}/fotos/{h}.jpg',quality=70); files.append(h+'.jpg')
sn=['Northern Lights Auto','Gorilla Glue Automatic Extra Lang Benannt','Blue Dream Auto','OG Kush Autoflower','Amnesia Haze Auto','White Widow Auto','Critical+ Auto','Strawberry Cough','Lemon Haze Auto Feminized Limited Edition','Cheese Auto','AK-47 Auto','Purple Punch','Zkittlez Auto','Wedding Cake Auto','Runtz Auto','Gelato Auto','Sour Diesel Auto','Jack Herer Auto','Girl Scout Cookies','Do-Si-Dos Auto','Mimosa Auto','Banana Kush Auto','Bruce Banner Auto','Skywalker OG Auto','Super Skunk Auto','Mac 1 Auto','Pineapple Express Auto','Green Crack Auto']
D['sorten']=[{'id':f's{i}','name':n,'kuerzel':n[:2].upper(),'zuechter':random.choice(['Beispielsamen','Sehr Langer Zuechtername GmbH & Co. KG','Seedbank X']),'blueteSoll':str(random.choice([26,28,30,35])),'ernteSoll':str(random.choice([70,75,80,90])),'generation':random.choice(['F1','F2','BX1','S1']),'hoehe':'80 bis 120 cm','ertrag':'450 g/m²','thc':'20 %','cbd':'unter 1 %','aroma':'Zitrus, Erde, Pfeffer, Beere und noch mehr Aroma damit der Text lang wird','beschreibung':'Lange Beschreibung. '*12,**({'archiviert':True} if i%9==8 else {})} for i,n in enumerate(sn)]
D['schraenke']=[{'id':f'k{i}','name':f'Schrank {i+1}','licht':'LED','watt':random.choice([100,150,240,480])} for i in range(4)]
D['chargen']=[]
for i in range(40):
    s=D['sorten'][i%len(sn)]
    D['chargen'].append({'id':f'c{i}','name':'','sorteId':s['id'],'samenart':'feminisiert','herkunft':random.choice(['gekauft','eigene Zucht']),'bezug':'Shop','chargennr':f'X-{1000+i}','datum':f'202{5+i%2}-{1+i%12:02d}-{1+i%27:02d}','mutter':'','vater':'','generation':s['generation'],'anzahl':random.choice([5,10,12]),'preis':random.randint(20,60),'lagerort':'Kühlschrank Fach '+str(i%3+1),'getestet':'','gekeimt':'','keimtestDatum':'','notiz':'','entnahmen':[]})
D['pflanzen']=[];D['ereignisse']=[];eid=0
def neu(): 
    global eid; eid+=1; return f'e{eid}'
start=dt.date(2026,12,27)-dt.timedelta(days=68)
dgs=[('Durchgang Herbst 2026 – Schrank 1 (Experiment mit längerem Namen)',start,'aktiv'),('Frühling 2026',dt.date(2026,2,1),'geerntet'),('Winter 2025/26',dt.date(2025,10,1),'geerntet'),('Sommer 2025',dt.date(2025,5,1),'geerntet'),('Test-Durchgang',dt.date(2025,1,10),'abgebrochen')]
pn=0
for di,(dn,ks,stat) in enumerate(dgs):
    for k in range(6):
        pn+=1; pid=f'p{pn}'; s=D['sorten'][(pn*3)%len(sn)]
        p={'id':pid,'name':f'{["Pflanze","Lady","Big Bud"][k%3]} {chr(65+k)}{di+1}' + (' mit sehr langem Namen zum Testen' if k==2 and di==0 else ''),'sorteId':s['id'],'chargeId':f'c{(pn*3)%40}','durchgang':dn,'keimdatum':ks.isoformat(),'status':stat,'umzuege':[{'datum':ks.isoformat(),'schrankId':f'k{di%4}'}],'ernte':{},'medium':random.choice(['Erde','Coco','Hydro']),'topf':random.choice([7.5,11,15]),'bluete':(ks+dt.timedelta(days=28)).isoformat() if di else '','wuchs':random.choice(['kompakt','normal','streckend'])}
        if stat=='geerntet': p['ernte']={'datum':(ks+dt.timedelta(days=78)).isoformat(),'nass':random.randint(150,300),'trocken':random.randint(35,90),'tage':10,'aroma':random.randint(5,9),'wirkung':random.randint(5,9),'struktur':random.randint(5,9),'resistenz':random.randint(5,9),'notiz':'Gute Ernte'}
        D['pflanzen'].append(p)
    ps=[p for p in D['pflanzen'] if p['durchgang']==dn]; ids=[p['id'] for p in ps]
    laenge=68 if stat=='aktiv' else 78 if stat=='geerntet' else 30
    for day in range(1,laenge+1):
        d=ks+dt.timedelta(days=day-1); ds=d.isoformat()
        if day%3==2:
            D['ereignisse'].append({'id':neu(),'datum':ds,'zeit':'18:00','typ':'ansatz','pflanzenIds':ids,'notiz':'Ansatz mit einer längeren Notiz, damit Umbrüche geprüft werden. '*(day%2+1),'werte':{'ec':round(0.8+day/60,2),'ph':round(5.9+random.random()*.4,2)},'proPflanze':{},'fotos':[],'ansatz':{'liter':random.choice([5,10,15]),'ec':round(0.8+day/60,2),'ph':round(5.9+random.random()*.4,2),'grund':'','posten':[{'produktId':'calmag','menge':1.0},{'produktId':'ab','menge':8}],'ecWasser':0.4}})
        if day%7==0:
            pp={p['id']:{'hoehe':round(day*1.1+random.randint(0,6),1),'runoffEc':round(1+random.random(),2),'runoffPh':round(6+random.random()*.5,2)} for p in ps}
            fo=[{'datei':random.choice(files),'pflanzeId':p['id'],'original':f'IMG_{random.randint(1000,9999)}.jpg'} for p in ps]
            if random.random()<.2: fo[0].pop('original')
            D['ereignisse'].append({'id':neu(),'datum':ds,'zeit':'19:30','typ':'messung','pflanzenIds':ids,'notiz':'','werte':{'temp':round(22+random.random()*4,1),'rlf':random.randint(40,65)},'proPflanze':pp,'fotos':fo})
        if day%11==0: D['ereignisse'].append({'id':neu(),'datum':ds,'zeit':'12:00','typ':random.choice(['training','problem','wartung','zulauf']),'pflanzenIds':random.sample(ids,3),'notiz':'Ereignis '+str(day),'werte':{},'proPflanze':{},'fotos':[]})
D['aufgaben']=[{'id':f'a{i}','text':f'Aufgabe {i} mit etwas längerem Text','pflanzeId':'p1','faellig':'2026-12-2'+str(i),'alle':0,'erledigtAm':''} for i in range(1,6)]
D['regeln']=[]
json.dump(D,open(out+'/daten.json','w'),ensure_ascii=False,indent=1)
print(len(D['pflanzen']),len(D['ereignisse']),sum(len(e['fotos']) for e in D['ereignisse']))
