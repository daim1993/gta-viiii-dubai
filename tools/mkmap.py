#!/usr/bin/env python3
"""Builds src/map.js, the Downtown Dubai map used by the game.
  python3 mkmap.py                      hand-traced map (positions approximate)
  python3 mkmap.py downtown_raw.json    real map from an OpenStreetMap / Overpass export (out geom or nodes+ways)
Metres, x = east, z = south, Burj Khalifa at 0,0. Needs: pip install shapely"""
import sys,json,math,random,heapq
from shapely.geometry import LineString,Polygon,Point,box,MultiPolygon
from shapely.ops import unary_union,substring
from shapely import affinity
from shapely.strtree import STRtree
R=random.Random(5); LAT0,LON0=25.19719,55.27411
GRADE=.062
ways=[]; blds=[]; water=[]; parks=[]; sand=[]; runway=None; signals=[]; trees=[]
metro=[]; stations=[]; lots=[]; GR=[]; AIR=None; tarmac=[]
CL={'hwy':(4,0),'ramp':(1,0),'main':(3,1.5),'blvd':(2,2.5),'street':(2,.6),'small':(1,0),'svc':(1,0)}
def way(pts,cls,ln=None,one=False,lv=0,name='',smooth=True,med=None,park=None):
    l,m=CL[cls]; ln=ln or l; med=m if med is None else med
    if one: med=0
    if park is None: park=cls in('blvd','small','svc','street')
    if smooth and len(pts)>2:
        q=pts
        for _ in range(3):
            o=[q[0]]
            for a,b in zip(q,q[1:]): o+= [(a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25),(a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75)]
            q=o+[q[-1]]
        pts=q
    hw=(ln*3.5/2 if one else med+ln*3.5)+(2.4 if park and not one else .7)
    if cls=='ramp': hw=max(hw,4.1)
    ways.append(dict(l=LineString(pts),cls=cls,ln=ln,one=one,lv=lv,name=name,med=med,hw=hw,park=park and not one))
def curve(q,n=3):
    for _ in range(n):
        o=[q[0]]
        for u,v in zip(q,q[1:]): o+=[(u[0]*.75+v[0]*.25,u[1]*.75+v[1]*.25),(u[0]*.25+v[0]*.75,u[1]*.25+v[1]*.75)]
        q=o+[q[-1]]
    return q
def split(line,cls,ln,one,name,bridges,med=None,sm=3):
    L=LineString(curve(line,sm));cuts=[]
    for c,h in bridges: d=L.project(Point(c));cuts.append((max(0,d-h),min(L.length,d+h)))
    cuts.sort();p=0
    for x,y in cuts:
        if x>p+1: way(list(substring(L,p,x).coords),cls,ln,one,0,name,False,med)
        way(list(substring(L,x,y).coords),cls,ln,one,1,name,False,med);p=y
    if p<L.length-1: way(list(substring(L,p,L.length).coords),cls,ln,one,0,name,False,med)
def grid(poly,ang,du,dv,cls='small',jit=.18,names=('',),skip=.12):
    """local streets: two families of parallel lines inside a district, meeting the main roads at its edge"""
    P=Polygon(poly).buffer(0);c=P.centroid
    for fam,(a,d) in enumerate(((ang,dv),(ang+math.pi/2,du))):
        ux,uz=math.cos(a),math.sin(a);n=int(2600/d)
        for k in range(-n,n+1):
            if fam==0 and R.random()<skip: continue
            o=(k+R.uniform(-jit,jit))*d;x=c.x-uz*o;z=c.y+ux*o
            g=LineString([(x-ux*4000,z-uz*4000),(x+ux*4000,z+uz*4000)]).intersection(P)
            for q in getattr(g,'geoms',[g]):
                if q.geom_type=='LineString' and q.length>90: way(list(q.coords),cls,1,name=R.choice(names),smooth=False)
SZC=[(5126,560),(4364,521),(2959,150),(1150,60),(600,0),(0,0),(-500,-10),(-1000,-60),(-1500,-190),(-2000,-400),(-3732,-632),(-5532,-901)]
I0=(-253,-721);AX=(.48,-.877);BX=(.877,.48)
SP=lambda s,t:(I0[0]+s*AX[0]+t*BX[0],I0[1]+s*AX[1]+t*BX[1])
SC_=[SP(*q) for q in SZC]
SZL=LineString(curve(SC_,3))
AKP=[(10350,-4130),(9500,-3560),(8500,-3070),(7413,-2640),(6500,-2270),(5400,-1800),(4400,-1350),(3400,-900),(2700,-300),(2050,300),(1545,960),(1050,1400),(500,1700),(0,2120),(-500,2700),(-1000,3400),(-1300,3900)]
AKL=LineString(curve(AKP,3))
COAST=[(6900,-9560),(5200,-9260),(3900,-9020),(2900,-8680),(2230,-8230),(1800,-7980),(1350,-7450),(850,-6900),(320,-6250),(-100,-5700),(-650,-5000),(-1150,-4350),(-1900,-3350),(-2700,-2150),(-3500,-950),(-4150,50),(-4900,1200)]
def side(L,p0,p1,off,n=None):
    """a line beside L between the points nearest p0 and p1, off metres to its right"""
    a,b=L.project(Point(p0)),L.project(Point(p1));g=substring(L,min(a,b),max(a,b));o=g.offset_curve(-off if a<b else off)
    c=[q[:2] for q in o.coords];return c if Point(c[0]).distance(Point(p0))<Point(c[-1]).distance(Point(p0)) else c[::-1]
def interchange(L,off,c,cross,cls,ln,name,extra=[],R0=290,ramps=(1,1,1,1)):
    """a road carried over a dual carriageway, with the four right turns"""
    d=L.project(Point(c));q0,q1=L.interpolate(d-5),L.interpolate(d+5);m=L.interpolate(d);u=((q1.x-q0.x)/10,(q1.y-q0.y)/10)
    X=LineString(curve(cross,3));t=X.project(Point(m.x,m.y));w0,w1=X.interpolate(max(0,t-5)),X.interpolate(min(X.length,t+5));l=math.hypot(w1.x-w0.x,w1.y-w0.y);w=((w1.x-w0.x)/l,(w1.y-w0.y)/l)
    split(cross,cls,ln,False,name,[((m.x,m.y),off+38)]+extra)
    # right of a heading (x east, z south) is (-dz,dx)
    H=[u,(-u[0],-u[1])];W=[w,(-w[0],-w[1])]
    for k,(h,f) in enumerate(ramps and [(h,1) for h in H]+[(h,1) for h in W]):
        if not ramps[k]: continue
        rt=(-h[1],h[0]);O=W if k<2 else H;g=max(O,key=lambda z:z[0]*rt[0]+z[1]*rt[1])
        base=L if k<2 else X;s=base.project(Point(m.x-h[0]*R0,m.y-h[1]*R0));a=base.interpolate(s)
        oth=X if k<2 else L;e=oth.interpolate(oth.project(Point(m.x+g[0]*R0,m.y+g[1]*R0)))
        oa=off if k<2 else 0;ob=0 if k<2 else off
        A=(a.x+rt[0]*oa,a.y+rt[1]*oa);gr=(-g[1],g[0]);E=(e.x+gr[0]*ob,e.y+gr[1]*ob)
        way([A,(m.x-h[0]*R0*.5+rt[0]*(oa+34),m.y-h[1]*R0*.5+rt[1]*(oa+34)),(m.x-h[0]*95+g[0]*100,m.y-h[1]*95+g[1]*100),(m.x+g[0]*R0*.55-h[0]*(ob+34),m.y+g[1]*R0*.55-h[1]*(ob+34)),E],'ramp',1,True)
def uturn(p,q,d,k=70):
    m=((p[0]+q[0])/2+d[0]*k,(p[1]+q[1])/2+d[1]*k);way([p,(p[0]+d[0]*k*.7,p[1]+d[1]*k*.7),m,(q[0]+d[0]*k*.7,q[1]+d[1]*k*.7),q],'ramp',2,True)
