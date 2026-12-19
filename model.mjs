export const steps=[
  {id:'received',label:'Принята',title:'Заявка у нас',description:'Мы получили список товаров. Следующий шаг — сверить позиции и запросить предложения у поставщиков.'},
  {id:'sourcing',label:'Подбор',title:'Подбираем товары',description:'Проверяем совместимость, цены и сроки отгрузки. От покупателя пока ничего не требуется.'},
  {id:'partial',label:'Предложение',title:'Предложение почти готово',description:'По девяти позициям уже есть цены и сроки. Последнюю ещё подбираем. Текущий итог включает только оценённые товары.'},
  {id:'confirmed',label:'Согласование',title:'Согласована частичная поставка',description:'В демосценарии покупатель согласовал поставку девяти позиций. Десятая осталась в подборе и в счёт не входит.'},
  {id:'shipping',label:'Отгрузка',title:'Готовим заказ к отгрузке',description:'В демосценарии оплата за девять согласованных позиций получена. Подготовка к отгрузке не означает, что товар уже отгружен.'}
];
export const rubles=kopecks=>Number.isSafeInteger(kopecks)?new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',minimumFractionDigits:kopecks%100?2:0,maximumFractionDigits:2}).format(kopecks/100):'—';
export function makeView(order,id){
  const stepIndex=steps.findIndex(s=>s.id===id); if(stepIndex<0)throw new Error('Неизвестный сценарий');
  if(!Array.isArray(order?.items)||!order.items.length||new Set(order.items.map(x=>x.id)).size!==order.items.length)throw new Error('Неверные позиции');
  const offersVisible=stepIndex>=2;
  const items=order.items.map(x=>{
    if(!['matched','pending'].includes(x.status)||!Number.isSafeInteger(x.quantity)||x.quantity<=0||!x.unit||!x.clientName)throw new Error('Неверная товарная строка');
    if(x.status==='matched'&&(!x.supplierName||!Number.isSafeInteger(x.unitPriceKopecks)||x.unitPriceKopecks<0||!Number.isSafeInteger(x.lineTotalKopecks)||x.unitPriceKopecks*x.quantity!==x.lineTotalKopecks))throw new Error('Расхождение цены и суммы');
    if(x.status==='pending'&&(x.unitPriceKopecks!=null||x.lineTotalKopecks!=null))throw new Error('Позиция без предложения содержит цену');
    if(x.status==='pending'||!offersVisible)return {...x,status:'pending',supplierName:null,supplierSku:null,unitPriceKopecks:null,lineTotalKopecks:null,shippingEta:null};
    return {...x};
  });
  const ready=items.filter(x=>x.status==='matched');
  const total=ready.length?ready.reduce((a,x)=>a+x.lineTotalKopecks,0):null;
  if(offersVisible&&(!Number.isSafeInteger(total)||total!==order.totalKopecks||ready.length!==order.processedCount||items.length!==order.totalCount))throw new Error('Расхождение итога заявки');
  const payment=id==='shipping'?{label:'Демо: оплачено',kind:'paid'}:
    id==='confirmed'?{label:'Не оплачен',kind:'unpaid'}:id==='partial'?{label:'Учебный счёт',kind:'none'}:{label:'Счёт не выставлен',kind:'none'};
  return {step:steps[stepIndex],stepIndex,items,ready:ready.length,pending:items.length-ready.length,total,payment,invoice:offersVisible};
}
export function filterItems(items,filter){return filter==='all'?items:items.filter(i=>i.status===filter);}
