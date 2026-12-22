'use strict';
const input = document.querySelector('#query');
const articles = [...document.querySelectorAll('section.topic')];
const count = document.querySelector('.count');
const cn = document.documentElement.lang.startsWith('zh');
const rows = [...document.querySelectorAll('details')];
const fold = new Map(rows.map(row => [row,row.open]));
let searching = false;
function filter() {
  const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!searching && words.length) rows.forEach(row => fold.set(row, row.open));
  searching = words.length > 0;
  let matches = 0;
  for (const section of articles) {
    let visible = false;
    for (const row of section.querySelectorAll('details')) {
      const text = (row.textContent + ' ' + row.dataset.tags + ' ' + section.querySelector('h2').textContent).toLowerCase();
      row.hidden = !words.every(word => text.includes(word));
      row.open = searching ? !row.hidden : fold.get(row);
      if (!row.hidden) { matches++; visible = true; }
    }
    section.hidden = !visible;
  }
  count.hidden = !searching;
  count.textContent = matches ? (cn ? '找到 ' + matches + ' 条回答' : matches + (matches === 1 ? ' answer' : ' answers')) :
    (cn ? '未找到匹配的问题。请尝试其他关键词，或通过下方邮箱联系我们。' : 'No answers found. Try another keyword or email support below.');
}
input.closest('.searchbar').hidden = false;
input.addEventListener('input',filter);
document.addEventListener('keydown',e=>{
  if(e.key==='/' && !e.ctrlKey && !e.metaKey && !e.altKey && document.activeElement!==input){
    e.preventDefault(); input.focus();
  }
  if(e.key==='Escape' && document.activeElement===input){
    e.preventDefault(); input.value=''; filter(); input.blur();
  }
});
document.querySelectorAll('.toc a').forEach(a=>a.addEventListener('click',()=>{
  if(searching){input.value='';filter();}
  document.querySelectorAll('.toc a').forEach(link=>link.classList.toggle('active',link===a));
}));
if (input.value) filter();

