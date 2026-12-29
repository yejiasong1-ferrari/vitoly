import { InferenceSession, Tensor, env } from 'onnxruntime-web/webgpu'
import {Input, BlobSource, ALL_FORMATS, CanvasSink, Output, Mp4OutputFormat, BufferTarget, CanvasSource, EncodedPacketSink, EncodedAudioPacketSource} from 'mediabunny'

env.wasm.numThreads=1
const files={
  detect:['3.0.0','scrfd_2.5g',3295067], recognize:['3.0.0','arcface_w600k_r50',174388474],
  swap:['3.3.0','hyperswap_1a_256',402742682]
}
const sessions={}
async function load(key,progress,signal){
  if(sessions[key])return sessions[key]
  const [version,id,len]=files[key]
  const url='https://huggingface.co/facefusion/models-'+version+'/resolve/main/'+id+'.onnx'
  progress(key,0)
  let cache, bytes
  try{cache=await caches.open('vitoly-models-1');bytes=await (await cache.match(url))?.arrayBuffer()}catch{}
  if(bytes?.byteLength!==len){
    try{
      const response=await fetch(url,{signal,credentials:'omit'})
      if(!response.ok)throw Error(response.status)
      const reader=response.body.getReader(), buf=new Uint8Array(len)
      let count=0
      for(;;){
        const {done,value}=await reader.read()
        if(done)break
        buf.set(value,count);count+=value.length;progress(key,count/len)
      }
      if(count!==len)throw Error('incomplete')
      bytes=buf.buffer
      if(cache)await cache.put(url,new Response(bytes)).catch(()=>{})
    }catch(err){signal.throwIfAborted();console.warn(err);throw Error('network')}
  }
  signal.throwIfAborted()
  progress(key,1)
  if(key!=='detect'&&navigator.gpu){
    try{sessions[key]=await InferenceSession.create(bytes,{executionProviders:['webgpu']})}catch(e){console.warn(e)}
  }
  sessions[key]??=await InferenceSession.create(bytes,{executionProviders:['wasm']})
  return sessions[key]
}
const ctx=(w,h=w)=>{
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  return canvas.getContext('2d',{willReadFrequently:true})
}
function tensor(c){
  const {width:w,height:h}=c.canvas, src=c.getImageData(0,0,w,h).data, n=w*h
  const data=new Float32Array(n*3)
  for(let i=0;i<n;i++)for(let k=0;k<3;k++)data[i+k*n]=src[4*i+k]/127.5-1
  return new Tensor('float32',data,[1,3,h,w])
}
function overlap(a,b){
  const w=Math.max(0,Math.min(a.r,b.r)-Math.max(a.l,b.l)),h=Math.max(0,Math.min(a.b,b.b)-Math.max(a.t,b.t))
  return w*h/(a.area+b.area-w*h)
}
async function detect(image){
  const s=640/Math.max(image.width,image.height)
  const c=ctx(Math.ceil(image.width*s/32)*32,Math.ceil(image.height*s/32)*32)
  c.drawImage(image,0,0,image.width*s,image.height*s)
  const res=await sessions.detect.run({input:tensor(c)}),out=Object.values(res).map(t=>t.data),hits=[]
  for(let j=0;j<3;j++){
    const stride=8<<j,cols=c.canvas.width/stride,scale=stride/s
    for(let i=0;i<out[j].length;i++){
      const score=out[j][i]
      if(score<.48)continue
      const x=(i>>1)%cols,y=Math.floor(i/2/cols),d=out[j+3]
      const l=(x-d[4*i])*scale,r=(x+d[4*i+2])*scale,t=(y-d[4*i+1])*scale,b=(y+d[4*i+3])*scale
      if((r-l)*s<24)continue
      const points=Array.from({length:10},(_,k)=>((k%2?y:x)+out[j+6][10*i+k])*scale)
      hits.push({l,t,r,b,points,score,area:(r-l)*(b-t)})
    }
  }
  const faces=[]
  for(const hit of hits.sort((a,b)=>b.score-a.score)){
    if(!faces.some(x=>overlap(x,hit)>.38))faces.push(hit)
  }
  return faces.sort((a,b)=>b.area-a.area)
}
const base=[38.2946,51.6963,73.5318,51.5014,56.0252,71.7366,41.5493,92.3655,70.7299,92.2041]
function align(image,pts,size){
  const q=size===112?base:base.map((v,i)=>2*(v+(i%2?0:8)))
  let x=0,y=0,u=0,v=0
  for(let i=0;i<10;i+=2){x+=pts[i]/5;y+=pts[i+1]/5;u+=q[i]/5;v+=q[i+1]/5}
  let a=0,b=0,m=0
  for(let i=0;i<10;i+=2){
    const X=pts[i]-x,Y=pts[i+1]-y,U=q[i]-u,V=q[i+1]-v
    a+=X*U+Y*V;b+=X*V-Y*U;m+=X*X+Y*Y
  }
  a/=m;b/=m
  const c=ctx(size)
  c.setTransform(a,b,-b,a,u-a*x+b*y,v-b*x-a*y)
  c.imageSmoothingQuality='high';c.drawImage(image,0,0)
  return c
}
function unit(x){
  const norm=Math.hypot(...x)||1
  return x.map(v=>v/norm)
}
const dot=(a,b)=>a.reduce((acc,v,i)=>acc+v*b[i],0)
async function identify(image,face){
  const c=align(image,face.points,112)
  const embedding=unit((await sessions.recognize.run({input:tensor(c)})).output.data)
  return {embedding,portrait:c.canvas.toDataURL('image/jpeg',.91)}
}
export async function source(file,progress,signal){
  const img=await createImageBitmap(file,{imageOrientation:'from-image'})
  try{
    await load('detect',progress,signal)
    const faces=await detect(img)
    if(!faces.length)throw Error('noPhoto')
    if(faces.length>1&&faces[1].area>faces[0].area*.22)throw Error('many')
    await load('recognize',progress,signal)
    const p=await identify(img,faces[0])
    const flip=align(img,faces[0].points,112),c=ctx(112)
    c.translate(112,0);c.scale(-1,1);c.drawImage(flip.canvas,0,0)
    const mirror=unit((await sessions.recognize.run({input:tensor(c)})).output.data)
    p.embedding=unit(p.embedding.map((v,i)=>v+.45*mirror[i]))
    return p
  }finally{img.close()}
}
export async function openVideo(file){
  const input=new Input({source:new BlobSource(file),formats:ALL_FORMATS})
  try{
    const video=await input.getPrimaryVideoTrack()
    if(!video||!await video.canDecode())throw Error('codec')
    const start=await video.getFirstTimestamp(),duration=await video.computeDuration()-start
    if(!Number.isFinite(duration)||duration<=0)throw Error('codec')
    const width=await video.getDisplayWidth(),height=await video.getDisplayHeight()
    return {input,video,duration,start,width,height}
  }catch(e){input.dispose();throw Error('codec')}
}
export async function scan(movie,progress,signal,time){
  await load('detect',progress,signal)
  await load('recognize',progress,signal)
  const {video,width,height,start,duration}=movie,people=[]
  const sink=new CanvasSink(video,{width:Math.min(720,width),poolSize:2})
  const count=Math.min(22,Math.max(4,Math.ceil(duration*1.15)))
  const times=time==null?Array.from({length:count},(_,i)=>start+duration*(i+.42)/count):[start+Math.max(0,Math.min(duration-.04,time))]
  let j=0
  for await(const sample of sink.canvasesAtTimestamps(times)){
    signal.throwIfAborted();progress('scan',++j/times.length)
    if(!sample)continue
    for(const face of (await detect(sample.canvas)).slice(0,8)){
      const p=await identify(sample.canvas,face)
      const prev=people.find(x=>x.vectors.some(v=>dot(v,p.embedding)>.39))
      if(prev){
        if(prev.vectors.length<8)prev.vectors.push(p.embedding)
        if(face.score>prev.score)Object.assign(prev,{portrait:p.portrait,score:face.score})
        prev.count++
      }else people.push({...p,vectors:[p.embedding],score:face.score,count:1})
    }
    await new Promise(r=>setTimeout(r,0))
  }
  return people.sort((a,b)=>b.count-a.count)
}
async function match(canvas,person,last){
  const faces=await detect(canvas)
  let best=null,top=0
  for(const f of faces.slice(0,10)){
    const {embedding}=await identify(canvas,f)
    const score=Math.max(...person.vectors.map(x=>dot(embedding,x)))
    const steady=last&&overlap(last,f)>.65&&dot(last.embedding,embedding)>.47
    if(score>(steady?.29:.4)&&score>top){
      best={...f,embedding};top=score
      if(steady)best.points=f.points.map((p,i)=>p*.76+last.points[i]*.24)
    }
  }
  return best
}
async function replace(c,face,photo){
  const crop=align(c.canvas,face.points,256)
  const {output,mask}=await sessions.swap.run({source:new Tensor('float32',photo.embedding,[1,512]),target:tensor(crop)})
  const rgba=crop.createImageData(256,256),pixels=rgba.data
  for(let i=0;i<65536;i++){
    for(let k=0;k<3;k++)pixels[i*4+k]=(output.data[i+65536*k]+1)*127.5
    const x=i%256,y=i>>8
    pixels[i*4+3]=255*mask.data[i]*Math.min(1,x/15,y/15,(255-x)/15,(255-y)/15)
  }
  const inv=crop.getTransform().inverse()
  crop.putImageData(rgba,0,0)
  c.save();c.setTransform(inv);c.imageSmoothingQuality='high';c.drawImage(crop.canvas,0,0);c.restore()
}
export async function render(movie,person,photo,progress,signal,preview){
  await load('swap',progress,signal)
  const {input,video,start,width,height,duration}=movie
  const ratio=Math.min(1,1920/Math.max(width,height),1080/Math.min(width,height))
  const c=ctx(2*Math.round(width*ratio/2),2*Math.round(height*ratio/2))
  const sink=new CanvasSink(video,{width:c.canvas.width,height:c.canvas.height,fit:'fill',poolSize:2})
  const output=new Output({format:new Mp4OutputFormat({fastStart:'in-memory'}),target:new BufferTarget()})
  const v=new CanvasSource(c.canvas,{codec:'avc',bitrate:8000000})
  output.addVideoTrack(v)
  const at=await input.getPrimaryAudioTrack()
  let audio
  if(at){
    const codec=await at.getCodec()
    if(!output.format.getSupportedAudioCodecs().includes(codec))throw Error('audio')
    audio=new EncodedAudioPacketSource(codec);output.addAudioTrack(audio)
  }
  let last,done=0,changed=0
  try{
    await output.start()
    if(audio){
      const meta={decoderConfig:await at.getDecoderConfig()}
      for await(const packet of new EncodedPacketSink(at).packets()){
        signal.throwIfAborted()
        await audio.add(packet,meta)
      }
      audio.close()
    }
    const count=Math.ceil(duration*30)
    function* timestamps(){for(let i=0;i<count;i++)yield start+i/30}
    for await(const sample of sink.canvasesAtTimestamps(timestamps())){
      signal.throwIfAborted()
      if(!sample)throw Error('codec')
      c.drawImage(sample.canvas,0,0)
      last=await match(c.canvas,person,last)
      if(last){await replace(c,last,photo);changed++}
      await v.add(start+done/30,Math.min(1/30,duration-done/30))
      if(done%10===0)preview(c.canvas)
      progress('render',++done/count)
      await new Promise(r=>setTimeout(r,0))
    }
    if(!changed)throw Error('notFound')
    signal.throwIfAborted();v.close();await output.finalize()
    return new Blob([output.target.buffer],{type:'video/mp4'})
  }catch(e){await output.cancel().catch(()=>{});throw e}
}
