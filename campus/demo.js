const find = id => document.getElementById(id);
const query = find('q'), category = find('category'), list = find('list');
const joined = new Set();
for (const name of ['All', ...new Set(sample.map(event => event.category))]) {
  category.add(new Option(name, name));
}
function render(message = '') {
  list.replaceChildren();
  for (const event of sample) {
    if (category.value !== 'All' && event.category !== category.value) continue;
    if (![event.name,event.venue,event.description].join(' ').toLowerCase().includes(query.value.trim().toLowerCase())) continue;
    const card = document.createElement('article');
    for (const [tag, value] of [['small',event.category],['h2',event.name],['div',event.venue+' · '+event.time],['p',event.description]]) {
      const node = document.createElement(tag);
      node.textContent = value;
      card.append(node);
    }
    const button = document.createElement('button');
    button.textContent = joined.has(event.id) ? 'Registered · Undo' : 'Register sample student';
    button.setAttribute('aria-label', button.textContent+' for '+event.name);
    button.onclick = () => {
      const removed = joined.delete(event.id);
      if (!removed) joined.add(event.id);
      render((removed?'Removed registration for ':'Registered for ')+event.name+'. ');
      document.getElementById(button.id).focus({preventScroll:true});
    };
    button.id = 'event-'+event.id;
    card.append(button);
    list.append(card);
  }
  find('status').textContent = message + (list.childElementCount ? list.childElementCount+' events shown' : 'No matches. Try another search.')+' · '+joined.size+' selected';
}
query.oninput = category.onchange = () => render();
find('reset').onclick = () => { joined.clear(); category.value='All'; query.value=''; render(); };
render();
