import {ITEMS} from './data.js';
import {ITEM_ICON_PATHS} from './item-icon-paths.js';
export function hikeItemIconPath(id){
 if(id==='$ammo')return ITEM_ICON_PATHS.ammo;if(id==='$filters')return ITEM_ICON_PATHS.filter;
 const item=ITEMS[id];if(item?.type!=='habar')return ITEM_ICON_PATHS[item?.icon]??ITEM_ICON_PATHS.bag;
 const n=item.name.toLowerCase();
 if(/бензин|масло|вино|алкоголь|напит/.test(n))return 'M5 7h14v15H5ZM8 7V3h5v4m0-3h4l2 3M8 11l8 7m0-7-8 7';
 if(/компьют|монитор|телевиз|осциллограф/.test(n))return 'M2 4h20v13H2ZM8 22h8m-4-5v5M5 7h14v7H5Z';
 if(/сейф|сундук/.test(n))return 'M3 2h18v20H3ZM6 5h12v14H6Zm3 7a3 3 0 1 1 6 0 3 3 0 0 1-6 0m3-5v10m-5-5h10';
 if(/провод|кабель|проволок/.test(n))return 'M4 5c12-8 22 8 10 13S-3 8 9 6s14 12 2 12M4 5v5m10 8v4';
 if(/шины|колес/.test(n))return 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3';
 const key=/инструмент|дрель|молоток|пила|станок|домкрат/.test(n)?'tool':/книг|бумаг|документ/.test(n)?'map':/реагент|пробир|микроскоп|формул/.test(n)?'science':/аккумулятор|генератор/.test(n)?'battery':/одежд|куртк|шуб|сапог|обув|шапк|перчат/.test(n)?'jacket':/оруж|пистолет|карабин/.test(n)?'gun':/прицел|очки|фонар/.test(n)?'info':/мед|космет|шприц|скальпель/.test(n)?'medical':/монет|серебр|золот|коллекц|артефакт/.test(n)?'crystal':/консерв|еда|сахар|соль|кофе|чай|крупа|макарон/.test(n)?'bottle':/металл|сталь|детал|кирпич|гвозд|шуруп/.test(n)?'metal':'bag';
 return ITEM_ICON_PATHS[key];
}
