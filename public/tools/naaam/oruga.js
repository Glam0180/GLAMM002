const ink='#1d1720', paper='#fff8de', tau=Math.PI*2
export function drawBug(c,points,t,s,chew){
  const scale=s.size/100
  const green='hsl('+s.color+' 94% 60%)', shade='hsl('+(s.color+13)+' 86% 44%)'
  c.save()
  c.lineJoin=c.lineCap='round'
  function path(d,fill,weight=5){
    const p=new Path2D(d)
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(weight){c.lineWidth=weight;c.strokeStyle=ink;c.stroke(p)}
  }
  function dot(x,y,r,fill,w=4){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill()
    if(w){c.strokeStyle=ink;c.lineWidth=w;c.stroke()}
  }
  const face=Math.cos(points[0].angle)<0?-1:1
  for(let i=points.length-1;i>=0;i--){
    const {x,y,angle}=points[i], gait=Math.sin(t-i*.88)
    const size=scale*(i===0?1.07:1-.24*(i/points.length)**3)
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size*face)
    if(i){
      c.scale(1,s.width/100)
      c.save();c.translate(gait*6,0)
      path('M-14 30 Q-18 67 -3 56 L9 35Z',paper,4);c.restore()
      c.rotate(.08*gait)
      const tip=32-s.shape*.28
      const shell='M-39 18 L-'+tip+' -32 Q-3 -49 '+(tip+4)+' -31 L39 19 Q35 35 11 39 Q-25 46 -39 18Z'
      path(shell,green,0)
      path('M-36 19 L-10 29 L22 26 L36 18 Q27 39 5 39 Q-26 42 -36 19Z',shade,0)
      path(shell,null)
      path('M-24 -20 Q-12 -30 -3 -29',null,2.3)
      dot(0,2,10+(i%2),paper)
    }else{
      for(const [x,k] of [[-19,-1],[9,1]]){
        c.save();c.translate(x,-26);c.rotate(.14*gait+k*.21)
        path('M-5 3 Q-6 -28 -16 -44 C-27 -60 -5 -69 0 -49 Q8 -23 5 3Z',paper,4.5)
        c.restore()
      }
      path('M-41 -9 Q-37 -41 -9 -44 Q23 -49 39 -24 L46 1 Q48 29 25 39 Q-6 53 -32 31Z',green)
      for(const [x,y] of [[-6,-19],[25,-26]]){
        dot(x,y,14,paper,5);dot(x+3,y,7,ink,0);dot(x+5,y-2,2.6,paper,0)
      }
      if(chew>.3){
        c.save();c.translate(26,12);c.scale(1,chew)
        path('M-17 -4 Q1 2 16 -11 Q14 17 1 16 Q-13 17 -17 -4Z',ink,3)
        path('M-8 10 Q-3 2 8 9 Q3 17 -8 10Z','#ff635c',0);c.restore()
      }else path('M8 13 Q22 27 39 5',null,5)
      path('M-21 4 l-5 7 M-13 6 l-4 7',null,2.8)
    }
    c.restore()
  }
  c.restore()
}