def hand():
    global runway,AIR
    SZR='Sheikh Zayed Road';N0,S0=SC_[0],SC_[-1];canalX=(-1489,767)
    ne=side(SZL,S0,N0,15);sw=side(SZL,N0,S0,15)
    split(ne,'hwy',5,True,SZR,[(canalX,75)],sm=0);split(sw,'hwy',5,True,SZR,[(canalX,75)],sm=0)
    uturn(ne[-1],sw[0],(.5,-.86));uturn(sw[-1],ne[0],(-.57,.82))
    AK='Al Khail Road';e=side(AKL,AKP[-1],AKP[0],13);w=side(AKL,AKP[0],AKP[-1],13);BBX=[((7405,-2640),330)];split(e,'hwy',4,True,AK,BBX,sm=0);split(w,'hwy',4,True,AK,BBX,sm=0);uturn(e[-1],w[0],(.83,-.56));uturn(w[-1],e[0],(-.5,.86))
    # the big crossings
    interchange(SZL,15,I0,[(-1000,-1180),(-640,-930),I0,(130,-560),(493,-422),(830,-190),(1097,76),(1300,420),(1480,790),(1590,1060),(1720,1400),(1950,1900),(2250,2600),(2500,3350)],'main',3,'Financial Centre Road',[((1545,960),52)])
    interchange(SZL,15,(1299,-3245),[(400,-3650),(850,-3480),(1299,-3245),(1750,-2950),(2150,-2700),(2700,-2520),(3290,-2430)],'main',3,'Zabeel Street')
    interchange(SZL,15,(-2600,2250),[(-3830,380),(-3450,980),(-3060,1560),(-2600,2250),(-2050,2420),(-1300,2440),(-500,2700),(500,3060),(1500,3280),(2500,3350),(3300,3100),(3300,1900)],'main',3,'Al Meydan Road',[((-500,2700),52)])
    interchange(AKL,13,(3400,-900),[(3350,-4980),(3300,-4200),(3250,-3000),(3330,-1800),(3400,-900),(3420,-100),(3380,900),(3300,1900)],'main',3,'Oud Metha Road',R0=250)
    interchange(AKL,13,(500,1700),[(250,1290),(360,1480),(500,1700),(700,2050),(900,2500),(1000,3130)],'street',2,'Ras Al Khor Street',R0=230)
    f=lambda s,t:SP(s,t+next(t0+(t1-t0)*(s-a0)/(a1-a0) for (a0,t0),(a1,t1) in zip(SZC,SZC[1:]) if a1<=s<=a0))
    B='Sheikh Mohammed bin Rashid Boulevard'
    way([(130,-560),(-60,-480),(-230,-330),(-400,-130),(-520,120),(-530,400),(-400,640),(-170,800),(120,830),(380,740),(560,560),(620,330),(670,150),(780,0),(830,-190)],'blvd',2,name=B)
    way([(-230,-330),(-180,-180),(-170,20),(-180,170),(-230,330),(-380,390),(-530,400)],'small',name='Burj Khalifa Street')
    way([(-400,640),(-260,540),(-60,530),(120,620),(120,830)],'small',name='Old Town Street');way([(-60,530),(-80,690),(-170,800)],'small',name='Al Saaha Street')
    # service roads run beside Sheikh Zayed Road between the crossings
    for a,b,n1,n2 in((-330,-1700,'Downtown Service Road','Al Wasl Service Road'),(330,1500,'Trade Centre Street','Al Satwa Service Road'),(1500,2620,'Happiness Street','Al Satwa Service Road'),(-2300,-3400,'Al Quoz Service Road','Al Safa Service Road'),(-4060,-5350,'Al Quoz Service Road','Umm Suqeim Service Road'),(3300,4900,'Al Karama Service Road','Al Mankhool Service Road')):
        way(side(SZL,f(a,0),f(b,0),52 if b>a else -52),'svc',1,name=n1,smooth=False);way(side(SZL,f(a,0),f(b,0),-52 if b>a else 52),'svc',1,name=n2,smooth=False)
        k=1 if b>a else -1;lo,hi=min(a,b),max(a,b)
        for x0,x1 in((hi-60,hi-160),(lo+640,lo+540)): way([f(x1,15),f((x0+x1)/2,30),f(x0,52)],'ramp',1,True)
        for x0,x1 in((lo+40,lo+150),(hi-420,hi-310)): way([f(x0,52),f((x0+x1)/2,34),f(x1,16)],'ramp',1,True)
        for x0,x1 in((hi-40,hi-150),(lo+430,lo+320)): way([f(x0,-52),f((x0+x1)/2,-34),f(x1,-16)],'ramp',1,True)
        for x0,x1 in((lo+170,lo+60),(hi-520,hi-630)): way([f(x0,-15),f((x0+x1)/2,-32),f(x1,-52)],'ramp',1,True)
    way([f(-330,52),(-270,-400),(-180,-385)],'small');way([f(330,52),(70,-820),(200,-720)],'small');way([f(-330,-52),(-560,-560),(-700,-790)],'small');way([f(330,-52),(-260,-1090),(-480,-1180)],'small')
    way([(-515,90),(-610,50),f(-880,52)],'street',1,name='Al Ohood Street');way([(-530,400),(-700,340),f(-1180,52)],'street',1,name='Al Khail Mall Street');way([(-400,640),(-620,650),(-880,560),f(-1500,52)],'street',1,name='Al Sukook Street')
    way([f(-1700,52),(-1000,800),(-700,900),(-350,960),(0,980),(330,930),(640,800),(900,600),(1090,430),(1300,420)],'street',2,name='Al Asayel Street',med=1.2)
    way([(-170,800),(-185,966)],'small');way([(380,740),(440,880)],'small');way([(610,360),(820,420),(960,545)],'small');way([(-400,640),(-560,770),(-620,920)],'small')
    way([(-1300,1230),(-800,1270),(-300,1320),(250,1290),(750,1170),(1150,1010),(1480,790)],'street',1,name='Marasi Drive')
    for q in([(-700,900),(-745,1110),(-800,1270)],[(0,980),(-30,1150),(-40,1312)],[(640,800),(690,1000),(750,1170)]):
        L=LineString(q);m=L.length/2
        for a_,b_,v in((0,m-62,0),(m-62,m+62,1),(m+62,L.length,0)): way(list(substring(L,a_,b_).coords),'street',2,lv=v,smooth=False,name='Canal Bridge')
    way([(-1300,1230),(-1700,1500),(-2000,1900),(-2050,2420)],'street',1,name='Al Manara Street');way([(-800,1270),(-850,1700),(-900,2430)],'street',1,name='Marasi Link');way([(-300,1320),(-330,1800),(-400,2150),(-420,2450)],'small')
    way([(130,-560),(250,-800),(390,-1060),(520,-1300),(560,-1480),(690,-1800),(850,-2080),(1010,-2450),(1330,-2900),(1560,-3080)],'street',1,name='Al Saada Street')
    way([f(420,52),(290,-870),(690,-900)],'street',1,name='Gate Avenue');way([f(640,52),(390,-1060),(730,-1080)],'street',1,name='Al Mustaqbal Street');way([f(900,52),(540,-1345),(745,-1330)],'street',1,name='Trade Centre Street')
    way([(493,-422),(600,-640),(690,-900),(760,-1200),(760,-1420),(870,-1750),(850,-2080)],'street',1,name='Zabeel Palace Street')
    for s_,q in((1450,(690,-1800)),(1850,(850,-2080)),(2350,(1010,-2450))): way([f(s_,52),q],'small')
    way([(870,-1750),(1500,-1900),(1950,-1750)],'street',1,name='Zabeel Second Street');way([(1010,-2450),(1500,-2350),(1880,-2150)],'street',1)
    way([(1097,76),(1560,-120),(1800,-520),(1950,-1100),(1950,-1750),(1880,-2150),(1950,-2500),(2150,-2700)],'street',2,name='Zabeel Road',med=1.2);way([(1950,-1100),(2500,-1050),(3000,-1300),(3340,-1500)],'street',1,name='Al Wasl Gardens Street');way([(1800,-520),(2350,-560),(2700,-300)],'small')
    # north-west: Satwa, City Walk, Al Wasl, Jumeirah, the coast
    ST=[(-640,-930),(-480,-1180),(-340,-1420),(-120,-1800),(80,-2250),(300,-2900),(400,-3650)];BD=[(-800,-1330),(-1000,-1180),(-1100,-900),(-1150,-600),(-1330,-330),(-1500,-50),(-1500,330)]
    way(ST,'street',1,name='Al Satwa Road');way([(-640,-930),(-760,-700),(-900,-450),(-1060,-180),(-1250,80),(-1500,330),(-1800,700),(-2250,1150),(-2750,1850),(-3000,1640)][:9],'street',1,name='Al Safa Street')
    way([f(800,-52),(-340,-1420),(-620,-1450)],'small');way([f(-480,-52),(-900,-450),(-1150,-600)],'small');way([f(-900,-52),(-1060,-180),(-1330,-330)],'small');way([f(-1400,-52),(-1250,80)],'small');way([f(1500,-52),(-120,-1800)],'small');way([f(2050,-52),(80,-2250)],'small')
    way([(-480,-1180),(-620,-1300),(-800,-1330)],'small');way([(-760,-700),(-1100,-900)],'small');way(BD,'small',name='Al Badaa Street')
    AW=[(400,-3650),(-250,-3350),(-700,-2900),(-1250,-2100),(-1900,-1100),(-2400,-250),(-2950,650),(-3450,980),(-3750,1700),(-4150,2300)];AW=[(400,-3650),(-250,-3350),(-700,-2900),(-1250,-2100),(-1900,-1100),(-2400,-250),(-2900,560),(-3260,1260),(-3750,2050),(-4200,2800)]
    split(AW,'street',2,False,'Al Wasl Road',[((-2630,130),70)],med=1.2)
    JR=[(700,-4900),(100,-4600),(-500,-4350),(-830,-3990),(-1600,-3000),(-2400,-1800),(-3150,-650),(-3830,380),(-4250,1050)];split(JR,'street',2,False,'Jumeirah Road',[((-3480,-150),70)],med=1.2)
    way([(-800,-1330),(-1100,-1700),(-1390,-1900)],'street',1,name='Al Safa Link');way([(-1390,-1900),(-1700,-2250),(-2120,-2230)],'street',1);way([(-1150,-600),(-1700,-900),(-1990,-960)],'street',1,name='City Walk Street');way([(-1990,-960),(-2500,-1300),(-2790,-1230)],'street',1);way([(-1500,-50),(-2000,-250),(-2380,-280)],'street',1);way([(-2380,-280),(-2800,-420),(-3130,-680)],'street',1);way([(-620,-1450),(-500,-2100),(-700,-2900),(-1000,-3500),(-1230,-3480)],'street',1,name='Al Hudaiba Street');way([(-250,-3350),(-400,-3900),(-500,-4350)],'street',1,name='Al Mina Street');way([(-1500,330),(-1900,250),(-2560,20)],'small')
    grid([(-800,-1330),(-1100,-1700),(-1390,-1900),(-1900,-1100),(-1990,-960),(-1150,-600),(-1000,-1180)],-1.02,190,150,names=('Al Badaa Lane',))
    grid([(-1150,-600),(-1990,-960),(-2380,-280),(-1500,-50)],-1.02,200,150)
    grid([(-340,-1420),(-120,-1800),(80,-2250),(300,-2900),(400,-3650),(-250,-3350),(-700,-2900),(-500,-2100),(-620,-1450)],-1.1,150,130,names=('Al Satwa Lane',))
    grid([(-620,-1450),(-500,-2100),(-700,-2900),(-1250,-2100),(-1390,-1900),(-1100,-1700),(-800,-1330)],-1.02,170,140)
    grid([(-250,-3350),(-700,-2900),(-1250,-2100),(-1390,-1900),(-2120,-2230),(-1600,-3000),(-830,-3990),(-500,-4350)],-.93,175,125,names=('Jumeirah Lane',))
    grid([(-1390,-1900),(-1900,-1100),(-1990,-960),(-2790,-1230),(-2400,-1800),(-2120,-2230)],-.98,175,125,names=('Jumeirah Lane',))
    grid([(-1990,-960),(-2380,-280),(-3130,-680),(-2790,-1230)],-.98,175,125,names=('Jumeirah Lane',))
    grid([(400,-3650),(-250,-3350),(-500,-4350),(100,-4600),(700,-4900)],-1.1,165,130,names=('Al Hudaiba Lane',))
    grid([(-2900,600),(-3260,1260),(-3060,1560),(-2750,1850),(-2250,1150)],-.98,180,140,names=('Al Safa Lane',));grid([(-3260,1260),(-3750,2050),(-4200,2800),(-4250,1050),(-3830,380),(-3450,980)],-.98,180,130,names=('Umm Suqeim Lane',))
    grid([(-3060,1560),(-3260,1260),(-3750,2050),(-4200,2800),(-4180,3650),(-3700,3560),(-2780,2290)],-.98,190,140)
    # north-east: Karama, Mankhool
    way([(400,-3650),(700,-4300),(700,-4900)],'street',2,name='Khalid bin Al Waleed Road',med=1.2);way([(700,-4300),(1300,-4350),(1950,-4120)],'street',1,name='Kuwait Street');way([(700,-4900),(1500,-4950),(2450,-4800)],'street',1,name='Al Mankhool Road');way([(1300,-4350),(1500,-4950)],'street',1)
    grid([(850,-3480),(1299,-3300),(1950,-4120),(1300,-4350),(700,-4300),(400,-3650)],-.8,150,120,names=('Al Hudaiba Lane',));grid([(700,-4300),(1300,-4350),(1950,-4120),(2450,-4800),(1500,-4950),(700,-4900)],-.6,150,120,names=('Al Mankhool Lane',))
    way([(2130,-4100),(2650,-4350),(3300,-4400)],'street',2,name='Al Karama Street',med=1.2);grid([(2130,-4100),(2650,-4350),(3300,-4400),(3350,-4950),(2650,-4950)],-.35,140,115,names=('Al Karama Lane',));way([(1750,-2950),(1900,-3550),(2130,-4100)],'street',1,name='Zabeel Park Road');way([(3270,-3300),(2950,-3700),(2950,-4390)],'street',1)
    # south: Al Quoz workshops, Business Bay south, Design District, Hartland
    grid([(-1700,1500),(-2000,1900),(-2050,2420),(-900,2430),(-850,1700),(-800,1290),(-1300,1230)],.15,230,190,names=('Al Quoz Lane',),skip=0);grid([(-2600,2300),(-2050,2420),(-900,2430),(-500,2700),(-1000,3400),(-1250,3800),(-3650,3800)],.25,270,220,names=('Al Quoz Lane',),skip=0)
    grid([(-850,1700),(-900,2430),(-420,2450),(0,2090),(-330,1800)],.2,200,170);grid([(700,2050),(900,2500),(1000,3130),(2380,3330),(2250,2600),(1950,1900),(1720,1400),(1200,1400)],.3,180,140,names=('Hartland Lane',));grid([(1950,1900),(2250,2600),(2500,3350),(3300,3100),(3300,1900),(3330,1400),(2500,1300),(1800,1500)],.1,210,160,names=('Design District Street',))
    way([(1720,1400),(2500,1300),(3340,1400)],'street',1,name='Design District Street');way([(2050,300),(2500,600),(3400,500)],'street',1,name='Al Jaddaf Street');way([(2500,600),(2500,1300)],'street',1);grid([(1650,900),(2250,350),(2500,600),(3400,500),(3340,1400),(2500,1300),(1720,1400)],.1,220,170,names=('Al Jaddaf Lane',))
    way([(830,-190),(1010,-330),(1090,-520),(1120,-640)],'street',1,name='Airstrip Road');runway=dict(x=1260,z0=-1500,z1=-660,w=30)
    can=LineString(curve([(-5200,-250),(-4400,-60),(-3700,-130),(-3000,60),(-2300,330),(-1489,767),(-1150,1000),(-750,1110),(-300,1165),(200,1130),(650,1010),(1080,900)],2));water.append(('Dubai Canal',can.buffer(48,cap_style=1)))
    lake=Polygon([(-70,150),(20,110),(110,170),(215,150),(330,190),(400,270),(330,330),(215,300),(170,350),(200,430),(120,470),(10,440),(-60,360),(-110,250)]).buffer(18).buffer(-18).buffer(22).buffer(-14);water.append(('Burj Lake',lake))
    co=curve(COAST,3);sea=Polygon([(-9000,-12500),(6900,-12500)]+co+[(-9000,1200)]).buffer(0);sea=sea.union(LineString([(-1500,-3950),(-1750,-3580)]).buffer(0.1));water.append(('Arabian Gulf',sea));sand.append(LineString([q for q in co if q[0]<-60]).buffer(72,cap_style=2).difference(sea))
    creek()
    water.append(('Hartland Lagoon',Polygon([(2350,1700),(2900,1560),(3180,1720),(3100,2100),(2600,2300),(2300,2050)]).buffer(-20).buffer(30)));water.append(('Safa Pond',Point(-2560,760).buffer(75)));water.append(('Zabeel Lake',Polygon([(2350,-3350),(2650,-3480),(2800,-3300),(2600,-3130),(2380,-3180)]).buffer(20)))
    for q in([(-140,-150),(-60,-230),(90,-260),(150,-120),(110,40),(-10,95),(-120,90)],[(-120,150),(-60,120),(-40,380),(-60,480),(-190,470),(-170,330)],[(900,-1450),(1130,-1450),(1130,-760),(900,-760)],[(1330,-1500),(1850,-1500),(1800,-500),(1330,-420)],[(870,-80),(1000,80),(1180,330),(900,480),(720,330),(780,100)],
        [(1800,-2950),(2150,-2760),(2720,-2590),(3180,-2520),(3200,-3250),(2900,-3650),(2880,-4290),(2650,-4270),(2180,-4030),(1960,-3520)],[(-2300,1100),(-2750,560),(-2300,430),(-1850,650)],[(2050,-1000),(2500,-970),(2980,-1200),(3250,-1420),(3200,-2380),(2750,-2430),(2230,-2600),(2030,-2450),(1990,-1800)],[(-1500,380),(-1850,650),(-2200,1050),(-2350,1180),(-1700,900)]): parks.append(Polygon(q).buffer(0))
    sand.append(box(1140,-1560,1330,-600))
    metro.append([tuple(q) for q in LineString(side(SZL,f(-5300,0),f(4900,0),36)).simplify(.3).coords])
    for s_,n in((-4700,'Al Safa'),(-3050,'Al Quoz'),(-1500,'Business Bay'),(-560,'Burj Khalifa Dubai Mall'),(900,'Financial Centre'),(1750,'Emirates Towers'),(2560,'World Trade Centre'),(4000,'Al Karama')): stations.append((n,*f(s_,36)))
    N=lambda n,x,z,h,w=38,d=30,rot=0,st=0,sh='box':blds.append(dict(n=n,x=x,z=z,h=h,w=w,d=d,rot=rot,st=st,sh=sh))
    N('Burj Khalifa',0,0,828,130,130,0,9,'burj')
    blds.append(dict(n='The Dubai Mall',poly=[(210,-385),(430,-365),(640,-265),(745,-150),(690,-10),(600,60),(470,95),(260,60),(200,-90)],h=30,st=8,sh='mall'))
    N('Address Downtown',470,400,302,46,30,.3,1,'step');N('Address Sky View',-330,-330,260,34,24,.6,2,'twin');N('Address Boulevard',30,-440,370,44,30,.35,3,'step');N('Burj Vista 1',-330,-40,272,34,30,.5,0,'round');N('Burj Vista 2',-370,60,160,34,30,.5,0,'round')
    N('Dubai Opera',-300,190,34,90,46,.45,2,'opera');N('Opera Grand',-420,170,288,34,28,.1,3,'step');N('Il Primo',-420,290,356,32,32,0,0,'step');N('Forte 1',-300,420,300,32,28,.3,1);N('Forte 2',-350,470,200,30,26,.3,1);N('Act One',-120,440,220,30,24,0,2)
    N('Souk Al Bahar',275,400,20,110,50,.25,7,'low');N('Palace Downtown',170,540,34,90,60,.1,7,'low');N('Boulevard Point',470,650,280,34,30,.6,3,'step');N('29 Boulevard 1',300,690,190,30,26,.3,1);N('29 Boulevard 2',355,665,190,30,26,.3,1)
    N('Boulevard Plaza 1',-600,140,173,42,30,.8,2,'sail');N('Boulevard Plaza 2',-640,220,150,38,28,.8,2,'sail');N('The Residences',-300,630,160,36,28,.5,6);N('South Ridge 1',-60,900,150,30,30,0,6);N('South Ridge 2',40,905,150,30,30,0,6);N('Claren',-300,870,140,32,26,.2,1);N('Standpoint A',560,690,210,32,30,.6,0);N('Standpoint B',620,640,210,32,30,.6,0)
    N('The Index',300,-1180,326,50,26,.5,0,'slab');N('ICD Brookfield Place',600,-1000,282,46,46,.1,3);N('Gate Building',620,-1230,62,64,40,0,8,'gate');N('Rose Rayhaan',150,-1210,333,28,26,.5,2,'step');N('Marriott Marquis 1',-1350,1110,355,38,38,.5,3,'step');N('Marriott Marquis 2',-1230,1140,355,38,38,.5,3,'step')
    N('Volante',300,1210,180,30,26,.2,1);N('Bayswater',-450,1235,170,34,28,.1,0);N('Executive Tower',560,960,180,36,36,.3,1);N('Aspect Tower',120,1040,140,40,28,0,2)
    N('Museum of the Future',905,-2330,77,110,66,-1.05,3,'museum');N('Emirates Office Tower',960,-2230,355,46,46,.2,3,'tri');N('Jumeirah Emirates Towers',1050,-2290,309,42,42,1.2,3,'tri');N('World Trade Centre',1440,-3020,149,42,42,.5,6);N('One Zaabeel Tower',1620,-3160,305,44,38,.5,1,'slab');N('One Zaabeel Residences',1720,-3080,235,40,36,.5,1,'slab')
    N('Dubai Frame',2560,-3960,150,100,14,.45,9,'frame');N('Jumeirah Mosque',-1010,-3970,16,46,46,-.6,7,'mosque');N('Coca-Cola Arena',-1180,-760,38,130,100,-.5,8,'dome');N('City Walk',-1500,-820,24,120,60,-.98,6,'low');N('Etihad Museum',150,-4480,14,90,60,-.5,8,'dome');N('Four Seasons Jumeirah',-3300,-760,30,110,44,-1,7,'low');N('Safa Hospital',-2150,700,40,70,40,-.9,6,'low');N('Design District 1',2350,1400,42,70,40,.1,1,'low');N('Meydan Tower',1200,3150,160,40,34,.3,0,'step')
    for x,z in((-650,-1150),(-1000,-2250),(-300,-2500),(-1650,-1500),(-2200,-1500),(-1300,-3000),(-250,-3900),(950,-4000),(1500,-4600),(2750,-4650),(-3550,1500),(-1500,1900),(-1700,2900),(-600,2000),(1500,2300),(2700,2700),(350,-950),(150,560),(700,1080)): N('Mosque',x,z,14,34,34,R.uniform(-1,1),7,'mosque')
