const byId = id => document.getElementById(id);
const filters = [byId('department'),byId('semester')];
const grades = ['A+','A','B','C','D','E','F'];
filters.forEach((filter,i) => {
  filter.add(new Option('All',''));
  for (const value of [...new Set(sample.map(r=>r[i]))].sort()) filter.add(new Option(value,value));
  filter.onchange = update;
});
function update() {
  const rows = sample.filter(r=>filters.every((f,i)=>!f.value || String(r[i])===f.value));
  const n = rows.length;
  const mean = i=>n?(rows.reduce((a,r)=>a+r[i],0)/n).toFixed(2):'—';
  const values = {'Students':n,'Average marks':mean(2),'Attendance':n?mean(3)+'%':'—','Pass rate':n?(100*rows.filter(r=>r[2]>=40).length/n).toFixed(1)+'%':'—','Flagged for support':rows.filter(r=>r[4]).length};
  byId('metrics').replaceChildren();
  for (const [key,value] of Object.entries(values)) {
    const card=document.createElement('article'), number=document.createElement('strong');
    number.textContent=value;
    card.append(key,number);
    byId('metrics').append(card);
  }
  byId('grades').replaceChildren();
  for (const grade of grades) {
    const count=rows.filter(r=>r[5]===grade).length;
    const row=document.createElement('div'),bar=document.createElement('progress');
    row.className='row'; bar.max=n||1; bar.value=count;bar.setAttribute('aria-label','Grade '+grade);
    row.append(grade,bar,String(count));
    byId('grades').append(row);
  }
}
byId('reset').onclick=()=>{filters.forEach(f=>f.value='');update()};
update();
