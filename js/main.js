const form = document.querySelector('#filters');
const month = document.querySelector('#month');
for (let i=1;i<=12;i++) month.add(new Option(new Intl.DateTimeFormat('en',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2025,i-1,1))),String(i)));
export function getFilters(){return {airports:[...form.querySelectorAll('[name=airport]:checked')].map(e=>e.value),month:month.value,weather:document.querySelector('#weather').value};}
function refresh(){const filters=getFilters();document.querySelector('#status').textContent=(filters.airports.join(', ')||'No airports selected')+' · '+month.selectedOptions[0].text+' · '+filters.weather+' — charts pending integration';document.dispatchEvent(new CustomEvent('dashboard:filters',{detail:filters}));}
form.addEventListener('change',refresh);
form.addEventListener('reset',()=>setTimeout(refresh,0));
refresh();
