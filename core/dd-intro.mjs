// Intro panel of the D–D page: enlarge the scanned page and jump to the four final views through the notebook's own buttons.
const $ = id => document.getElementById(id);
$('ddPage').onclick = e => e.target.classList.toggle('big');
const bw = on => { if ($('nbBw').checked !== on) { $('nbBw').checked = on; $('nbBw').dispatchEvent(new Event('change')); } };
const SHOW = {
  a: () => { bw(false); $('nbPartA').click(); $('nbPartClean').click(); },
  b: () => { bw(false); $('nbPartB').click(); $('nbPartClean').click(); },
  full: () => { bw(false); $('nbFull').click(); },
  clean: () => { bw(true); $('nbClean').click(); },
};
for (const b of document.querySelectorAll('[data-show]')) b.onclick = () => {
  if ($('nbMode').value === 'practice') { $('nbMode').value = 'guided'; $('nbMode').dispatchEvent(new Event('change')); }
  SHOW[b.dataset.show]();
  $('nbSheetWrap').scrollIntoView({ block: 'nearest' });
};
