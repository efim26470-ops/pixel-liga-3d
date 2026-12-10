'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const L=require('./locale.js');
const t=nodeValue=>({nodeType:3,nodeValue});
function el(localName,attributes={},...childNodes){
 const o={nodeType:1,localName,childNodes,getAttribute:k=>attributes[k]??null,hasAttribute:k=>Object.hasOwn(attributes,k),
  setAttribute:(k,v)=>attributes[k]=v,matches:()=>attributes['data-no-translate']!==undefined,closest:()=>false};
 Object.defineProperties(o,{textContent:{get:()=>childNodes.map(n=>n.nodeValue??n.textContent).join('')},value:{get:()=>attributes.value??o.textContent}});
 return o;
}
test('localizes static labels and compound game HUD labels while preserving names',()=>{
 assert.equal(L.text('Уличный футбол 3×3','en'),'Street Football 3v3');
 assert.equal(L.text('Крыши мегаполиса · Финал','en'),'Skyline Roofs · Final');
 assert.equal(L.text('Пас / отбор: Пробел / J','en'),'Pass / Tackle: Space / J');
 assert.equal(L.text('ГОЛ · АВРОРА','en'),'GOAL · AURORA');
 assert.equal(L.text('ГОЛ · Моя команда','en'),'GOAL · Моя команда');
 assert.equal(L.text('СЛАБАЯ НОГА','en'),'WEAK FOOT');
 assert.equal(L.text('Заявитель','en'),'Заявитель');
 assert.equal(L.text('Магазин','ru'),'Магазин');
 assert.equal(L.name('Белов','en'),'Belov');
 assert.equal(L.name('Аврора','en'),'Aurora');
});
test('repeated translation is idempotent and restores text and labels in Russian',()=>{
 const label=t(' Форма '),custom=t('Мой клуб'), option=t('Соперник');
 const tagged=el('strong',{'data-no-translate':''},custom), selectable=el('option',{},option),button=el('button',{'aria-label':'Играть'},label);
 const root=el('div',{},button,tagged,selectable);
 L.apply(root,'en');L.apply(root,'en');
 assert.equal(label.nodeValue,' Kits ');
 assert.equal(button.getAttribute('aria-label'),'Play');
 assert.equal(custom.nodeValue,'Мой клуб');
 assert.equal(option.nodeValue,'Opponent');
 assert.equal(selectable.value,'Соперник');
 L.apply(root,'ru');
 assert.equal(label.nodeValue,' Форма ');
 assert.equal(button.getAttribute('aria-label'),'Играть');
 assert.equal(option.nodeValue,'Соперник');
 button.setAttribute('aria-label','Пауза');
 L.apply(root,'en');
 assert.equal(button.getAttribute('aria-label'),'Pause');
});
test('translates new expansion screens and live match strings',()=>{
 const samples=[
  ['ВЫХОД НА ПОЛЕ','MATCH TUNNEL'],['ВЫБОР СТАДИОНА','VENUE SELECT'],
  ['3 × 3, маленькие ворота и игра от бортов.','3v3, small goals and rebounds off the boards.'],
  ['Остаётся в воротах','Stays in goal'],['Подключается к атаке','Joins the attack'],
  ['Элитные карточки','Elite Cards'],['Ночной промо-набор','Night Series'],
  ['Шеврон','Chevron'],['Тонкие полосы','Pinstripes'],['Бутсы','Boots'],
  ['Повторить попытку','Retry Attempt'],['СТЕНКА','WALL'],['МИМО','MISS'],
  ['Моя команда 1 : 0 Заря · 02:22','Моя команда 1 : 0 Dawn · 02:22'],
  ['Начислено 6 500 монет','Received 6,500 coins']
 ];
 for(const [ru,en] of samples)assert.equal(L.text(ru,'en'),en,ru);
});
test('translates broadcast, discipline, music and advanced controls labels',()=>{
 for(const [ru,en] of [
  ['Общий план','Wide'],['У поля','Pitchside'],['Из-за ворот','Behind Goal'],
  ['Навес','Lob'],['Пас вразрез','Through Ball'],['Подкат','Slide Tackle'],
  ['Удары в створ','Shots on Target'],['Фолы','Fouls'],
  ['Красные карточки','Red Cards'],['Следующий трек','Next Track'],
  ['Удаление · Орлов','Sent Off · Орлов'],['ШТРАФНОЙ УДАР','FREE KICK'],
 ]) assert.equal(L.text(ru,'en'),en);
});
test('translates position ratings, goalkeeper attributes and limited offers',()=>{
 for(const [ru,en] of [
  ['Ожидаемые голы (xG)','Expected Goals (xG)'],['В створ, %','On Target, %'],['За матч','Per Match'],
  ['Рейтинг на позиции','Position Rating'],['Скрытый бриллиант','Hidden Gem'],
  ['Нырки','Diving'],['Игра руками','Handling'],['Удары от ворот','Kicking'],
  ['Рефлексы','Reflexes'],['Выбор позиции','Positioning'],['Новичок','Beginner'],
  ['Любитель','Amateur'],['Полупрофи','Semi-Pro'],['Мастер','Master'],
  ['В продаже до: 09:00','Available Until: 09:00'],['Решающий момент','Decisive Moment']
 ]) assert.equal(L.text(ru,'en'),en);
});
test('release helper offers distinct crests, accurate keeper pills and escaped copy',()=>{
 const ui=require('./release-ui.js');
 assert.equal(new Set(['aurora','volna','zarya','polus','iskra','orbit'].map(ui.crest)).size,6);
 assert(!ui.crest({id:'<img onload=x>',home:'red;display:none',alt:'invalid'}).includes('onload'));
 const output=ui.walkout({name:'<img src=x>',tier:'promo',role:'ВР',rate:900,gk:{diving:95,speed:82}},{lang:'en',duplicate:true});
 assert(output.includes('&lt;img src=x&gt;'));
 assert(output.includes('>99 <small>GK'));
 assert(output.includes('<dt>DIV</dt><dd>95'));
 assert(output.includes('<dt>SPD</dt><dd>82'));
 assert.equal((output.match(/<dt>/g)||[]).length,6);
});
