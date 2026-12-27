// Port Azure. Metres, seconds, headings clockwise from north.
const blocks=[],lanes=[-240,-120,0,120,240],route=[[0,-240],[0,0],[240,0],[240,240],[-120,240],[-120,-120],[-240,-120],[-240,-240],[0,-240]]
let X,Z,yaw,heading,damage,impact,gate,camDist,cityKm,ai,checkpoint,driftBank,carRoll
opt.tune??=1
function cityStart(){
 X=0;Z=-240;yaw=heading=damage=impact=cityKm=driftBank=carRoll=0;gate=1;checkpoint=[X,Z,0];ai=[]
 if(mode===5)for(let i=0;i<3;i++)ai.push({x:4*(i-1),z:-232+i*7,gate:1,v:16+i*2,offset:4*(i-1),color:['#fb9c49','#55e9dd','#ab82fb'][i]})
 else for(let j of lanes)for(let k of [-1,1])ai.push({x:j+4*k,z:70*k+j*.45,v:k*(10+Math.abs(j)/40),color:k>0?'#64eee0':'#ffb045',cross:j===120||j===-120})
 for(let t of ai)if(t.cross)[t.x,t.z]=[t.z,t.x]
 flash(mode===5?'Follow the turquoise gates':'Port Azure  /  Free roam')
}
function recoverCity(){
 if(mode===5){[X,Z,yaw]=checkpoint;clock+=3}
 else if(Math.abs(X-Math.round(X/120)*120)<Math.abs(Z-Math.round(Z/120)*120)){X=clamp(Math.round(X/120)*120,-240,240);yaw=Z>0?PI:0}
 else{Z=clamp(Math.round(Z/120)*120,-240,240);yaw=X>0?-PI/2:PI/2}
 heading=yaw;speed=steer=damage=impact=0;flash(mode===5?'Repaired  +3 s':'Repaired')
}
function bump(force){
 if(impact<=0&&force>3){damage=Math.min(100,damage+force*.84);impact=.5;flash('Impact  /  '+Math.round(damage)+'% damage')}
 speed*=-.23;heading=yaw
}
function cityTick(dt){
 clock+=dt;impact=Math.max(0,impact-dt)
 let [,top,power,grip]=cars[opt.car],v=Math.abs(speed),dir=(keys.d?1:0)-(keys.a?1:0),brake=keys[' '],drifting=brake&&v>7
 steer+=(dir-steer)*dt*7
 const tune=opt.tune,traction=[1.28,1,.65][tune],push=keys.shift&&keys.w&&boost>0
 if(keys.w)speed+=dt*(speed<0?24:power*(.95+.07*tune)*(1-damage*.005)*(1-.5*v*3.6/top))
 else if(keys.s)speed-=dt*(speed>0?26:6)
 else speed=Math.sign(speed)*Math.max(0,v-dt*(1.9+.038*v))
 if(brake)speed*=1-.49*dt
 if(push){speed+=16*dt;boost=Math.max(0,boost-dt*.32)}else if(!keys.shift)boost=Math.min(1,boost+.09*dt)
 let limit=top/3.6*(1-damage*.004);speed=clamp(speed,-12,limit+12);if(!push&&speed>limit)speed-=dt*16
 let spin=steer*grip*Math.sign(speed)*Math.min(v*.19,2.25/(1+v*.025))*(drifting?1.62:1)
 yaw+=spin*dt;heading+=(yaw-heading)*dt*(drifting?2.45:10)*traction
 carRoll+=(spin-carRoll)*dt*6
 if(drifting&&Math.abs(heading-yaw)>.13)drift+=dt*v*5
 let nx=X+sin(heading)*speed*dt,nz=Z+cos(heading)*speed*dt
 let hit=Math.abs(nx)>252||Math.abs(nz)>252
 for(let b of blocks)if(Math.abs(nx-b.x)<b.w+1.35&&Math.abs(nz-b.z)<b.d+1.35){hit=true;break}
 if(hit)bump(v);else{X=nx;Z=nz;cityKm+=Math.abs(speed)*dt/1000}
 peak=Math.max(peak,speed)
 for(let t of ai){
 if(mode===5){
 if(t.gate>=route.length)continue
 let [a,b]=route[t.gate],dx=a+t.offset-t.x,dz=b+t.offset-t.z,r=Math.hypot(dx,dz)
 t.angle=Math.atan2(dx,dz)
 if(r<1)t.gate++;else{t.x+=dx/r*t.v*dt;t.z+=dz/r*t.v*dt}
 }else{let k=t.cross?'x':'z';t[k]+=dt*t.v;if(Math.abs(t[k])>252)t[k]=-Math.sign(t[k])*251;t.angle=(t.cross?PI/2:0)+(t.v<0?PI:0)}
 if(Math.hypot(t.x-X,t.z-Z)<3.35&&impact<=0&&v>2)bump(v+4)
 }
 if(mode===5&&Math.hypot(X-route[gate][0],Z-route[gate][1])<15){
 let [a,b]=route[gate++]
 if(gate===route.length){opt.records[5]=Math.min(clock,opt.records[5]||Infinity);save();menu('Finish');return}
 checkpoint=[a,b,Math.atan2(route[gate][0]-a,route[gate][1]-b)];flash('Gate '+(gate-1)+' / 8')
 }
}
function cityRank(){return 1+ai.filter(t=>t.gate===route.length||t.gate>gate||(t.gate===gate&&gate<route.length&&Math.hypot(t.x-route[gate][0],t.z-route[gate][1])<Math.hypot(X-route[gate][0],Z-route[gate][1]))).length}
function cityStatus(){
 if(clock<until)return notice
 if(mode===4)return 'Port Azure · '+cityKm.toFixed(2)+' km · '+Math.floor(drift)+' PTS'
 if(gate>=route.length)return 'Finish'
 let [a,b]=route[gate],ang=Math.atan2(a-X,b-Z)-yaw
 return fmt(clock)+' · P'+cityRank()+'/4 · '+['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(ang*4/PI)%8+8)%8]+' '+Math.round(Math.hypot(a-X,b-Z))+' m · '+gate+'/8'
}
seed=605
for(let x of [-180,-60,60,180])for(let z of [-180,-60,60,180]){
 if(x===-180&&z===-60||x===60&&z===-180)continue
 for(let i of [-1,1])for(let j of [-1,1]){
 let n=blocks.length,h=Math.floor(2+rand()*(z>0?14:6))*4
 blocks.push({x:x+i*23,z:z+j*23,w:16+rand()*5,d:17+rand()*4,h,color:['#ffc77f','#73efd8','#ff7095','#e7adff'][n%4],n})
 }}
let facade=[]
function texture(i){
 if(facade[i])return facade[i]
 let t=document.createElement('canvas');t.width=256;t.height=512;let k=t.getContext('2d')
 let accent=blocks[i].color
 rect(0,0,256,512,gradient(k,0,512,[['#8d4a68','#60436a','#414263','#824c6b'][i%4],'#332746','#201c37']),k)
 for(let y=10;y<478;y+=18){
 rect(0,y-1,256,14,'#110f2660',k)
 for(let x=3;x<256;x+=16){rect(x,y,12,10,rand()<.22?accent+'c0':'#161733',k);rect(x,y,12,2,'#ffecce36',k)}
 }
 rect(0,480,256,4,accent,k);rect(0,487,256,25,'#141025',k)
 for(let x=0;x<256;x+=32)rect(x,490,28,21,accent+'55',k)
 k.font='bold 15px monospace';k.fillStyle='#ffeed6';k.textAlign='center';k.fillText(['NOVA   //   MOTORS','HORIZON HOTEL','AZURE   MARKET','LUNA   ARCADE'][i%4],128,506)
 return facade[i]=t
}
function cityDraw(){
 const sn=sin(yaw),cs=cos(yaw),f=H*(opt.cam?.64:.84),height=opt.cam?4.7:3.55,back=f*height/(H*.355),cx=X-back*sn,cz=Z-back*cs,mid=W/2
 let skyShift=Math.round(sin(yaw)*W*.24)
 c.drawImage(bg,skyShift,0);if(skyShift)c.drawImage(bg,skyShift-Math.sign(skyShift)*W,0)
 rect(0,Y,W,H-Y,gradient(c,Y,H,['#c07a89','#654476','#39305b']))
 let list=[]
 function view(x,z){return [(x-cx)*cs-(z-cz)*sn,(z-cz)*cs+(x-cx)*sn]}
 function ground(x,z,w,d,col){
 let vs=[view(x,z),view(x+w,z),view(x+w,z+d),view(x,z+d)],pts=[]
 for(let i=0;i<4;i++){let [a,b]=vs[i],[u,v]=vs[(i+1)%4]
 if(b>=1)pts.push(mid+f*a/b,Y+f*height/b)
 if((v>=1)!=(b>=1))pts.push(mid+f*(a+(u-a)*(1-b)/(v-b)),Y+f*height)}
 if(pts.length>=6)poly(col,pts)
 }
 ground(-255,-255,510,510,'#393349')
 for(let x of [-180,-60,60,180])for(let z of [-180,-60,60,180]){
 ground(x-48,z-48,96,96,'#db957f');ground(x-47.6,z-47.6,95.2,95.2,'#64526a')
 ground(x-46,z-46,92,92,'#493951')
 }
 for(let i of lanes)for(let j of [-240,-120,0,120]){
 if(Math.abs(i-X)>165&&Math.abs(i-Z)>165)continue
let drawZ=Math.hypot(i-X,j+60-Z)<165,drawX=Math.hypot(i-Z,j+60-X)<165
if(!drawZ&&!drawX)continue
for(let sign of [-1,1]){
 if(drawZ)ground(i+sign*.22,j+12,.13,96,'#ffb363');if(drawX)ground(j+12,i+sign*.22,96,.13,'#ffb363')
 if(drawZ)ground(i+sign*10,j+12,.2,96,'#e4c6b8');if(drawX)ground(j+12,i+sign*10,96,.2,'#e4c6b8')
 for(let n=j+13;n<j+108;n+=12){
 if(Math.hypot(i-X,n-Z)<120)ground(i+sign*5,n,.15,5,'#eddad5')
 if(Math.hypot(n-X,i-Z)<120)ground(n,i+sign*5,5,.15,'#eddad5')
 }}
 }
 for(let m of [-1,1]){
 ground(m*253,-254,1.8,508,'#ff815e');ground(-254,m*253,508,1.8,'#ff815e')
 for(let j of lanes)for(let k=-10;k<11;k+=4){
 ground(m*251,j+k,2.4,2,'#ffcc6a');ground(j+k,m*251,2,2.4,'#ffcc6a')
 }}
 for(let b of blocks){
 let [a,d]=view(b.x,b.z)
 if(d<-30||d>(low?180:290)||Math.abs(a)>Math.max(0,d)*mid/f+60)continue
 if(Math.abs(b.x-cx)<b.w+3&&Math.abs(b.z-cz)<b.d+3)continue
 list.push([d,()=>{
 let {x,z,w,d:depth,h,n}=b
 function wall(x1,z1,x2,z2,dark){
 let [a,u]=view(x1,z1),[b,v]=view(x2,z2),l=0,r=1
 if(Math.max(u,v)<1)return
 if(u<1){l=(1-u)/(v-u);a+=l*(b-a);u=1}
 if(v<1){r=(1-u)/(v-u);b=a+(b-a)*r;v=1}
 let left=mid+f*a/u,right=mid+f*b/v
 let reverse=right<left;if(reverse){[left,right]=[right,left];[u,v]=[v,u];[l,r]=[r,l]}
 if(right<0||left>W||right-left<.1)return
 let tex=texture(n),step=low||opt.quality==='Eco'?9:4
 let start=Math.max(0,Math.floor(left)),end=Math.min(W,Math.ceil(right)),span=right-left
 if(d>96&&low){
poly(dark?'#583958':'#754364',[left,Y+f*(height-h)/u,right,Y+f*(height-h)/v,right,Y+f*height/v,left,Y+f*height/u])
return
}
for(let i=start;i<end;i+=step){
 let t=clamp((i+step*.5-left)/span,0,1),inv=(1-t)/u+t/v,scale=f*inv,q=((1-t)*l/u+t*r/v)/inv
 if(reverse)q=1-q; c.drawImage(tex,clamp(Math.floor(q*255),0,255),512-h*4,Math.min(256-Math.floor(q*255),Math.max(1,step*256/span)),h*4,i,Y+(height-h)*scale,Math.min(step,end-i),h*scale+1)}
 let outline=[left,Y+f*(height-h)/u,right,Y+f*(height-h)/v,right,Y+f*height/v,left,Y+f*height/u]
 if(dark)poly('#130e294d',outline)
 if(d>110)poly('rgba(246,140,146,'+Math.min(.5,(d-110)/360)+')',outline)
 }
 if(Math.abs(cx-x)>w){let xx=x+Math.sign(cx-x)*w;wall(xx,z-depth,xx,z+depth,true)}
 if(Math.abs(cz-z)>depth){let zz=z+Math.sign(cz-z)*depth;wall(x-w,zz,x+w,zz,false)}
 }])
 }
 for(let t of ai){let [a,d]=view(t.x,t.z)
 if(d<3||d>200||Math.abs(a)>d*mid/f+4||t.gate===route.length)continue
 list.push([d,()=>{let x=mid+f*a/d,y=Y+f*height/d,w=f*2.7/d
 car(x,y,w,t.color,false)
 if(cos(t.angle-yaw)<0){rect(x-w*.43,y-w*.24,w*.26,w*.056,'#fff6b8');rect(x+w*.17,y-w*.24,w*.26,w*.056,'#fff6b8')}
 }])}
 if(mode===5&&gate<route.length){let [a,d]=view(...route[gate]);if(d>2)list.push([d,()=>{
 let x=mid+f*a/d,y=Y+f*height/d,s=f/d
 rect(x-10*s,y-9*s,s,9*s,'#58ffe1');rect(x+9*s,y-9*s,s,9*s,'#58ffe1');rect(x-10*s,y-9*s,20*s,s,'#58ffe1');rect(x-9*s,y-8*s,18*s,8*s,'#68ffce29')
 }])}
 list.sort((a,b)=>b[0]-a[0]);for(let a of list)a[1]()
 let size=Math.min(W*.48,H*(opt.cam?.23:.314))
 car(mid,H*.81,size,opt.paint,keys.s||keys[' '],carRoll*.12+clamp(yaw-heading,-.5,.5)*.4)
 if(impact>.23){c.strokeStyle='#ff5a47';c.lineWidth=6;c.strokeRect(0,0,W,H)}
 rect(W*.03,H*.94,W*.22,4,'#fff4');rect(W*.03,H*.94,W*.22*boost,4,'#64e9eb')
 let side=Math.min(H*.24,W*.22),s=side/540
 c.save();c.translate(W*.97-side/2,H*.78-side/2)
 rect(-side/2,-side/2,side,side,'#130f29df')
 for(let j of lanes){rect(j*s-1,-252*s,2,504*s,'#776b8a');rect(-252*s,j*s-1,504*s,2,'#776b8a')}
 if(mode===5&&gate<route.length){
 c.strokeStyle='#6cfbe1';c.lineWidth=2;c.beginPath();for(let j=gate-1;j<route.length;j++)c.lineTo(route[j][0]*s,-route[j][1]*s);c.stroke()
 let [x,z]=route[gate];rect(x*s-3,-z*s-3,7,7,'#ffbd50')}
 for(let a of ai)rect(a.x*s-1,-a.z*s-1,3,3,'#ff7979')
 c.translate(X*s,-Z*s);c.rotate(yaw);poly('#fff9dc',[0,-6,4,5,0,3,-4,5]);c.restore()
}