JZ=Polygon([(-250,-3350),(-700,-2900),(-1250,-2100),(-1900,-1100),(-2400,-250),(-2950,650),(-3260,1260),(-3750,2050),(-4200,2800),(-5000,2800)]+COAST[::-1])
QZ=Polygon([(-1300,1230),(-800,1290),(-850,1700),(-500,2700),(-1250,3900),(-4000,3900),(-2300,1900)])
def creek():
    """the Creek, old Dubai on both banks, Garhoud, Festival City and the airport"""
    global AIR
    C1=curve([(1700,-8450),(2050,-7920),(2500,-7540),(3000,-7220),(3500,-6930),(4030,-6690),(4542,-6355),(4950,-5850),(5400,-5250),(5900,-4600),(6506,-3915),(7050,-3250),(7413,-2640),(7400,-1950),(7050,-1300),(6650,-750)],3)
    L=LineString(C1);W=lambda d:next(a+(b-a)*(d-x)/(y-x) for (x,a),(y,b) in zip(WD,WD[1:]) if x<=d<=y);T=L.length
    WD=[(0,100),(700,88),(2600,96),(3700,125),(4700,170),(5700,190),(6600,200),(7600,230),(8300,330),(T+1,360)]
    g=unary_union([LineString([L.interpolate(d),L.interpolate(min(T,d+40))]).buffer(W(min(T,d+20))) for d in range(0,int(T),40)]).buffer(30).buffer(-30).simplify(1.2)
    water.append(('Dubai Creek',g))
    K='Al Khaleej Road'
    split([(700,-4900),(740,-5500),(960,-6250),(1330,-6950),(1690,-7360),(2160,-7830),(2560,-8180),(2950,-8420),(3600,-8650),(4700,-8800),(5900,-8720),(7000,-8000)],'main',3,False,K,[((2160,-7840),165)])
    way([(700,-4900),(1100,-5600),(1900,-6050),(2900,-6200),(3600,-5950),(4000,-5600)],'street',2,name='Khalid bin Al Waleed Road',med=1.2)
    way([(2450,-4800),(2900,-4950),(3350,-4980)],'street',1,name='Trade Centre Road')
    way([(1690,-7360),(2050,-7380),(2500,-7230),(3100,-6880),(3650,-6560),(4030,-6060),(4000,-5600)],'street',1,name='Al Seef Street')
    split([(3350,-4980),(3700,-5260),(4000,-5600),(4542,-6355),(5056,-6900)],'main',3,False,'Al Maktoum Bridge',[((4542,-6355),170)])
    split([(3190,-3000),(3700,-3120),(4400,-3330),(5300,-3560),(6506,-3915),(6980,-4420),(7300,-5290)],'main',3,False,'Sheikh Rashid Road',[((6470,-3900),260)])
    AR=[(5056,-6900),(5400,-6560),(5900,-6200),(6700,-5790),(7300,-5290),(8000,-4980),(8600,-4690),(9600,-4170),(10500,-3700)];way(AR,'main',3,name='Airport Road')
    way([(5056,-6900),(5900,-7350),(7000,-8000),(8300,-8800)],'main',3,name='Al Ittihad Road')
    way([(7000,-8000),(8000,-7930),(8900,-7620),(10200,-6950),(11050,-6350),(11330,-5300),(11080,-4250),(10500,-3700)],'main',3,name='Al Nahda Road')
    way([(2950,-8420),(3000,-7950),(3400,-7480),(3950,-7180),(4550,-7000),(5056,-6900)],'street',2,name='Baniyas Road',med=1.2)
    way([(4700,-8800),(4850,-8000),(4950,-7300),(5056,-6900)],'street',2,name='Salahuddin Road',med=1.2)
    way([(5400,-6560),(5430,-5880),(5830,-5330),(6330,-4680),(6980,-4420)],'street',2,name='Al Ittihad Creek Road',med=1.2)
    interchange(AKL,13,(5350,-1780),[(4400,-3330),(4700,-2700),(5130,-2150),(5350,-1780),(5480,-1350),(5480,-600)],'main',2,'Al Jaddaf Road',R0=230)
    interchange(AKL,13,(8640,-3140),[(8600,-4690),(8560,-4100),(8620,-3500),(8640,-3140),(8760,-2650),(8850,-1650)],'main',3,'Festival City Road',R0=240)
    grid([(700,-4900),(1100,-5600),(1900,-6050),(2900,-6200),(3600,-5950),(4000,-5600),(3700,-5260),(3350,-4980),(2900,-4950),(2450,-4800),(1500,-4950)],-.55,150,120,names=('Al Mankhool Lane','Al Raffa Lane'))
    grid([(700,-4900),(740,-5500),(960,-6250),(1330,-6950),(1690,-7360),(2050,-7380),(2500,-7230),(3100,-6880),(3650,-6560),(4030,-6060),(4000,-5600),(3600,-5950),(2900,-6200),(1900,-6050),(1100,-5600)],-.6,130,105,names=('Al Souk Lane','Al Fahidi Lane'))
    grid([(2950,-8420),(3000,-7950),(3400,-7480),(3950,-7180),(4550,-7000),(5056,-6900),(4950,-7300),(4850,-8000),(4700,-8800),(3600,-8650)],.45,135,108,names=('Naif Lane','Al Rigga Lane','Gold Souk Lane'))
    grid([(5056,-6900),(5900,-7350),(7000,-8000),(5900,-8720),(4700,-8800),(4850,-8000),(4950,-7300)],.5,160,125,names=('Hor Al Anz Lane',))
    grid([(5400,-6560),(5900,-6200),(6700,-5790),(7300,-5290),(6980,-4420),(6330,-4680),(5830,-5330),(5430,-5880)],.55,190,150,names=('Port Saeed Lane',))
    grid([(6980,-4420),(7300,-5290),(8000,-4980),(8600,-4690),(8560,-4100),(8600,-3560),(8330,-3330),(7450,-3130),(7000,-3850)],.46,170,130,names=('Al Garhoud Lane',))
    grid([(8600,-4690),(9600,-4170),(10250,-3840),(9400,-3400),(8780,-3420),(8620,-3560),(8560,-4100)],.46,170,130,names=('Umm Ramool Lane',))
    grid([(7000,-8000),(8000,-7930),(8900,-7620),(10200,-6950),(10650,-7450),(9700,-8250),(8300,-8800)],.46,170,135,names=('Al Qusais Lane',))
    grid([(3350,-4980),(3700,-5260),(4000,-5600),(4360,-6060),(4680,-5700),(5100,-5150),(5650,-4450),(6050,-3830),(5300,-3560),(4400,-3330),(3300,-3040),(3330,-4000)],.6,185,150,names=('Umm Hurair Lane','Oud Metha Lane'))
    grid([(4400,-3330),(5300,-3560),(6120,-3780),(6650,-3150),(6900,-2650),(6200,-2330),(5300,-1980),(4700,-2700)],.35,190,150,names=('Al Jaddaf Lane',))
    grid([(3440,-1100),(3300,-3040),(4400,-3330),(4700,-2700),(5130,-2100),(4300,-1500)],.3,200,155,names=('Healthcare City Lane',))
    grid([(3400,-500),(4350,-1100),(5480,-1580),(6350,-1950),(6400,-1300),(5900,-500),(5480,-600),(4300,150),(3380,500)],.3,200,160,names=('Al Jaddaf South Lane',))
    grid([(7950,-2620),(8700,-2940),(9500,-3330),(10050,-3650),(10300,-3000),(9700,-1900),(8850,-1650),(8050,-1500)],.42,180,150,names=('Festival City Lane',))
    parks.append(Polygon([(5350,-4600),(5600,-4950),(6150,-4180),(6250,-3990),(5950,-3870)]).buffer(0))
    # the airport: along and across the runways
    o=(7080,-7120);u=(.8883,.4592);n=(-.4592,.8883);F=lambda a,b:(o[0]+a*u[0]+b*n[0],o[1]+a*u[1]+b*n[1]);bx=lambda a0,a1,b0,b1:Polygon([F(a0,b0),F(a1,b0),F(a1,b1),F(a0,b1)])
    AIR=dict(o=o,u=u,a0=-250,a1=4350,b0=-750,b1=1235,rw=[[0,4000,0],[-50,3950,385]],poly=bx(-250,4350,-750,1235))
    for a0,a1,b in AIR['rw']: tarmac.append(bx(a0-60,a1+60,b-34,b+34))
    for b in(-175,192,575): tarmac.append(bx(60,3900,b-13,b+13))
    for a in(80,900,1750,2600,3400,3880): tarmac.append(bx(a-13,a+13,-175,575).difference(Polygon()))
    for a in(500,1350,2200,3050): tarmac.append(Polygon([F(a,0),F(a+30,0),F(a+190,192),F(a+155,192)]));tarmac.append(Polygon([F(a,385),F(a+30,385),F(a+190,575),F(a+155,575)]))
    tarmac.append(bx(380,3700,575,1050));tarmac.append(bx(500,3000,-395,-175));tarmac.append(bx(3000,3700,-330,-175))
    way([(7300,-5290),F(900,1300),F(1700,1292),F(2600,1300),(9600,-4170)],'street',2,name='Terminal Road',med=1.2)
    way([(8000,-7930),F(1050,-640),F(1700,-600),(8900,-7620)],'street',1,name='Terminal 2 Road')
    ang=math.atan2(u[1],u[0]);A=lambda nm,a,b,h,w,d,sh,st=3:blds.append(dict(n=nm,x=F(a,b)[0],z=F(a,b)[1],h=h,w=w,d=d,rot=ang,st=st,sh=sh,force=True))
    for nm,a0,a1 in(('Concourse C',620,1420),('Concourse B',1560,2460),('Concourse A',2600,3480)):
        k=round((a1-a0)/100);w=(a1-a0)/k
        for i in range(k): A(nm,a0+(i+.5)*w,812,24,w,46,'conc0' if i==0 else 'conc1' if i==k-1 else 'concourse')
    for nm,a0,a1 in(('Terminal 1',820,1220),('Terminal 3',1700,2350)):
        k=round((a1-a0)/100);w=(a1-a0)/k
        for i in range(k): A(nm,a0+(i+.5)*w,1145,30,w,130,'terminal')
    A('Control Tower',1470,1130,92,20,20,'atc');A('Terminal 2',1370,-470,18,230,90,'terminal')
    for i in range(7): A('Hangar',640+i*0+2050+i*0 if i>6 else 1700+i*105,-480,26,88,92,'hangar')
    for i in range(6): A('Cargo Shed',2560+i*95,-440,16,80,60,'shed',5)
    for i in range(5): A('Airport Hotel' if i==2 else '',2560+i*120,1165,(46,28,72,34,40)[i],60,34,'box',(0,4,1,6,3)[i])
    N=lambda n,x,z,h,w=38,d=30,rot=0,st=0,sh='box':blds.append(dict(n=n,x=x,z=z,h=h,w=w,d=d,rot=rot,st=st,sh=sh))
    N('Deira Clock Tower',5160,-6800,32,16,16,0,7,'clock');N('Festival Tower',8180,-2180,160,40,34,.4,1,'step');N('Creekside Hotel',8080,-1950,135,40,34,.4,3,'sail');N('Deira Twin 1',5250,-6290,102,34,30,.6,0,'round');N('Deira Twin 2',5330,-6200,102,34,30,.6,0,'round');N('Chamber Tower',4830,-6760,92,36,36,.7,1,'tri');N('Wafi Pyramid',4550,-3180,38,60,60,.5,7,'pyramid')
    N('Home',-1010,900,8,46,40,.35,7,'home')
    for x,z in((2300,-7150),(3300,-7800),(4300,-7600),(5700,-7900),(8300,-8350),(7700,-4600),(4300,-4600),(9200,-2600),(5000,-1000)): N('Mosque',x,z,14,34,34,R.uniform(-1,1),7,'mosque')
