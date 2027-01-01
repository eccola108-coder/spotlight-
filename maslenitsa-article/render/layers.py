"""The list of shots for snap.cjs: which scene, from where, which parts are left out."""
import json, math
R=lambda r,a=14:[[-math.cos(2*math.pi*i/a),0,-math.sin(2*math.pi*i/a),r] for i in range(a)]      # only what stands nearer to the middle than r
B=dict(w=2300,h=2497); K7=[20,21,22,23,24,25,26,27,28,29,37,38,39,40,41]
J={
 'tea':dict(k=0,**B),'tea2':dict(k=0,rot=.62,**B),'winter':dict(k=1,**B),'spring':dict(k=6,**B),
 'doll':dict(k=2,**B),'doll2':dict(k=2,rot=-.42,span=6.3,cy=2.25,**B),
 'pan':dict(k=3,rot=.5,tilt=.3,cy=1.0,span=6.9,**B),'sunpan':dict(k=3,rot=.2,tilt=.62,cy=.8,span=7.2,**B),
 'tug':dict(k=4,**B),'tug2':dict(k=4,rot=.32,**B),'peace':dict(k=7,**B),'fire':dict(k=5,t=2.2,**B),
 'family':dict(k=9,clip=[[0,1,0,-.2]]+R(2.15),hide=[7,8,9],**B),
 'kids':dict(k=7,hide=K7,clip=[[0,1,0,-.19],[0,0,1,1.5]]+R(2.95),**B),
 'sun':dict(k=6,cx=1.45,cy=4.05,span=3.4,w=1500,h=1500),
 'house':dict(k=1,hide=[8],clip=[[0,1,0,-.12]]+R(3.0),**B),
 'firs':dict(k=7,hide=[0,1]+list(range(2,20))+[20,25,26,27,28,29,30,31,32,33,34,35,36,37,39],clip=[[0,1,0,-.2],[1,0,0,-.85]]+R(3.3),**B),
}
print(json.dumps(J))
