import { createIcons, CircleHelp, Globe, ChevronDown, Sparkles, Upload, ImagePlus, ArrowLeftRight, ShieldCheck, X, ScanFace, WandSparkles, Download } from 'lucide'
createIcons({icons:{CircleHelp,Globe,ChevronDown,Sparkles,Upload,ImagePlus,ArrowLeftRight,ShieldCheck,X,ScanFace,WandSparkles,Download}})
const words={
  help:['使用指南','Panduan'],headline:['视频换脸工坊','Studio tukar wajah'],tag:['选中画面里的主角，用一张照片换个新面孔。','Pilih siapa yang ingin kamu ubah, lalu tambahkan satu foto.'],
  video:['上传视频','Unggah video'],photo:['替换人像','Foto pengganti'],pickV:['拖入视频或点击上传','Tarik video atau klik di sini'],pickP:['添加一张清晰正脸照','Pilih foto wajah dari depan'],
  vHint:['MP4、MOV 或 WebM','MP4, MOV atau WebM'],pHint:['JPG、PNG 或 WebP','JPG, PNG atau WebP'],browseV:['选择视频','Pilih video'],browseP:['选择照片','Pilih foto'],go:['生成换脸视频','Buat video'],
  choose:['选择要替换的人','Pilih wajah di video'],again:['识别当前画面','Pindai bingkai ini'],tip:['没看到目标人物？把视频暂停在正脸清晰的位置，再识别当前画面。','Belum terlihat? Jeda saat wajah terlihat jelas, lalu pindai bingkai itu.'],
  private:['视频和照片仅在你的设备上处理','Video dan foto diproses di perangkatmu saja'],note:['请使用已获授权的素材，分享时注明 AI 换脸。','Gunakan media dengan izin dan beri label AI saat membagikannya.'],
  licenses:['模型许可','Lisensi model'],steps:['1. 选择一段短视频，等人物头像出现。\n2. 选择要换脸的人，再添加一张单人照片。\n3. 点击生成，保持标签页打开，完成后下载 MP4。','1. Pilih video pendek dan tunggu hingga wajah muncul.\n2. Pilih orang yang ingin diganti dan foto satu orang.\n3. Buat video, biarkan tab tetap terbuka, lalu unduh MP4.'],
  models:['推荐使用电脑上的新版 Chrome 或 Edge。首次识别和生成共需下载约 580 MB 模型，请使用稳定的网络。支持缓存的浏览器会在下次复用模型。','Gunakan Chrome atau Edge terbaru di komputer. Unduhan model pertama sekitar 580 MB. Gunakan koneksi stabil. Model disimpan jika peramban mendukung cache.'],
  limits:['侧脸、遮挡和快速转头可能影响效果。只在识别到所选人物时替换。模型仅供非商业研究使用。','Wajah menyamping, terhalang, atau bergerak cepat bisa memengaruhi hasil. Hanya wajah yang cocok akan diganti. Model hanya untuk riset nonkomersial.'],
  ready:['视频已生成','Video siap'],save:['下载 MP4','Unduh MP4'],cancel:['取消','Batal'],detect:['加载人脸检测模型','Memuat pendeteksi wajah'],recognize:['加载人物识别模型','Memuat pengenal wajah'],swap:['加载换脸模型','Memuat model tukar wajah'],scan:['正在识别视频人物','Mendeteksi wajah'],render:['正在生成视频','Membuat video'],init:['正在准备','Menyiapkan'],select:['请先选择视频中的人物。','Pilih wajah di video terlebih dahulu.'],
  empty:['没有识别到清晰的人脸。请暂停在正脸画面后重新识别。','Wajah belum terdeteksi. Jeda pada tampilan wajah yang jelas dan pindai lagi.'],noPhoto:['没有检测到人脸，试试清楚、明亮的正脸照。','Wajah tidak terdeteksi. Coba foto yang lebih terang dan jelas.'],many:['照片中有多人，请选一张单人照。','Gunakan foto yang hanya berisi satu orang.'],network:['模型下载中断，请检查网络后重新选择文件或重试生成。','Unduhan terputus. Periksa koneksi lalu pilih ulang berkas atau coba lagi.'],
  unsupported:['请用电脑上的新版 Chrome 或 Edge 打开。','Buka dengan Chrome atau Edge terbaru di komputer.'],codec:['无法读取视频，请换成 H.264 编码的 MP4。','Video tidak terbaca. Coba MP4 dengan video H.264.'],audio:['此音轨无法封装为 MP4，请使用 AAC 音频。','Format audio ini tidak didukung untuk MP4. Gunakan AAC.'],notFound:['没有匹配到所选人物，请重新选取清晰的人脸。','Wajah tidak cocok. Pilih ulang wajah yang lebih jelas.'],error:['处理失败，请尝试更短的 MP4 或清晰照片，并检查设备内存。','Proses gagal. Coba MP4 yang lebih pendek atau foto lebih jelas dan periksa memori perangkat.'],
  remove:['移除','Hapus'],person:['人物','Orang'],missing:['请先上传视频和替换照片。','Unggah video dan foto pengganti.'],cached:['模型初始化中','Menyiapkan model']
}
const $=s=>document.getElementById(s)
let lang=localStorage.getItem('vitoly-lang')||(/^id/i.test(navigator.language)?'id':'zh')
let movie,photo,selected,people=[],controller,stage,error,ratio,engine
const t=k=>words[k]?.[lang==='id'?1:0]||words.error[lang==='id'?1:0]
function translate(){
  document.documentElement.lang=lang==='zh'?'zh-Hans':'id'
  $('help').ariaLabel=t('help')
  document.title='Vitoly · '+t('headline')
  $('lang').value=lang
  document.querySelectorAll('[data-i]').forEach(el=>el.textContent=t(el.dataset.i))
  document.querySelectorAll('[data-reset]').forEach(el=>el.ariaLabel=t('remove'))
  if(error)message(error)
  if(controller)progress(stage,ratio)
  faces()
}
$('lang').onchange=e=>{lang=e.target.value;localStorage.setItem('vitoly-lang',lang);translate()}
$('help').onclick=()=>$('guide').showModal()
$('close').onclick=()=>$('guide').close()
$('guide').onclick=e=>{if(e.target===$('guide'))$('guide').close()}
function message(key){
  error=key;$('msg').hidden=!key
  $('msg').textContent=key?t(key):''
}
function progress(key,n){
  stage=key;ratio=n;$('progress').hidden=false
  $('state').textContent=(n===1&&['detect','recognize','swap'].includes(key)?t('cached'):t(key))+' · '+Math.round(n*100)+'%'
  $('progress').value=n
}
function clearMedia(id){
  const node=$(id)
  if(node.hasAttribute('src'))URL.revokeObjectURL(node.src)
  node.removeAttribute('src');node.load?.()
}
function invalidate(){
  message(null);clearMedia('final');$('result').hidden=true;$('save').removeAttribute('href')
}
function reset(type){
  invalidate();$(type).value='';$(type+'Drop').hidden=false
  if(type==='vid'){
    movie?.input.dispose();movie=selected=null;people=[];clearMedia('orig');$('clip').hidden=true;faces()
  }else{photo=null;clearMedia('still');$('portrait').hidden=true}
}
function faces(){
  $('selection').hidden=!movie
  $('faces').replaceChildren(...people.map((p,i)=>{
    const b=document.createElement('button'),img=new Image()
    img.src=p.portrait;img.alt=t('person')+' '+(i+1)
    b.append(img);b.ariaPressed=String(p===selected);b.disabled=!!controller
    b.onclick=()=>{selected=p;invalidate();faces()}
    return b
  }))
}
function busy(value){
  for(const el of document.querySelectorAll('input, [data-reset], #go, #again, #faces button'))el.disabled=value
  document.body.classList.toggle('busy',value)
}
async function job(operation){
  controller=new AbortController()
  const signal=controller.signal
  busy(true);message(null);progress('init',0)
  try{
    if(!window.VideoEncoder||!window.VideoDecoder)throw Error('unsupported')
    engine??=await import('./engine.js')
    await operation(signal)
  }catch(err){if(!signal.aborted){console.error(err);message(words[err.message]?err.message:'error')}}
  finally{controller=null;$('progress').hidden=true;$('peek').hidden=true;busy(false);faces()}
}
$('cancel').onclick=()=>controller?.abort()
let queue=Promise.resolve()
function enqueue(type,file){
  if(!file||controller)return
  queue=queue.then(()=>job(async signal=>{
    reset(type)
    if(type==='vid'){
      const m=await engine.openVideo(file)
      try{
        const list=await engine.scan(m,progress,signal)
        signal.throwIfAborted()
        movie=m;people=list;selected=people.length===1?people[0]:null
        $('orig').src=URL.createObjectURL(file);$('clip').hidden=false
        if(!people.length)message('empty')
      }catch(e){m.input.dispose();throw e}
    }else{
      const p=await engine.source(file,progress,signal)
      signal.throwIfAborted();photo=p;$('still').src=URL.createObjectURL(file);$('portrait').hidden=false
    }
    $(type+'Drop').hidden=true
  }))
}
for(const type of ['vid','pic']){
  const drop=$(type+'Drop')
  drop.tabIndex=0
  drop.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();$(type).click()}}
  $(type).onchange=e=>enqueue(type,e.target.files[0])
  drop.ondragover=e=>{e.preventDefault();if(controller)return;drop.classList.add('drag')}
  drop.ondragleave=()=>drop.classList.remove('drag')
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove('drag');enqueue(type,e.dataTransfer.files[0])}
}
document.querySelectorAll('[data-reset]').forEach(b=>b.onclick=()=>reset(b.dataset.reset))
$('again').onclick=()=>job(async signal=>{
  $('orig').pause()
  const list=await engine.scan(movie,progress,signal,$('orig').currentTime)
  if(!list.length)return message('empty')
  invalidate();people=[...list,...people.filter(p=>!list.some(q=>p.vectors.some(v=>v.reduce((sum,x,i)=>sum+x*q.embedding[i],0)>.39)))];selected=list.length===1?list[0]:null
})
$('go').onclick=()=>{
  if(!movie||!photo)return message('missing')
  if(!selected)return message('select')
  $('orig').pause();invalidate()
  job(async signal=>{
    const blob=await engine.render(movie,selected,photo,progress,signal,canvas=>{
      const el=$('peek');el.hidden=false;el.width=320;el.height=320*canvas.height/canvas.width
      el.getContext('2d').drawImage(canvas,0,0,el.width,el.height)
    })
    signal.throwIfAborted()
    $('save').href=$('final').src=URL.createObjectURL(blob)
    $('result').hidden=false;$('result').scrollIntoView({behavior:'smooth',block:'center'})
  })
}
translate()
