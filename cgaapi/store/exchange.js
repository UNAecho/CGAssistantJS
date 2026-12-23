const exchangeStore = {};

//从NPC对话框内容解析兑换列表
/**
 * UNA注释：作者可能没有发现兑换商店(type=28)的json体，结构和商店购物(type=6)不同
 * 购买商店是RegExp(/([^|\n]+)/g)解析后，前5行是商店信息，然后每6行是每个商品的信息。
 * 而兑换商店是RegExp(/([^|\n]+)/g)解析后，前7行是商店信息，包含2条兑换材料信息（如用曙光医院2楼，用蕃窃换小麦粉）然后每5行是每个商品的信息。
 * */
exchangeStore.parseExchangeStoreMsg = (dlg) => {

	if (!dlg) {
		throw new Error('解析兑换列表失败，可能对话超时!');
		return null;
	}

	if (!dlg.message) {
		throw new Error('解析兑换列表失败，可能对话超时!');
		return null;
	}

	if (dlg.type != 28) {
		throw new Error('解析兑换列表失败，可能对话不是兑换商店!');
		return null;
	}

	var reg = new RegExp(/([^|\n]+)/g)
	var match = dlg.message.match(reg);
	var storeInfoLen = 7
	var goodsInfoLen = 5
	if (match.length < storeInfoLen) {
		throw new Error('解析兑换列表失败，格式错误!');
		return null;
	}

	if ((match.length - storeInfoLen) % goodsInfoLen != 0) {
		throw new Error('解析兑换列表失败，格式错误!');
		return null;
	}

	var storeItemCount = (match.length - storeInfoLen) / goodsInfoLen;

	var obj = {
		storeid: match[0],
		name: match[1],
		welcome: match[2],
		insuff_funds: match[3],
		insuff_inventory: match[4],
		// UNA注释：和type=6不同，type=28的时候，有兑换材料信息。其实可以理解为6的原材料是魔币，而28的原材料是物品。
		required_image_id: match[5],
		required: match[6],
		items: []
	}
	for (var i = 0; i < storeItemCount; ++i) {
		obj.items.push({
			index: i,
			// UNA注释：由于物品拼字后面会带一个(堆叠数)，故用正则去掉
			name: (match[storeInfoLen + goodsInfoLen * i + 0]).match(new RegExp(/([^\d\(\)]+)/g))[0],
			// UNA注释：保留原名称，方便后续debug
			raw_name: match[storeInfoLen + goodsInfoLen * i + 0],
			image_id: parseInt(match[storeInfoLen + goodsInfoLen * i + 1]),
			count: parseInt(match[storeInfoLen + goodsInfoLen * i + 2]),//count个required才能换取一个
			batch: parseInt(match[storeInfoLen + goodsInfoLen * i + 3]),//UNA注释：该商品每组的堆叠数量
			attr: match[storeInfoLen + goodsInfoLen * i + 4],
		});
	}
	return obj;
};

// goods 是目标商品名，count 是商店中选择的兑换组数。省略 count 时用全部可用材料兑换。
exchangeStore.exchangeItemFromStore = (cga, cb, goods, count) => {
	setTimeout(() => {
		cga.AsyncWaitNPCDialog(() => {
			cga.ClickNPCDialog(0, 0);
			cga.AsyncWaitNPCDialog((err, dlg) => {
				const store = exchangeStore.parseExchangeStoreMsg(dlg);
				if (!store) {
					cb(new Error('兑换商品时，商店内容解析失败'));
					return;
				}
				if (!store.required || store.required.length == 0) {
					cb(new Error('兑换商品时，商店需求材料解析失败'));
					return;
				}

				const buyitem = [];
				// 后续用-1判断是全兑换，还是指定数量
				const buyCount = (count === undefined || count === null) ? -1 : count;
				store.items.forEach((it) => {
					if (it.name == goods) {
						buyitem.push({ index: it.index, count: (buyCount == -1 ? parseInt(cga.getItemCount(store.required) / it.count) : buyCount) });
					}
				});

				cga.BuyNPCStore(buyitem);
				cga.AsyncWaitNPCDialog((err, dlg) => {
					if (cb) cb(null);
					return;
				});
			});
		});
	}, 1500);
};

module.exports = exchangeStore;