def height_zone(x,z,line,cls):
    p=Point(x,z);s=SZL.distance(p);d0=math.hypot(x-100,z-100)
    if x>3420 or z<-5000 or x>640 and z<-4950:
        if z<-4950 and x<4500 and z<-6000 and x<4100: return R.uniform(9,22),(16,28),(14,22),R.choice([7,7,5,6]),None
        if x>7600 and z>-3650: return (R.choice([24,36,60,90,140])*R.uniform(.8,1.2),(30,48),(24,34),None,None)
        if 6900<x<8700 and -5000<z<-3000: return R.uniform(8,13),(18,30),(14,20),6,'villa' if R.random()<.55 else None
        if 5200<x<7300 and -6600<z<-4300: return R.choice([24,36,55,80])*R.uniform(.8,1.2),(28,44),(22,32),None,None
        if x>7000 and z<-7300: return R.uniform(14,30),(26,44),(18,28),R.choice([4,5,6]),None
        if x>8600: return R.uniform(9,16),(34,60),(24,40),5,'shed'
        if x>3400 and z>-3600: return R.choice([16,24,40,60])*R.uniform(.8,1.2),(26,42),(20,30),None,None
        return R.choice([14,18,24,32,44])*R.uniform(.85,1.15),(20,36),(17,26),R.choice([4,5,6,6]),None
    if JZ.contains(p) or (x<-2300 and z<2300 and s>420): return R.uniform(6.5,10.5),(15,24),(13,19),5,'villa'
    if QZ.contains(p) and s>130: return R.uniform(7,13),(34,70),(26,46),5,'shed'
    if s<125:
        if -2200<x<1500 and z>-3100 and z<1300: return R.choice([90,120,150,180,210,240,290])*R.uniform(.85,1.12),(30,44),(24,34),None,None
        return R.choice([14,24,36,55,80,110])*R.uniform(.8,1.2),(26,46),(22,34),None,None
    if -200<x<260 and 500<z<800: return R.uniform(10,24),(22,34),(16,24),7,None
    if x<0 and z<-900 or x<-560 and z<0 or x<-1000 and z<1200: return R.uniform(7,20),(15,26),(13,20),5,'villa' if R.random()<.45 else None
    if z<-3300: return R.uniform(14,46),(22,36),(18,28),R.choice([6,4,5]),None
    if z>3000 or x>2600 and z<900: return R.uniform(8,24),(20,40),(18,28),5,None
    if x>1650 and z>900: return R.choice([24,36,60,90])*R.uniform(.8,1.2),(28,46),(22,34),None,None
    if z>1500: return R.choice([14,22,40,70])*R.uniform(.8,1.2),(26,42),(20,30),None,None
    if z>850: return R.choice([60,90,120,150,190])*R.uniform(.8,1.15),(28,42),(24,34),None,None
    if z<-560 and x>0: return R.choice([28,45,70,110,160])*R.uniform(.8,1.2),(30,50),(24,36),None,None
    if x>650: return R.uniform(12,40),(28,44),(20,30),None,None
    return R.choice([50,80,120,170,210])*R.uniform(.8,1.15),(28,40),(24,32),None,None
