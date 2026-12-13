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
