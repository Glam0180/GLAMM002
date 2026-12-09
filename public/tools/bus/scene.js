import { makeBus } from './bus.js'
import { drawRoad } from './road.js'

const vertex = `#version 300 es
out vec2 uv;
void main(){
  vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  gl_Position=vec4(2.*p-1.,0.,1.);
  uv=vec2(p.x,1.-p.y);
}`
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D road, bus;
uniform vec4 camera;
uniform float phase, grain, light, saturation;
void main(){
  vec2 pos=uv*vec2(720.,960.)-camera.xy;
  float cs=cos(camera.w), sn=sin(camera.w);
  vec2 local=mat2(cs,-sn,sn,cs)*pos/camera.z/vec2(720.,820.)+.5;
  vec4 body=texture(bus,local);
  float shade=fract(local.y*.28+local.x*.18-phase*3.);
  float canopy=smoothstep(.03,.07,shade)*(1.-smoothstep(.16,.28,shade));
  body.rgb*=mix(vec3(1.),vec3(.80,.84,.93),light*canopy);
  vec3 rgb=mix(texture(road,uv).rgb,body.rgb,body.a);
  float luma=dot(rgb,vec3(.2126,.7152,.0722));
  rgb=mix(vec3(luma),rgb,saturation);
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
  color=vec4(rgb+noise*grain,1.);
}`

function program(gl) {
  const result=gl.createProgram()
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(type)
    gl.shaderSource(shader,src)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(result,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(result)
  if(!gl.getProgramParameter(result,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(result))
  gl.useProgram(result)
  return result
}

function texture(gl,unit,image) {
  gl.activeTexture(gl.TEXTURE0+unit)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
}

export async function createRenderer(canvas) {
  await Promise.all([['Archivo','ticker/archivo-black.woff'],['Anton','anton.woff2'],['Script','yellowtail.woff2']].map(async ([name,file])=>{
    const font=await new FontFace(name,'url(/fonts/'+file+')').load()
    document.fonts.add(font)
  }))
  const bus=makeBus()
  const road=document.createElement('canvas')
  road.width=canvas.width
  road.height=canvas.height
  const street=road.getContext('2d',{alpha:false})
  const gl=canvas.getContext('webgl2',{alpha:false,preserveDrawingBuffer:true})
  const flat=gl ? null : canvas.getContext('2d',{alpha:false})
  const uniforms={}
  function initialize() {
    const pipeline=program(gl)
    for(const name of ['road','bus','camera','phase','grain','light','saturation']) uniforms[name]=gl.getUniformLocation(pipeline,name)
    gl.uniform1i(uniforms.road,0)
    gl.uniform1i(uniforms.bus,1)
    texture(gl,1,bus)
    texture(gl,0,road)
  }
  if(gl) {
    initialize()
    canvas.addEventListener('webglcontextlost',event=>event.preventDefault())
    canvas.addEventListener('webglcontextrestored',initialize)
  }
  return function render(phase,settings) {
    const t=phase*2*Math.PI
    const sway=settings.sway/100
    const x=360+10*sway*Math.sin(2*t)
    const y=510+settings.height+settings.bounce*(Math.sin(8*t)+.35*Math.sin(15*t))
    const angle=.012*sway*Math.sin(2*t+.4)
    const scale=settings.zoom/100
    drawRoad(street,phase,settings,x)
    if(gl) {
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,road)
      gl.uniform4f(uniforms.camera,x,y,scale,angle)
      gl.uniform1f(uniforms.phase,phase)
      gl.uniform1f(uniforms.grain,settings.grain/500)
      gl.uniform1f(uniforms.light,settings.light/100)
      gl.uniform1f(uniforms.saturation,settings.saturation/100)
      gl.drawArrays(gl.TRIANGLES,0,3)
    } else {
      flat.filter=`saturate(${settings.saturation}%)`
      flat.drawImage(road,0,0)
      flat.save()
      flat.scale(1.5,1.5)
      flat.translate(x,y)
      flat.rotate(angle)
      flat.scale(scale,scale)
      flat.drawImage(bus,-360,-410,720,820)
      flat.restore()
    }
  }
}
