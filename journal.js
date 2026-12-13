'use strict';

const reel = document.querySelector('#reel');
const start = document.querySelector('.play');
const chapterList = document.querySelector('.chapters');
const marks = Array.from(chapterList.querySelectorAll('[data-time]'));
const updateChapter = () => {
  let here = marks[0];
  for (const mark of marks) {
    if (reel.currentTime >= Number(mark.dataset.time)) here = mark;
    mark.removeAttribute('aria-current');
  }
  here.setAttribute('aria-current', 'time');
};
function playFrom(time) {
  if (time !== undefined) reel.currentTime = time;
  reel.play().catch(() => {
    start.hidden = true;
    reel.focus({preventScroll:true});
  });
}
if (reel.canPlayType('video/mp4')) {
  start.hidden = !reel.paused || reel.currentTime > 0;
  start.addEventListener('click', () => playFrom());
  reel.addEventListener('play', () => { start.hidden = true; });
  reel.addEventListener('ended', () => { start.hidden = false; });
  reel.addEventListener('error', () => { start.hidden = true; });
  reel.addEventListener('timeupdate', updateChapter);
  reel.addEventListener('seeked', updateChapter);
  for (const mark of marks) {
    mark.addEventListener('click', () => {
      playFrom(Number(mark.dataset.time));
      const box = reel.getBoundingClientRect();
      if (box.top < 0 || box.bottom > innerHeight) reel.scrollIntoView({block:'center'});
    });
  }
  updateChapter();
  chapterList.hidden = false;
}

for (const compare of document.querySelectorAll('.compare')) {
  const slider = compare.querySelector('input');
  const refresh = () => {
    compare.style.setProperty('--split', slider.value + '%');
    slider.setAttribute('aria-valuetext', slider.value + '% before, ' + (100 - slider.value) + '% after');
  };
  slider.addEventListener('input', refresh);
  refresh();
}

const match = document.querySelector('.match');
if (match && !chapterList.hidden) {
  const control = match.querySelector('.swap');
  const together = match.querySelector('.together');
  const pairs = match.dataset.pairs.trim().split(/\s+/).map(s => s.split(',').map(Number));
  function pairedTime() {
    const t = reel.currentTime;
    const pair = pairs.find(([start, length]) => t >= start && t < start + 2 * length);
    if (!pair) return null;
    return t < pair[0] + pair[1] ? t + pair[1] : t - pair[1];
  }
  function labelSwap() {
    const destination = pairedTime();
    control.disabled = destination === null;
    together.disabled = destination === null && !dual;
    const label = destination === null ? 'One take in this scene'
      : destination < reel.currentTime ? 'Switch to before' : 'Switch to after';
    if (control.textContent !== label) control.textContent = label;
  }
  // Both views come from the same film. Only the original player owns
  // the sound, subtitles, timeline and deep link. Leave the second decoder
  // unloaded until a viewer asks for it.
  const screen = document.querySelector('#film');
  let dual=false, companion;
  function setDual(enabled) {
    dual=enabled;
    together.setAttribute('aria-pressed',String(enabled));
    if (enabled && !companion) {
      companion=document.createElement('video');
      companion.muted=true;
      companion.playsInline=true;
      companion.setAttribute('aria-hidden','true');
      companion.setAttribute('tabindex','-1');
      companion.src=reel.currentSrc || reel.querySelector('source').src;
      companion.addEventListener('loadedmetadata',()=>sync(true));
      companion.addEventListener('error',()=>{
        setDual(false);
        together.textContent='Second view unavailable';
        together.hidden=true;
      });
      screen.insertBefore(companion,start);
    }
    labelSwap();
    sync(true);
  }
  function sync(exact) {
    if (!companion) return;
    const t=pairedTime();
    const visible=dual && t!==null;
    screen.classList.toggle('dual',visible);
    companion.hidden=!visible;
    if (!visible) {
      if (!companion.paused) companion.pause();
      return;
    }
    companion.classList.toggle('earlier',t<reel.currentTime);
    const stopped=reel.paused || reel.seeking;
    if (stopped && !companion.paused) companion.pause();
    companion.playbackRate=reel.playbackRate;
    if (exact || Math.abs(t-companion.currentTime)>(stopped ? .001 : .067)) companion.currentTime=t;
    if (!stopped && companion.paused) {
      companion.play().catch(error=>{
        if (error.name!=='AbortError') setDual(false);
      });
    }
  }
  together.addEventListener('click',()=>setDual(!dual));
  for (const event of ['pause','playing','ratechange','seeked','seeking']) {
    reel.addEventListener(event,()=>sync(true));
  }
  reel.addEventListener('timeupdate',()=>sync(false));
  control.addEventListener('click', () => {
    const destination = pairedTime();
    if (destination === null) return;
    // A paused comparison should stay paused on its matching frame.
    start.hidden = true;
    reel.currentTime = destination;
    labelSwap();
  });
  reel.addEventListener('timeupdate', labelSwap);
  reel.addEventListener('seeked', labelSwap);
  match.hidden = false;
  labelSwap();
}

