// Level-one inputs and generator from Прототип/dist/reward-search.js.
const drawTechnoparkReward = (() => {
const ITEMS = {"habar006":{"name":"Зеркало","type":"habar","value":200},"habar015":{"name":"Консервы","type":"habar","value":300},"habar018":{"name":"Спички","type":"habar","value":200},"habar022":{"name":"Макароны","type":"habar","value":250},"habar028":{"name":"Гвозди","type":"habar","value":300},"habar029":{"name":"Шурупы","type":"habar","value":300},"habar033":{"name":"Доски","type":"habar","value":200},"habar041":{"name":"Леска","type":"habar","value":200},"habar042":{"name":"Крючки","type":"habar","value":160},"habar053":{"name":"Стекло","type":"habar","value":100},"habar055":{"name":"Кирпич","type":"habar","value":200},"habar062":{"name":"Носки","type":"habar","value":100},"habar063":{"name":"Перчатки","type":"habar","value":200},"habar064":{"name":"Шапка","type":"habar","value":160},"habar067":{"name":"Очки","type":"habar","value":300},"habar068":{"name":"Ремень","type":"habar","value":240},"habar095":{"name":"Свечи","type":"habar","value":160},"habar096":{"name":"Кастрюля","type":"habar","value":300},"habar102":{"name":"Крупа","type":"habar","value":250},"habar103":{"name":"Посуда","type":"habar","value":300},"habar119":{"name":"Грибы","type":"habar","value":100},"habar120":{"name":"Ягоды","type":"habar","value":100},"habar121":{"name":"Дрова","type":"habar","value":200},"habar143":{"name":"Бумага","type":"habar","value":200},"habar144":{"name":"Ручка","type":"habar","value":100},"habar155":{"name":"Наручники","type":"habar","value":300},"habar169":{"name":"Шприцы","type":"habar","value":200},"habar182":{"name":"Упаковка","type":"habar","value":100},"habar190":{"name":"Деньги старые","type":"habar","value":100},"poisonousSting":{"name":"Ядовитое жало","type":"loot","value":250},"kolomenskayaBeetles":{"name":"Живой странный жук","type":"resource","value":200},"kolomenskayaBeetleCorpse":{"name":"Тушка странного жука","type":"resource","value":100},"pukGrass":{"name":"Пук-трава","type":"resource","value":200},"hardChitinPlates":{"name":"Твёрдые пластины хитина","type":"loot","value":300},"acid":{"name":"Кислота","type":"loot","value":300},"oldShotgun":{"name":"Старое ружьё","type":"weapon","value":150,"combat":"ranged","weaponClass":"shotgun"},"electronicParts":{"name":"Электронные запчасти","type":"resource","value":200},"kaBar":{"name":"Нож «Ка-Бар»","type":"weapon","value":100,"combat":"melee"},"gasMaskFilter":{"name":"Фильтр для противогаза","type":"currency","value":200},"emptyBottle":{"name":"Пустая бутылка","type":"resource","value":30},"molotov":{"name":"Молотов","type":"grenade","value":150},"pipeGrenade":{"name":"Трубная граната","type":"grenade","value":150},"dressingKit":{"name":"Перевязочный набор","type":"medicine","value":110},"ghoulKebab":{"name":"Шашлык из Упыря","type":"food","value":110},"antiseptic":{"name":"Антисептик","type":"resource","value":130},"strongTape":{"name":"Крепкая изолента","type":"resource","value":150},"intactBook":{"name":"Уцелевшая книга","type":"resource","value":200},"oldMedicines":{"name":"Старые лекарства","type":"resource","value":300},"armorPlates":{"name":"Бронепластины","type":"resource","value":250},"medicKit":{"name":"Аптечка медика","type":"medicine","value":300},"rareMushrooms":{"name":"Редкие подземные грибы","type":"resource","value":200},"springMechanism":{"name":"Пружинный механизм","type":"resource","value":90},"pipe":{"name":"Труба","type":"resource","value":80},"bastard":{"name":"Бастард ПП","type":"weapon","value":250,"combat":"ranged","weaponClass":"automatic"},"homemadeRifle":{"name":"Самодельная винтовка","type":"weapon","value":200,"combat":"ranged","weaponClass":"rifle"},"heavyStarterArmor":{"name":"Средняя броня Тяжа","type":"body","value":250},"metalParts":{"name":"Металлические части","type":"resource","value":100},"sharpBlade":{"name":"Острое лезвие","type":"resource","value":300},"clawKnuckles":{"name":"Когтистый кастет","type":"weapon","value":250,"combat":"melee"},"fullLeather":{"name":"Целая кожа","type":"resource","value":120},"qualityJacket":{"name":"Кожанка","type":"body","value":220},"pistol":{"name":"Пистолет ТТ","type":"weapon","value":70,"combat":"ranged","weaponClass":"pistol"},"ghoulHide":{"name":"Шкура упыря","type":"resource","value":30},"sharpClaws":{"name":"Острые когти","type":"resource","value":40},"ghoulMeat":{"name":"Мясо упыря","type":"resource","value":40},"toughLeather":{"name":"Прочная кожа","type":"resource","value":200},"crowbar":{"name":"Монтировка","type":"weapon","value":140,"combat":"melee"},"ashot":{"name":"АШОТ","type":"weapon","value":150,"combat":"ranged","weaponClass":"pistol"},"cloth":{"name":"Обрывки ткани","type":"resource","value":20},"broth":{"name":"Отвар из Крысы","type":"food","value":60},"knife":{"name":"Нож","type":"weapon","value":50,"combat":"melee"},"jacket":{"name":"Старая куртка","type":"body","value":100},"bandage":{"name":"Старые бинты","type":"medicine","value":30},"metal":{"name":"Металлический мусор","type":"resource","value":20},"meat":{"name":"Крысиное мясо","type":"resource","value":30},"tooth":{"name":"Золотой зуб","type":"resource","value":200},"leather":{"name":"Обрывки кожи","type":"resource","value":30}};
const weighted=(rows,r)=>{let n=r.int(1,1000000)/10000;for(const [value,weight] of rows){n-=weight;if(n<=0)return value;}return rows.at(-1)[0];};
const pick=(rows,r)=>rows[r.int(0,rows.length-1)];
function rewardQuality(r){if(r.int(1,10000)>1500)return 0;const n=r.int(1,10000);return n<=50?4:n<=250?3:n<=2050?2:1;}
const supplies=Object.values(craftingSupplies);
for(const {id,title} of supplies) ITEMS[id]={name:title,type:'resource',value:10};
const supplyIds=supplies.map(({id})=>id);
const resources=['strongTape','antiseptic','steel','acid','electronicParts','hardChitinPlates',...supplyIds];
function generateReward(level,r,c){
 const budget=(10+5*level+2*level*level)*10,min=Math.ceil(budget*.8),cap=budget*2,category=5*Math.floor(level/5);
 const weights=level>=20?[25,25,20,15,5,10]:level>=15?[25,25,20,15,8,7]:level>=10?[25,25,20,15,10,5]:level>=5?[30,20,15,15,15,5]:[35,15,10,15,20,5];
 const types=['supply','weapon','body','resource','money','plan'];let type=weighted(types.map((v,i)=>[v,weights[i]]),r),money=0,items=[];
 const eligible=Object.keys(ITEMS).filter(id=>{const w=ITEMS[id];return Number.isInteger(w.value)&&w.value>0&&!w.pendingDistribution&&!w.rewardOnly&&w.value<=cap&&(w.equipmentCategory??0)<=category;});
 if(['weapon','body'].includes(type)&&level>=7&&r.int(1,10000)<=Math.min(100,level*10)&&type==='weapon')items=[{item:'fourfoldShotgun',qty:1,rarity:'unique'}];
 else if(type!=='money'){
  let pool=eligible.filter(id=>type==='supply'?['medicine','food','stimulant','grenade'].includes(ITEMS[id].type)&&!['teaNotes','oldMedicines'].includes(id):type==='resource'?resources.includes(id):type==='plan'?['weaponUpgradePlan','armorUpgradePlan'].includes(id):ITEMS[id].type===type);
  if(!pool.length&&type==='plan')pool=eligible.filter(id=>resources.includes(id));
  if(pool.length){
   if(['weapon','body'].includes(type)){
    const cats=[...new Set(pool.map(id=>ITEMS[id].equipmentCategory??0))].sort((a,b)=>b-a),categoryWeights=cats.map((v,i)=>[v,i===0?60:i===1?30:10/Math.max(1,cats.length-2)]),sum=categoryWeights.reduce((n,x)=>n+x[1],0);
    const selected=weighted(categoryWeights.map(([v,w])=>[v,w*100/sum]),r);pool=pool.filter(id=>(ITEMS[id].equipmentCategory??0)===selected);
    if(type==='weapon'){const classes=[['melee',25],['pistol',20],['automatic',20],['shotgun',20],['rifle',10],['heavy',5]].filter(([k])=>pool.some(id=>(ITEMS[id].combat==='melee'?'melee':ITEMS[id].weaponClass)===k));const sum=classes.reduce((n,x)=>n+x[1],0);if(sum){const k=weighted(classes.map(([k,v])=>[k,v*100/sum]),r);pool=pool.filter(id=>(ITEMS[id].combat==='melee'?'melee':ITEMS[id].weaponClass)===k);}}
   }
   let row={item:pick(pool,r),qty:1};
   if(supplyIds.includes(row.item))row.qty=r.int(2,5);
   if(['weapon','body','stimulant'].includes(ITEMS[row.item].type))row.quality=rewardQuality(r);
   if(['weapon','body'].includes(type)){
    const count=level>=15?weighted([[0,45],[1,35],[2,15],[3,5]],r):level>=10?weighted([[0,65],[1,25],[2,8],[3,2]],r):level>=5?weighted([[0,82],[1,15],[2,3]],r):0;
    for(let i=0;i<count;i++){const pool=Object.keys(RECIPES).filter(id=>{const p=RECIPES[id];return p.upgrade&&!p.raisesQuality&&p.level<=level&&c.canUpgrade(row,id)&&!(row.upgrades??[]).some(u=>[p.replaces].flat().includes(u.recipe));});if(!pool.length)break;row=c.upgradedItem(row,pick(pool,r));}
   }
   items.push(row);
  }
 }
 if(type==='money'||!items.length)money=budget;
 const value=items.reduce((n,row)=>n+c.itemValue(row)*row.qty,0)+money;
 money+=Math.max(0,min-value);
 return {items:items.map(x=>({...x,lootQualityResolved:true})),money,budget,min};
}

const draw = (rng, level = 1) => { const reward=generateReward(level,rng,{itemValue:row=>Math.round(ITEMS[row.item].value*[1,2,3.5,6,8,11][row.quality??0])}); return {...reward,items:reward.items.map(row=>({...row,title:ITEMS[row.item].name}))}; };
ITEMS.technoparkBonesHide = { name: "Кожа и кости", type: "resource", value: 10 };
draw.item = id => ITEMS[id];
return draw;
})();

