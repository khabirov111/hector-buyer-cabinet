import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeView,filterItems,rubles,steps} from '../model.mjs';
const order=JSON.parse(readFileSync(new URL('../data/order.json',import.meta.url)));
test('учебный итог, 10 позиций и сумма каждой оценённой строки',()=>{
 const v=makeView(order,'partial');
 assert.equal(v.items.length,10); assert.equal(v.ready,9); assert.equal(v.pending,1);
 assert.equal(v.total,13178600);
 for(const x of filterItems(v.items,'matched'))assert.equal(x.unitPriceKopecks*x.quantity,x.lineTotalKopecks);
});
test('нет нулевых цен у строки без предложения',()=>{
 const [x]=filterItems(makeView(order,'partial').items,'pending');
 assert.equal(x.id,10);assert.equal(x.lineTotalKopecks,null);assert.equal(rubles(null),'—');
});
test('до подбора цены и счёт скрыты',()=>{
 for(const id of ['received','sourcing']){const x=makeView(order,id);assert.equal(x.total,null);assert.equal(x.ready,0);assert.equal(x.invoice,false);}
});
test('согласование и оплата независимы от отгрузки и итога',()=>{
 const q=makeView(order,'confirmed'),s=makeView(order,'shipping');
 assert.equal(q.payment.kind,'unpaid');assert.equal(s.payment.kind,'paid');assert.equal(s.step.label,'Отгрузка');assert.equal(s.total,q.total);assert.equal(s.pending,1);assert.equal(steps.length,5);
});
test('фильтры не меняют итог',()=>{
 const x=makeView(order,'partial');assert.equal(filterItems(x.items,'matched').length,9);assert.equal(filterItems(x.items,'all').length,10);assert.equal(x.total,13178600);
});
test('модель отклоняет расхождение, дубли и цены у подборов',()=>{
 for(const mutate of [x=>x.items[0].lineTotalKopecks++,x=>x.items[0].id=x.items[1].id,x=>x.items[9].unitPriceKopecks=0,x=>x.totalKopecks--]){
  const o=structuredClone(order);mutate(o);assert.throws(()=>makeView(o,'partial'));
 }
});
test('PDF доступен как отдельный локальный ресурс',()=>{
 assert.equal(order.invoice.url,'./data/invoice-demo.pdf');
 const bytes=readFileSync(new URL('../data/invoice-demo.pdf',import.meta.url));
 assert.equal(bytes.subarray(0,5).toString(),'%PDF-');assert.ok(bytes.length>10000);
});
