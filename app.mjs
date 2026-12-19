import {steps,makeView,filterItems,rubles} from './model.mjs';
const $=id=>document.getElementById(id);
const text=(id,value)=>{$(id).textContent=value ?? '—';};
const mk=(tag,value,cls)=>{const n=document.createElement(tag);if(value!=null)n.textContent=value;if(cls)n.className=cls;return n;};
let order,view,mode='all';
function drawRows(announce=false){
  const shown=filterItems(view.items,mode), body=$('lines');
  body.replaceChildren(...shown.map(x=>{
    const row=mk('tr');
    const names=mk('td');
    names.append(mk('span','Запрос покупателя','position-label'),mk('div',x.clientName,'origin'));
    if(x.status==='matched'){
      const d=mk('div',null,'offer');
      d.append(mk('span','Товар поставщика','position-label'),mk('span',x.supplierName));
      names.append(d);
      if(x.supplierSku) names.append(mk('div',x.supplierSku,'sku'));
    }else names.append(mk('span','Ожидает подбора','offer pending'));
    row.append(names);
    for(const [label,value,cls] of [
      ['Количество',x.quantity+' '+x.unit,null],['За единицу',rubles(x.unitPriceKopecks),'money'],['Сумма',rubles(x.lineTotalKopecks),'money'],['Отгрузка',x.shippingEta??'Пока неизвестна',x.shippingEta?null:'muted']
    ]){
      const td=mk('td',value,cls);td.dataset.label=label;row.append(td);
    }
    return row;
  }));
  $('empty').hidden=shown.length>0;
  document.querySelectorAll('.filter').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===mode)));
  if(announce)text('filter-info','Показано '+shown.length+' из '+view.items.length+' позиций.');
}
function drawState(announce=false){
  view=makeView(order,$('scenario').value);
  const completed=view.stepIndex;
  text('stage-pill',view.step.label);text('stage-title',view.step.title);text('stage-description',view.step.description);
  text('hero-progress','С предложением: '+view.ready+' из '+view.items.length);
  $('payment').dataset.kind=view.payment.kind;text('payment',view.payment.label);
  text('amount-label',completed>=3?'Сумма согласованной части':'Итог оценённых позиций');
  text('amount',rubles(view.total));
  text('amount-note',view.total===null?'Цены появятся, когда поставщики подтвердят подбор.':completed>=3?'Десятая позиция в эту сумму не входит.': 'Одна позиция без цены. Итог может измениться после подбора.');
  $('invoice').hidden=!view.invoice;
  text('invoice-note',view.invoice?'PDF · учебный документ, не для оплаты.':'Счёт появится вместе с предложением.');
  text('stage-count','Этап '+(completed+1)+' из '+steps.length+' · обработка заявки, не статус оплаты');
  $('step-list').replaceChildren(...steps.map((x,i)=>{
    const done=i<completed, current=i===completed;
    const li=mk('li',null,done?'done':current?'current':'');
    if(current)li.setAttribute('aria-current','step');
    const icon=mk('span',done?'✓':String(i+1),'indicator');icon.setAttribute('aria-hidden','true');
    const copy=mk('span',null,'step-name');copy.append(mk('strong',x.label),mk('small',done?'Пройдено':current?'Текущий этап':'Впереди'));
    li.append(icon,copy);return li;
  }));
  text('filter-all',view.items.length);text('filter-ready',view.ready);text('filter-pending',view.pending);
  text('positions-desc',view.ready>0?'Предложение поставщика показано под исходной строкой заявки.':'Подбор ещё идёт. Цены не отображаются, пока нет предложения.');
  text('table-caption','Итог по заявке с предложением');
  text('table-note',view.pending?('Без цены: '+view.pending+' из '+view.items.length+'. Фильтр не меняет общий итог.'):'Фильтр не меняет общий итог.');
  text('table-total',rubles(view.total));
  drawRows(false);
  if(announce)text('state-announcement',view.step.title+'. '+view.payment.label+'.');
}
async function start(){
  const response=await fetch('./data/order.json');if(!response.ok)throw new Error('Данные недоступны');
  order=await response.json();
  if(order?.payer?.isFictional!==true||order?.invoice?.isTraining!==true)throw new Error('Непроверенные данные');
  text('crumb-id','№ '+order.number);text('order-id','№ '+order.number);text('buyer-short',order.payer.name);
  $('buyer').replaceChildren(...[['Организация',order.payer.name],['ИНН',order.payer.inn],['КПП',order.payer.kpp],['Адрес',order.payer.address],['Учебная почта',order.payer.email]].map(([label,value])=>{const cell=mk('div');cell.append(mk('dt',label),mk('dd',value));return cell;}));
  $('scenario').addEventListener('change',()=>{mode='all';drawState(true);});
  document.querySelectorAll('.filter').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.filter;drawRows(true);}));
  drawState();$('app').hidden=false;$('load-status').hidden=true;
}
start().catch(()=>{text('load-status','Не удалось загрузить заявку. Обновите страницу.');$('scenario').disabled=true;});