def osm(path):
    global runway
    d=json.load(open(path));nd={e['id']:(e['lon'],e['lat']) for e in d['elements'] if e['type']=='node' and 'lat' in e}
    X=lambda lo,la:((lo-LON0)*100790,(LAT0-la)*110770)
    hv={'motorway':'hwy','trunk':'hwy','primary':'main','secondary':'street','tertiary':'street','residential':'small','unclassified':'small','living_street':'small','motorway_link':'ramp','trunk_link':'ramp','primary_link':'ramp','secondary_link':'ramp','tertiary_link':'ramp'}
    fl=lambda v,q=None:(lambda m:float(m[0]) if m else q)(__import__('re').findall(r'[\d.]+',str(v or '')))
    for e in d['elements']:
        t=e.get('tags',{})
        if e['type']=='node':
            if t.get('highway')=='traffic_signals': signals.append(X(e['lon'],e['lat']))
            if t.get('natural')=='tree': trees.append(X(e['lon'],e['lat']))
            continue
        gs=[]
        if e['type']=='way': gs=[[X(p['lon'],p['lat']) for p in e['geometry'] if p]] if 'geometry' in e else [[X(*nd[i]) for i in e.get('nodes',[]) if i in nd]]
        elif 'members' in e: gs=[[X(p['lon'],p['lat']) for p in m.get('geometry',[]) if p] for m in e['members'] if m.get('role')=='outer']
        for g in gs:
            if len(g)<2: continue
            if t.get('highway') in hv and e['type']=='way':
                c=hv[t['highway']];one=t.get('oneway') in('yes','1','-1') or t['highway']=='motorway' or t.get('junction')=='roundabout'
                if t.get('oneway')=='-1': g=g[::-1]
                ln=int(fl(t.get('lanes'),0) or 0);ln=max(1,min(6,ln if one else round(ln/2))) if ln else (4 if c=='hwy' else 2 if one and c!='ramp' else CL[c][0] if c!='main' else 2)
                lv=int(fl(t.get('layer'),1) or 1) if t.get('bridge') not in(None,'no') else 0
                if t.get('tunnel') not in(None,'no') : lv=0
                way(g,c,ln,one,max(0,lv),t.get('name:en') or t.get('name',''),False,park=False if one else None)
            elif 'building' in t and len(g)>3:
                h=fl(t.get('height')) or (fl(t.get('building:levels'),0) or 0)*3.6
                blds.append(dict(n=t.get('name:en') or t.get('name',''),poly=g,h=h or None,st=None,sh='poly'))
            elif (t.get('natural')=='water' or t.get('waterway')=='riverbank') and len(g)>3: water.append((t.get('name:en') or t.get('name',''),Polygon(g).buffer(0)))
            elif t.get('leisure') in('park','garden','golf_course') or t.get('landuse') in('grass','recreation_ground'):
                if len(g)>3: parks.append(Polygon(g).buffer(0))
    known=[b for b in blds if b['h']]
    for b in blds:
        if b['h']: continue
        c=Polygon(b['poly']).centroid;n=sorted(k['h'] for k in known if Polygon(k['poly']).centroid.distance(c)<160);a=Polygon(b['poly']).area
        b['h']=n[len(n)//2] if n else (12 if a<400 else 24)
    for b in blds:
        if b['n']=='Burj Khalifa': b.update(sh='burj',x=0,z=0)
    xs=[p for w in ways for p in w['l'].coords];x1=max(p[0] for p in xs);z0=min(p[1] for p in xs)
    runway=dict(x=x1+140,z0=z0+100,z1=z0+940,w=30);sand.append(box(x1+30,z0+40,x1+210,z0+1000))
    e=(x1+110,z0+960);near=min((w for w in ways if w['cls'] in('main','street','small')),key=lambda w:w['l'].distance(Point(e)));q=near['l'].interpolate(near['l'].project(Point(e)));way([(q.x,q.y),e],'street',1,name='Airstrip Road')
real=len(sys.argv)>1
osm(sys.argv[1]) if real else hand()
# ---- junctions: snap loose ends, cut ground-level roads where they meet
# ---- no road may run into the water: real streets get a bridge, local lanes stop at the shore
def shore_fix():
    W0=unary_union([w[1] for w in water]) if water else None
    if W0 is None or W0.is_empty: return
    if not real:
        lag=[w[1] for w in water if 'Lagoon' in w[0]]
        for g in lag: way(list(g.buffer(26).simplify(1).exterior.coords),'small',1,name='Lagoon Road',smooth=False)
    out=[];nb=nc=0
    for w in ways:
        if w['lv'] or not w['l'].intersects(W0): out.append(w);continue
        L=w['l'];local=w['cls'] in('small','svc');m=22 if local else 24;cuts=[]
        for g in getattr(L.intersection(W0),'geoms',[L.intersection(W0)]):
            if g.geom_type!='LineString' or g.length<.5: continue
            d=sorted((L.project(Point(g.coords[0])),L.project(Point(g.coords[-1]))));cuts.append([max(0,d[0]-m),min(L.length,d[1]+m)])
        cuts.sort();mg=[]
        for c in cuts:
            if mg and c[0]<mg[-1][1]+20: mg[-1][1]=max(mg[-1][1],c[1])
            else: mg.append(c)
        p=0
        for x,y in mg:
            if x>p+12: out.append(dict(w,l=substring(L,p,x)))
            if not local and y-x<700: out.append(dict(w,l=substring(L,x,y),lv=1,park=False));nb+=1
            else: nc+=1
            p=y
        if p<L.length-12: out.append(dict(w,l=substring(L,p,L.length)))
    ways[:]=out;print('bridges added',nb,'lanes ended at the shore',nc)
shore_fix()
def pts(w): return [tuple(p[:2]) for p in w['l'].coords]
if not real:
    for w in ways:
        p=pts(w)
        for k in(0,-1):
            e=Point(p[k]);best=None
            for v in ways:
                if v is w: continue
                d=v['l'].distance(e)
                if d<(16 if v['cls']=='hwy' else 30 if w['cls'] not in('ramp','hwy') else 14) and (best is None or d<best[0]): best=(d,v)
            if best:
                v=best[1];q=v['l'].interpolate(v['l'].project(e));ends=[Point(pts(v)[0]),Point(pts(v)[-1])]
                q=min(ends,key=lambda t:t.distance(e)) if min(t.distance(e) for t in ends)<14 else q
                p[k]=(q.x,q.y)
        w['l']=LineString(p)
cut=[set() for _ in ways];tr=STRtree([w['l'].buffer(1) for w in ways])
for i,w in enumerate(ways):
    for j in tr.query(w['l'].buffer(1)):
        if j<=i: continue
        v=ways[j]
        ep=[pts(w)[0],pts(w)[-1],pts(v)[0],pts(v)[-1]]
        if w['lv']!=v['lv']:
            for e in ep:
                E=Point(e)
                if w['l'].distance(E)<.6 and v['l'].distance(E)<.6 : cut[i].add(e);cut[j].add(e)
            continue
        X=w['l'].intersection(v['l'])
        for g in getattr(X,'geoms',[X]):
            if g.is_empty: continue
            if g.geom_type=='Point' and not real: cut[i].add((g.x,g.y));cut[j].add((g.x,g.y))
        for e in ep:
            E=Point(e)
            if w['l'].distance(E)<.6 and v['l'].distance(E)<.6: cut[i].add(e);cut[j].add(e)
        if real:
            s=set((round(p[0],1),round(p[1],1)) for p in pts(v))
            for p in pts(w):
                if (round(p[0],1),round(p[1],1)) in s: cut[i].add(p);cut[j].add(p)
nodes=[];NG={}
def node(p):
    k=(round(p[0]/4),round(p[1]/4))
    for a in(-1,0,1):
        for b in(-1,0,1):
            for n in NG.get((k[0]+a,k[1]+b),[]):
                if math.hypot(nodes[n][0]-p[0],nodes[n][1]-p[1])<3: return n
    nodes.append([p[0],p[1]]);NG.setdefault(k,[]).append(len(nodes)-1);return len(nodes)-1
edges=[]
for i,w in enumerate(ways):
    L=w['l'];ds=sorted(set([0,L.length]+[L.project(Point(c)) for c in cut[i]]));q=[ds[0]]
    for d in ds[1:]:
        if d-q[-1]>5: q.append(d)
        elif d==L.length: q[-1]=d if len(q)>1 else q[-1]
    if q[-1]<L.length-1e-6: q.append(L.length)
    for a,b in zip(q,q[1:]):
        s=substring(L,a,b)
        if s.length<3: continue
        c=list(s.coords);na,nb=node(c[0]),node(c[-1])
        if na==nb and s.length<30: continue
        n=max(1,round(s.length/9));p=[[*s.interpolate(k/n,normalized=True).coords[0]] for k in range(n+1)];p[0]=nodes[na][:2];p[-1]=nodes[nb][:2]
        edges.append(dict(a=na,b=nb,p=p,w=w,L=s.length))
# largest connected part only
adj={}
for k,e in enumerate(edges): adj.setdefault(e['a'],[]).append(k);adj.setdefault(e['b'],[]).append(k)
seen={};best=[]
for n in range(len(nodes)):
    if n in seen: continue
    st=[n];seen[n]=n;c=[]
    while st:
        u=st.pop();c.append(u)
        for k in adj.get(u,[]):
            for v in(edges[k]['a'],edges[k]['b']):
                if v not in seen: seen[v]=n;st.append(v)
    if len(c)>len(best): best=c
B=set(best);edges=[e for e in edges if e['a'] in B]
# ---- heights: decks at 6.6 m per level, ramps fall away along the road
H=[0]*len(nodes);pq=[]
for e in edges:
    if e['w']['lv']:
        for n in(e['a'],e['b']):
            h=6.6*e['w']['lv']
            if h>H[n]: H[n]=h;heapq.heappush(pq,(-h,n))
adj={}
for k,e in enumerate(edges): adj.setdefault(e['a'],[]).append(k);adj.setdefault(e['b'],[]).append(k)
while pq:
    h,n=heapq.heappop(pq);h=-h
    if h<H[n]-1e-6: continue
    for k in adj.get(n,[]):
        e=edges[k]
        if e['w']['lv']: continue
        m=e['b'] if e['a']==n else e['a'];g=h-GRADE*e['L']
        if g>H[m]+.01: H[m]=g;heapq.heappush(pq,(-g,m))
for e in edges:
    n=len(e['p'])-1;ha,hb,L=H[e['a']],H[e['b']],e['L']
    for k,p in enumerate(e['p']):
        t=k/n
        if e['w']['lv']: y=max(ha+(hb-ha)*t,6.6*e['w']['lv'])
        else:
            y=max(0,ha-GRADE*t*L,hb-GRADE*(1-t)*L)
        p.append(y)
    y=[p[2] for p in e['p']]  # soften the crest and the foot of the ramp
    for _ in range(2): y=[y[0]]+[(y[i-1]+2*y[i]+y[i+1])/4 for i in range(1,len(y)-1)]+[y[-1]]
    for p,v in zip(e['p'],y): p[2]=v if v>.03 else 0
# ---- surfaces
gl=[]
for e in edges:
    run=[]
    for p in e['p']+[None]:
        if p and p[2]<.9: run.append(p[:2])
        else:
            if len(run)>1: gl.append(LineString(run).buffer(e['w']['hw'],cap_style=2 if e['w']['cls']=='hwy' else 1))
            run=[]
ro=unary_union(gl).buffer(3).buffer(-6).buffer(3)
wet=unary_union([w[1] for w in water]) if water else Polygon()
decks=unary_union([LineString([q[:2] for q in e['p']]).buffer(e['w']['hw']) for e in edges if max(q[2] for q in e['p'])>.5] or [Polygon()])
low=unary_union([LineString([q[:2] for q in e['p'] if .5<q[2]<5]).buffer(e['w']['hw']) for e in edges if sum(1 for q in e['p'] if .5<q[2]<5)>1] or [Polygon()])
ro=ro.difference(wet)
hz=unary_union([LineString([q[:2] for q in e['p']]).buffer(e['w']['hw']+1.2) for e in edges if e['w']['cls'] in('hwy','ramp')] or [Polygon()])
walkw=unary_union([LineString([q[:2] for q in e['p']]).buffer(e['w']['hw']+(6 if e['w']['cls']=='blvd' else 4.6)) for e in edges if e['w']['cls'] not in('hwy','ramp') and max(q[2] for q in e['p'])<1.5])
walk=walkw.difference(ro).difference(hz).difference(wet).difference(low).buffer(-.4).buffer(.4)
quay=wet.buffer(5).difference(wet).difference(ro).difference(low.buffer(1)); 
if runway: rw=box(runway['x']-runway['w'],runway['z0'],runway['x']+runway['w'],runway['z1'])
# ---- buildings
taken=unary_union([ro.buffer(5),decks.buffer(4),wet.buffer(6),walk]+([rw.buffer(20)] if runway else [])+([AIR['poly'].buffer(12)] if AIR else []));placed=[]
def rect(x,z,w,d,r): return affinity.translate(affinity.rotate(box(-w/2,-d/2,w/2,d/2),r,origin=(0,0),use_radians=True),x,z)
grid={}
def hits(p):
    b=p.bounds
    for i in range(int(b[0]//80),int(b[2]//80)+1):
        for j in range(int(b[1]//80),int(b[3]//80)+1):
            for q in grid.get((i,j),[]):
                if q.distance(p)<3.5: return True
    return False
def put(p):
    b=p.bounds
    for i in range(int(b[0]//80),int(b[2]//80)+1):
        for j in range(int(b[1]//80),int(b[3]//80)+1): grid.setdefault((i,j),[]).append(p)
out=[]
from shapely.prepared import prep
PT=prep(taken)
def ring(p,q=1): return [round(v,1) for c in list(p.exterior.coords)[:-1] for v in c[:2]]
def simple(p,t=.4): return p.simplify(t)
HM=next((b for b in blds if b['sh']=='home'),None)
if HM: # the player's home: a plot whose front gate opens on a street, close to the water
    blds.remove(HM);best=None;c0=Point(HM['x'],HM['z'])
    for e in edges:
        if e['w']['cls'] not in('street','small','svc','blvd') or max(q[2] for q in e['p'])>.1: continue
        L=LineString([q[:2] for q in e['p']])
        if L.distance(c0)>900 or L.length<70: continue
        for t in range(35,int(L.length-30),12):
            q=L.interpolate(t);q1=L.interpolate(t-2);q2=L.interpolate(t+2);h=math.atan2(q2.y-q1.y,q2.x-q1.x)
            for sd in(-1,1):
                o=e['w']['hw']+5.4+HM['d']/2;x=q.x-math.sin(h)*o*sd;z=q.y+math.cos(h)*o*sd;p=rect(x,z,HM['w'],HM['d'],h)
                if PT.intersects(p) or hits(p): continue
                sc=wet.distance(p)*2.2+c0.distance(Point(x,z))*.25
                if best is None or sc<best[0]: best=(sc,p,x,z)
    if best: put(best[1]);out.append(dict(n='Home',p=ring(best[1]),h=8,s=7,k='home'));print('home',[round(v) for v in(best[0],best[2],best[3])])
for b in blds:
    if 'poly' in b and 'x' not in b:
        p=Polygon(b['poly']).buffer(0)
        if p.geom_type!='Polygon': p=max(p.geoms,key=lambda g:g.area)
        if real:
            p=p.difference(ro)
            if p.is_empty: continue
            if p.geom_type!='Polygon': p=max(p.geoms,key=lambda g:g.area)
        else: p=p.difference(taken.buffer(2));p=max(getattr(p,'geoms',[p]),key=lambda g:g.area)
        if p.area<30: continue
        st=b['st'] if b['st'] is not None else (R.randint(0,3) if b['h']>45 else R.randint(4,7))
        p=simple(p,.8);put(p);c=p.representative_point();out.append(dict(n=b['n'],p=ring(p),h=round(b['h'],1),s=st,k=b['sh']));continue
    ok=None
    for k in range(400):
        a=k*2.4;r=k*.42;q=rect(b['x']+math.cos(a)*r,b['z']+math.sin(a)*r,b.get('w',130),b.get('d',130),b.get('rot',0))
        if b['sh']=='burj' or b.get('force') or not PT.intersects(q) and not hits(q): ok=q;break
    if ok is None: print('no room for',b['n']);continue
    put(ok);out.append(dict(n=b['n'],p=ring(ok),h=b['h'],s=b['st'] or 0,k=b['sh']))
park=unary_union(parks).difference(taken) if parks else Polygon()
if not real:
    BB=(min(nodes[n][0] for n in B)-90,min(nodes[n][1] for n in B)-90,max(nodes[n][0] for n in B)+90,max(nodes[n][1] for n in B)+90);PK=prep(unary_union([park]+sand).buffer(1));order=list(edges);R.shuffle(order)
    for e in order:
        w=e['w']
        if w['cls'] in('hwy','ramp') or max(q[2] for q in e['p'])>1: continue
        L=LineString([q[:2] for q in e['p']])
        for side in(-1,1):
            for row in range(2):
                d=8.0
                while d<L.length-8:
                    q=L.interpolate(d);q2=L.interpolate(min(L.length,d+1));q1=L.interpolate(max(0,d-1));h=math.atan2(q2.y-q1.y,q2.x-q1.x)
                    hh,(a,b2),(c,f),st,kd=height_zone(q.x,q.y,L,w['cls']);W=R.uniform(a,b2);D=R.uniform(c,f)
                    if row: hh*=.7
                    o=w['hw']+(7.5 if w['cls']=='blvd' else 6.2)+D/2+row*(D+9)+(5.5 if kd=='villa' else 0)
                    x=q.x-math.sin(h)*o*side;z=q.y+math.cos(h)*o*side;p=rect(x,z,W,D,h)
                    if R.random()<(.3 if row else .16): d+=R.uniform(14,30);continue
                    if not PT.intersects(p) and not PK.intersects(p) and not hits(p) and BB[0]<x<BB[2] and BB[1]<z<BB[3]:
                        put(p);s=st if st is not None else (R.choice([0,0,1,1,2,3,3,6]) if hh>45 else R.choice([4,5,6,8]))
                        k=R.choice(['box','box','step','slab','round','cut','sail','podium']) if hh>60 else kd or 'box'
                        out.append(dict(n='',p=ring(p),h=round(hh,1),s=s,k=k));d+=W+R.uniform(4,10)
                    else: d+=6
if not real: # fill the middles of the blocks
    n0=len(out);SR=[LineString([q[:2] for q in e['p']]) for e in edges if e['w']['cls'] in('small','street')];ST=STRtree(SR)
    for i in range(int(BB[0]//24),int(BB[2]//24)+1):
        for j in range(int(BB[1]//22),int(BB[3]//22)+1):
            x=(i+R.uniform(.2,.8))*24;z=(j+R.uniform(.2,.8))*22;p0=Point(x,z)
            if R.random()<.22: continue
            L=SR[ST.nearest(p0)];dd=L.distance(p0)
            if dd>120 or dd<26: continue
            hh,(a,b2),(c,f),st,kd=height_zone(x,z,L,'small')
            t=L.project(p0);q1=L.interpolate(max(0,t-2));q2=L.interpolate(min(L.length,t+2));h=math.atan2(q2.y-q1.y,q2.x-q1.x)
            for k in(1,.8,.62):
                p=rect(x,z,R.uniform(a,b2)*k,R.uniform(c,f)*k,h);pb=p.buffer(4.6 if kd=='villa' else 2,join_style=2)
                if PT.intersects(pb) or PK.intersects(p) or hits(pb) or p.area<90: continue
                put(p);out.append(dict(n='',p=ring(p),h=round(hh*.75,1),s=st if st is not None else R.choice([4,5,6,8]),k=kd or 'box'));break
    print('infill',len(out)-n0)
bl=unary_union([Polygon(list(zip(o['p'][::2],o['p'][1::2]))) for o in out])
blb=bl.buffer(3);park=park.difference(blb)
verge=unary_union([LineString([q[:2] for q in e['p']]).buffer(e['w']['hw']+17) for e in edges if e['w']['cls'] in('hwy','ramp') or max(q[2] for q in e['p'])>1]).buffer(14).buffer(-14)
PG=lambda ks:unary_union([Polygon(list(zip(o['p'][::2],o['p'][1::2]))) for o in out if (o['k'] in('villa','shed'))==(ks==1)] or [Polygon()])
pave=PG(0).buffer(20).buffer(14).buffer(-14).union(unary_union([Polygon(list(zip(o['p'][::2],o['p'][1::2]))).buffer(9) for o in out if o['k']=='shed'] or [Polygon()])).union(unary_union([w[1].buffer(38) for w in water if 'ake' in w[0] or 'ountain' in w[0]] or [Polygon()])).difference(verge).difference(ro).difference(wet).difference(park).difference(walk)
bx=box(min(nodes[n][0] for n in B)-1500,min(nodes[n][1] for n in B)-1500,max(nodes[n][0] for n in B)+1500,max(nodes[n][1] for n in B)+1500)
verge=verge.difference(ro).difference(wet).difference(walk).difference(bl.buffer(2)).difference(quay)
land=bx.difference(ro).difference(wet)
def polys(g,t=.25,mn=6):
    r=[]
    for p in getattr(g,'geoms',[g]):
        if p.geom_type!='Polygon' or p.area<mn: continue
        p=p.simplify(t)
        r.append([[round(v,1) for c in list(q.coords)[:-1] for v in c] for q in [p.exterior]+[h for h in p.interiors if Polygon(h).area>3]])
    return r
names=[];ni={}
def nm(s):
    if s not in ni: ni[s]=len(names);names.append(s)
    return ni[s]
used=sorted(set(n for e in edges for n in(e['a'],e['b'])));rem={n:i for i,n in enumerate(used)}
xs=[q[0] for e in edges for q in e['p']];zs=[q[1] for e in edges for q in e['p']]
BOX=[round(min(xs)-60),round(min(zs)-60),round(max(xs)+60),round(max(zs)+60)]
# ---- cut every surface into tiles, whole decimetres from the tile corner
TS=120
from shapely import prepare
def explode(g): return [p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>4]
LAY=dict(t=unary_union(tarmac) if tarmac else Polygon(),r=ro,p=pave,w=walk,q=quay.difference(unary_union(sand)) if sand else quay,g=park,v=verge,s=unary_union(sand).difference(ro).difference(wet).difference(walk) if sand else Polygon(),a=wet)
idx={}
for k,g in LAY.items():
    l=[p.simplify(.18) for p in explode(g)];idx[k]=(l,STRtree(l) if l else None)
T={}
def enc(p,ox,oz):
    o=[]
    for q in [p.exterior]+[h for h in p.interiors if Polygon(h).area>3]:
        c=[];last=None
        for v in list(q.coords)[:-1]:
            t=(round((v[0]-ox)*10),round((v[1]-oz)*10))
            if t!=last: c+=t;last=t
        if len(c)>=6: o.append(c)
    return o if o and len(o[0])>=6 else None
for ti in range(math.floor(BOX[0]/TS),math.floor(BOX[2]/TS)+1):
    for tj in range(math.floor(BOX[1]/TS),math.floor(BOX[3]/TS)+1):
        ox,oz=ti*TS,tj*TS;b=box(ox,oz,ox+TS,oz+TS);t={}
        cl={}
        for k,(l,tr) in idx.items():
            if not l: continue
            g=[]
            for q in tr.query(b):
                try: x=l[q].intersection(b)
                except Exception: x=l[q].buffer(0).intersection(b)
                g+=explode(x)
            cl[k]=g
            if g: t[k]=[z for z in (enc(p,ox,oz) for p in g) if z]
        land=b.difference(unary_union(cl.get('r',[])+cl.get('a',[]))) if cl.get('r') or cl.get('a') else b
        t['l']=[z for z in (enc(p,ox,oz) for p in explode(land)) if z]
        if not t['l']: del t['l']
        elif land.area>TS*TS-1: t['l']=1
        T[f'{ti},{tj}']=t
garages=[]
for e in R.sample(edges,len(edges)):
    w=e['w']
    if w['cls'] not in('street','small','svc') or max(q[2] for q in e['p'])>.1 or e['L']<60: continue
    q=e['p'][len(e['p'])//2];q0=e['p'][len(e['p'])//2-1];h=math.atan2(q[1]-q0[1],q[0]-q0[0]);x=q[0]-math.sin(h)*(w['hw']+3.2);z=q[1]+math.cos(h)*(w['hw']+3.2);p=Point(x,z)
    if ro.distance(p)<1.5 or any(math.hypot(x-g[0],z-g[1])<650 for g in garages) or hits(p.buffer(2.5)): continue
    garages.append([round(x,1),round(z,1)])
lake=[p for n,p in water if 'ake' in n or 'ountain' in n]
if AIR: AIR=dict(AIR);AIR.pop('poly')
M=dict(air=AIR,src='OpenStreetMap' if real else 'hand-traced',ts=TS,N=[[round(nodes[n][0],1),round(nodes[n][1],1),round(H[n],2)] for n in used],
 E=[[rem[e['a']],rem[e['b']],['hwy','ramp','main','blvd','street','small','svc'].index(e['w']['cls']),e['w']['ln'],int(e['w']['one']),round(e['w']['med'],1),round(e['w']['hw'],2),int(bool(e['w']['park'])),nm(e['w']['name']),[round(v,1 if k<2 else 2) for p in e['p'] for k,v in enumerate(p)]] for e in edges],
 names=names,T=T,B=out,run=runway,trees=[[round(a,1),round(b,1)] for a,b in trees],box=BOX,garage=garages,lake=[round(v,1) for c in list(lake[0].simplify(.5).exterior.coords)[:-1] for v in c[:2]] if lake else None,
 metro=[[round(v,1) for p in l for v in p] for l in metro],stations=[[n,round(x,1),round(z,1)] for n,x,z in stations])
s=json.dumps(M,separators=(',',':'),ensure_ascii=False)
head="'use strict';\n// Downtown Dubai. "+("Map data (c) OpenStreetMap contributors, ODbL." if real else "Traced by hand from known landmark positions; shapes are approximate.")+" Rebuild with tools/mkmap.py.\n"
open(sys.argv[2] if len(sys.argv)>2 else '../sunset/src/map.js','w').write(head+'const DXB='+s+';\n')
print('nodes',len(used),'edges',len(edges),'buildings',len(out),'named',sum(1 for o in out if o['n']),'tall>100',sum(o['h']>100 for o in out),'km',round(sum(e['L'] for e in edges)/1000,1),'bytes',len(s),'box',M['box'],'tiles',len(T),'garages',len(garages),'deck edges',sum(max(q[2] for q in e['p'])>1 for e in edges))
json.dump(M,open('/tmp/map.json','w'))
