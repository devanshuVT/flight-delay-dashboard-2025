// Shared data contract for D3 chart authors.
export const AIRPORTS=['ATL','ORD','DEN'];
export const COLORS={ATL:'#2878bd',ORD:'#b66a19',DEN:'#168477'};
export async function loadData(){
 const response=await fetch('./data/summary_daily_2025.csv');
 if(!response.ok) throw new Error('Data request failed: '+response.status);
 const text=await response.text();
 const rows=text.trim().split(/\r?\n/).slice(1).map(line=>{
 const [airport,date,flights,valid,rate,mean,cancelled,cancelRate,precip,max,min]=line.split(',');
 return {airport,date,month:+date.slice(5,7),weekday:new Date(date+'T00:00:00Z').getUTCDay(),flights:+flights,eligible:+valid,delayed:Math.round(+valid*+rate),cancelled:+cancelled,meanDelay:+mean,precipitation:+precip,weather:precip===''?'unknown':+precip>0?'wet':'dry'};
 });
 if(rows.length!==1095||new Set(rows.map(r=>r.airport+r.date)).size!==1095) throw new Error('Unexpected dataset coverage');
 return rows;
}
export function filterRows(rows,filters,{ignoreWeather=false,ignoreMonth=false}={}){
 return rows.filter(r=>filters.airports.includes(r.airport)&&(ignoreMonth||filters.month==='all'||r.month===+filters.month)&&(ignoreWeather||filters.weather==='all'||r.weather===filters.weather));
}
export function aggregate(rows){
 const s=rows.reduce((a,r)=>({flights:a.flights+r.flights,eligible:a.eligible+r.eligible,delayed:a.delayed+r.delayed,cancelled:a.cancelled+r.cancelled}),{flights:0,eligible:0,delayed:0,cancelled:0});
 return {...s,days:rows.length,delayRate:s.eligible?s.delayed/s.eligible:null,cancellationRate:s.flights?s.cancelled/s.flights:null,excluded:s.flights-s.eligible};
}
