(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const video = $("cameraFeed");
  const modes = [...document.querySelectorAll(".mode")];
  const track = $("modeTrack"), modeWindow = $("modeWindow");
  const state = { stream:null, facing:"environment", mode:"Foto", recording:false,
    recorder:null, chunks:[], features:new Set(), lastUrl:null, timer:null, torch:false };
  const toast = message => {
    const el=$("toast"); el.textContent=message; el.classList.add("show");
    clearTimeout(toast.handle); toast.handle=setTimeout(()=>el.classList.remove("show"),2100);
  };
  const isSecure = () => window.isSecureContext || location.hostname==="localhost";

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast("Este navegador no permite acceder a la cámara. Usa HTTPS.");
      $("cameraStatus")?.remove(); return;
    }
    if (!isSecure()) {
      toast("Abre AURA 35 mediante HTTPS para usar la cámara.");
      return;
    }
    try {
      if (state.stream) state.stream.getTracks().forEach(t=>t.stop());
      state.stream = await navigator.mediaDevices.getUserMedia({
        audio:true,
        video:{facingMode:{ideal:state.facing},width:{ideal:1920},height:{ideal:1080}}
      });
      video.srcObject=state.stream;
      await video.play();
      $("cameraMessage").classList.add("hidden");
      const track=state.stream.getVideoTracks()[0];
      const label=track.getSettings().facingMode==="user"?"CÁMARA FRONTAL":"CÁMARA TRASERA";
      $("statusText").textContent=label;
      updateZoomAvailability();
      toast("Cámara lista");
    } catch(error) {
      const messages={
        NotAllowedError:"Permite el acceso a la cámara y al micrófono.",
        NotFoundError:"No se encontró una cámara disponible.",
        NotReadableError:"La cámara está siendo utilizada por otra aplicación.",
        OverconstrainedError:"La cámara no admite esta configuración."
      };
      toast(messages[error.name]||"No se pudo iniciar la cámara.");
      $("cameraMessage").classList.remove("hidden");
    }
  }

  function centerMode() {
    const item=modes.find(b=>b.dataset.mode===state.mode);
    if(!item)return;
    const offset=item.offsetLeft+item.offsetWidth/2-modeWindow.clientWidth/2;
    track.style.transform=`translateX(calc(-50% - ${offset}px))`;
  }
  function setMode(mode) {
    if(state.recording && mode!=="Video") stopRecording();
    state.mode=mode;
    modes.forEach(b=>{
      const selected=b.dataset.mode===mode;
      b.classList.toggle("selected",selected);
      b.setAttribute("aria-pressed",String(selected));
    });
    $("modeTitle").textContent=mode.toUpperCase();
    $("statusText").textContent=mode==="Live"?"LIVE":mode.toUpperCase();
    $("shutterInner").classList.toggle("video",mode==="Video");
    centerMode();
  }
  modes.forEach(b=>b.addEventListener("click",()=>setMode(b.dataset.mode)));
  let pointerX=0,pointerY=0;
  modeWindow.addEventListener("pointerdown",e=>{pointerX=e.clientX;pointerY=e.clientY;modeWindow.setPointerCapture(e.pointerId)});
  modeWindow.addEventListener("pointerup",e=>{
    const dx=e.clientX-pointerX,dy=e.clientY-pointerY;
    if(Math.abs(dx)>30&&Math.abs(dx)>Math.abs(dy)){
      const i=modes.findIndex(b=>b.dataset.mode===state.mode);
      const next=Math.max(0,Math.min(modes.length-1,i+(dx<0?1:-1)));
      setMode(modes[next].dataset.mode);
    }
  });
  window.addEventListener("resize",centerMode);

  function downloadBlob(blob,name) {
    const url=URL.createObjectURL(blob),a=document.createElement("a");
    a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  function stamp(ctx,w,h) {
    if(state.features.has("date")){
      ctx.save();ctx.font=`${Math.max(13,w*.027)}px monospace`;ctx.fillStyle="rgba(255,255,255,.9)";
      ctx.textAlign="right";ctx.shadowColor="#000";ctx.shadowBlur=4;
      ctx.fillText(new Date().toLocaleString("es-PE"),w-22,h-24);ctx.restore();
    }
    if(state.features.has("watermark")){
      ctx.save();ctx.font=`600 ${Math.max(14,w*.03)}px sans-serif`;ctx.fillStyle="rgba(255,255,255,.88)";
      ctx.textAlign="left";ctx.shadowColor="#000";ctx.shadowBlur=4;ctx.fillText("AURA 35",22,h-24);ctx.restore();
    }
  }
  function capturePhoto() {
    if(!state.stream||video.readyState<2){toast("Primero activa la cámara");return}
    const settings=state.stream.getVideoTracks()[0].getSettings();
    const canvas=document.createElement("canvas");
    canvas.width=settings.width||video.videoWidth;canvas.height=settings.height||video.videoHeight;
    const ctx=canvas.getContext("2d");
    const mirror=state.features.has("mirror")&&state.facing==="user";
    if(mirror){ctx.translate(canvas.width,0);ctx.scale(-1,1)}
    ctx.drawImage(video,0,0,canvas.width,canvas.height);
    if(mirror)ctx.setTransform(1,0,0,1,0,0);
    stamp(ctx,canvas.width,canvas.height);
    canvas.toBlob(blob=>{
      if(blob){state.lastUrl=URL.createObjectURL(blob);downloadBlob(blob,`AURA35_${Date.now()}.jpg`);toast("Fotografía guardada")}
      else toast("No se pudo generar la fotografía");
    },"image/jpeg",.94);
  }
  async function startRecording(seconds=null) {
    if(!state.stream){toast("Primero activa la cámara");return}
    const mime=["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"].find(t=>MediaRecorder.isTypeSupported(t));
    if(!window.MediaRecorder){toast("Este navegador no admite grabación");return}
    try {
      const recordingStream=state.stream;
      state.chunks=[];
      state.recorder=new MediaRecorder(recordingStream,mime?{mimeType:mime}:undefined);
      state.recorder.ondataavailable=e=>{if(e.data.size)state.chunks.push(e.data)};
      state.recorder.onstop=()=>{
        const blob=new Blob(state.chunks,{type:state.recorder.mimeType||"video/webm"});
        downloadBlob(blob,`AURA35_${Date.now()}.webm`);
        state.recording=false;$("shutterInner").classList.remove("recording");
        toast("Vídeo guardado");
      };
      state.recorder.start(250);state.recording=true;
      $("shutterInner").classList.add("recording");toast("Grabando vídeo");
      if(seconds){clearTimeout(state.timer);state.timer=setTimeout(stopRecording,seconds*1000)}
    } catch(error){toast("No se pudo iniciar la grabación")}
  }
  function stopRecording(){
    clearTimeout(state.timer);
    if(state.recorder&&state.recorder.state!=="inactive")state.recorder.stop();
  }
  async function shutterAction(){
    if(state.mode==="Video"){
      if(state.recording)stopRecording();else await startRecording();
      return;
    }
    if(state.mode==="Live"){
      await startRecording(3);
      setTimeout(()=>{if(state.recording)stopRecording()},3000);
      toast("Live: clip de 3 segundos");
      return;
    }
    const timer=state.features.has("timer")?3:0;
    if(timer){let remaining=timer;toast(`Foto en ${remaining}…`);const interval=setInterval(()=>{remaining--;if(remaining>0)toast(`Foto en ${remaining}…`);else clearInterval(interval)},1000);setTimeout(capturePhoto,3000)}
    else capturePhoto();
  }
  $("shutterButton").addEventListener("click",shutterAction);
  $("startCamera").addEventListener("click",startCamera);
  $("switchCamera").addEventListener("click",async()=>{
    state.facing=state.facing==="environment"?"user":"environment";
    await startCamera();
    video.style.transform=state.facing==="user"&&state.features.has("mirror")?"scaleX(-1)":"scaleX(1)";
  });

  async function toggleTorch(){
    const track=state.stream?.getVideoTracks()[0],caps=track?.getCapabilities?.();
    if(!track){toast("Activa la cámara primero");return}
    if(!caps?.torch){toast("El flash no está disponible en este dispositivo");return}
    try{state.torch=!state.torch;await track.applyConstraints({advanced:[{torch:state.torch}]});$("flashButton").classList.toggle("active",state.torch)}
    catch(e){state.torch=false;toast("No se pudo activar el flash")}
  }
  $("flashButton").addEventListener("click",toggleTorch);

  function toggleFeature(name){
    const on=!state.features.has(name);on?state.features.add(name):state.features.delete(name);
    document.querySelectorAll(`[data-action="${name}"]`).forEach(b=>b.classList.toggle("active",on));
    const quickIds={grid:"gridButton",date:"dateButton",watermark:"watermarkButton"};
    if(quickIds[name])$(quickIds[name]).classList.toggle("active",on);
    if(name==="grid")$("gridOverlay").classList.toggle("hidden",!on);
    if(name==="mirror")video.style.transform=on&&state.facing==="user"?"scaleX(-1)":"scaleX(1)";
    if(name==="flash"){toggleTorch();return}
    toast(`${name==="watermark"?"Marca de agua":name==="date"?"Fechador":name==="timer"?"Temporizador":name==="mirror"?"Espejo":"Cuadrícula"} ${on?"activado":"desactivado"}`);
  }
  document.querySelectorAll("[data-action]").forEach(b=>b.addEventListener("click",()=>toggleFeature(b.dataset.action)));
  [["gridButton","grid"],["dateButton","date"],["watermarkButton","watermark"]].forEach(([id,name])=>$(id).addEventListener("click",()=>toggleFeature(name)));

  function openDrawer(open){$("controlsDrawer").classList.toggle("open",open);$("drawerScrim").classList.toggle("open",open)}
  $("openControls").addEventListener("click",()=>openDrawer(true));
  $("moreButton").addEventListener("click",()=>openDrawer(true));
  $("closeControls").addEventListener("click",()=>openDrawer(false));
  $("drawerScrim").addEventListener("click",()=>openDrawer(false));

  $("exposure").addEventListener("input",async e=>{
    const value=Number(e.target.value);$("exposureValue").textContent=(value>0?"+":"")+value.toFixed(1);
    const track=state.stream?.getVideoTracks()[0],caps=track?.getCapabilities?.();
    if(caps?.exposureCompensation){
      const range=caps.exposureCompensation;
      try{await track.applyConstraints({advanced:[{exposureCompensation:Math.max(range.min,Math.min(range.max,value))}]})}catch(err){}
    }
  });
  function updateZoomAvailability(){
    const track=state.stream?.getVideoTracks()[0],range=track?.getCapabilities?.().zoom;
    document.querySelectorAll("[data-zoom]").forEach(b=>b.disabled=!range);
  }
  document.querySelectorAll("[data-zoom]").forEach(b=>b.addEventListener("click",async()=>{
    const track=state.stream?.getVideoTracks()[0],range=track?.getCapabilities?.().zoom;
    if(!range){toast("Zoom óptico no disponible; usa el zoom de pantalla");return}
    const value=Math.max(range.min,Math.min(range.max,Number(b.dataset.zoom)));
    try{await track.applyConstraints({advanced:[{zoom:value}]});document.querySelectorAll("[data-zoom]").forEach(x=>x.classList.toggle("selected",x===b))}
    catch(e){toast("No se pudo cambiar el zoom")}
  }));
  $("lastCapture").addEventListener("click",()=>toast(state.lastUrl?"La última foto se descargó en tu dispositivo":"Todavía no hay capturas"));

  if(!window.isSecureContext&&location.hostname!=="localhost"){
    $("cameraMessage").classList.remove("hidden");
    $("startCamera").textContent="Abrir cámara requiere HTTPS";
    $("startCamera").disabled=true;
    $("cameraMessage").querySelector("small").textContent="Publica el sitio con HTTPS (por ejemplo, GitHub Pages) para permitir el acceso.";
  }
  requestAnimationFrame(centerMode);
})();