const inspection = document.querySelector('.inspection');
if (inspection && !chapterList.hidden) {
  const label = inspection.querySelector('output');
  const half = inspection.querySelector('.half');
  half.addEventListener('click',()=>{reel.playbackRate=reel.playbackRate===.5?1:.5;});
  reel.addEventListener('ratechange',()=>half.setAttribute('aria-pressed',String(reel.playbackRate===.5)));
  const moment = inspection.querySelector('.moment');
  // The site's front page changes with each release. Keep shared links on
  // the named page so they will still point at this film after the next one.
  const edition = document.querySelector('.reels [aria-current="page"]').getAttribute('href');
  const fps = Number(inspection.dataset.fps || 30);
  function timestamp() {
    const t = Math.max(0, reel.currentTime);
    const ms = Math.floor(t*100);
    const pad = s => String(s).padStart(2,'0');
    label.textContent = pad(Math.floor(ms/6000))+':'+pad(Math.floor(ms/100)%60)+'.'+pad(ms%100);
    moment.href = edition+'#t='+t.toFixed(4);
  }
  function step(dir) {
    reel.pause();
    start.hidden = true;
    const last = Number.isFinite(reel.duration) ? Math.round(reel.duration*fps)-1 : Infinity;
    const frame = Math.max(0, Math.min(last, Math.floor(reel.currentTime*fps+.00001)+dir));
    reel.currentTime = (frame+.02)/fps;
    timestamp();
  }
  inspection.querySelector('.prev-frame').addEventListener('click',()=>step(-1));
  inspection.querySelector('.next-frame').addEventListener('click',()=>step(1));
  function seekHash() {
    const jump = /^#t=(\d+(?:\.\d+)?)$/.exec(location.hash);
    if (!jump || !Number.isFinite(reel.duration)) return;
    start.hidden = true;
    reel.pause();
    reel.currentTime=Math.min(Number(jump[1]),Math.max(0,reel.duration-1/fps));
    timestamp();
    reel.scrollIntoView({block:'center'});
  }
  reel.addEventListener('timeupdate',timestamp);
  reel.addEventListener('seeked',timestamp);
  reel.addEventListener('pause',timestamp);
  reel.addEventListener('loadedmetadata',seekHash);
  window.addEventListener('hashchange',seekHash);
  moment.addEventListener('click',async event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !navigator.clipboard) return;
    event.preventDefault();
    timestamp();
    const url=moment.href;
    try {
      await navigator.clipboard.writeText(url);
      moment.textContent='Link copied';
      setTimeout(()=>{moment.textContent='Link to this moment';},1800);
    } catch {
      location.assign(url);
    }
  });
  inspection.hidden=false;
  timestamp();
  seekHash();
}
