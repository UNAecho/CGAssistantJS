const connect = require('./cgaapi');
const petGrade = require('./常用数据/petGrade.js');

const cga = connect(() => run().catch(error => console.error(error.message)));

function say(message) {
    cga.sayLongWords('【宠物算档】' + message, 0, 3, 1);
}

function ask(message, parse) {
    say(message);
    return new Promise(resolve => {
        cga.waitForChatInput((text, number) => {
            const answer = parse(text, number);
            if (answer == null) return true;
            resolve(answer);
            return false;
        });
    });
}

async function chooseProfile(realname, custom) {
    const matches = petGrade.getProfiles(realname);
    if (!custom && matches.length === 1) {
        if (matches[0].maxGrade) return matches[0];
        say(realname + '在图鉴中只有档次下限，需要手填满档。');
    }
    if (!custom && matches.length > 1) {
        const menu = matches.map((item, i) => (i + 1) + ' ' + (item.label || item.name) +
            ' [' + (item.maxGrade || item.minGrade).join('/') + ']');
        const choice = await ask('请选择' + realname + '的版本，0 自定义。' + menu.join('，'),
            (text, n) => n !== null && n >= 0 && n <= matches.length ? n : null);
        if (choice > 0 && matches[choice - 1].maxGrade) return matches[choice - 1];
    }
    return ask('请输入' + realname + '的体、力、防、敏、魔五项满档和初始倍率，用空格分隔，例如 36 38 34 11 6 20。', text => {
        const fields = text.trim().split(/[\s,，、]+/);
        if (fields.length !== 6 || !fields.every(s => /^\d+$/.test(s))) return null;
        const values = fields.map(Number);
        if (!values.every(Number.isSafeInteger) || values[5] <= 0) return null;
        return { maxGrade: values.slice(0, 5), initialRate: values[5] };
    });
}

async function run() {
    let prompt = '请输入宠物栏位 1–5。要手填物种档次，请输入“自定义 1”等栏位。';
    while (true) {
        const { pet, custom } = await ask(prompt, text => {
            const slot = /^(自定义\s*)?([1-5])$/.exec(text.trim());
            if (!slot) return null;
            const pet = cga.GetPetsInfo().find(item => item.index === Number(slot[2]) - 1);
            if (!pet) say('该栏为空，请重新输入宠物栏位。');
            return pet ? { pet, custom: Boolean(slot[1]) } : null;
        });
        try {
            const profile = await chooseProfile(pet.realname, custom);
            const latest = pet.level - pet.detail.points_remain;
            let history = { captureLevel: 1 };
            if (latest > 1) {
                history = await ask(pet.realname + '当前 ' + pet.level + ' 级。请输入入手等级（1–' + latest +
                    '），刚抓填当前等级，从一级练起填 1，未知填 0。知道已加点时可在等级后附体力防敏魔五个数。', text => {
                    const fields = text.trim().split(/[\s,，、]+/);
                    if ((fields.length !== 1 && fields.length !== 6) || !fields.every(s => /^\d+$/.test(s))) return null;
                    const [level, ...points] = fields.map(Number);
                    if (level > latest) return null;
                    return { captureLevel: level || undefined, manualPoints: points.length ? points : undefined };
                });
            }
            const result = petGrade.calculate(pet, { ...history, profile });
            console.log(result);
            const best = result['最优掉档'].grade;
            const worst = result['最差掉档'].grade;
            const most = result['最可能情况'];
            const range = best === worst ? '掉 ' + best + ' 档' : '掉 ' + best + '–' + worst + ' 档，' +
                most.grade + ' 档占候选的 ' + Math.round(most.probability * 100) + '%';
            const drift = result['仅浮动匹配数'] ? '，含 ' + result['仅浮动匹配数'] + ' 组成长浮动解' : '';
            prompt = (profile.label || pet.realname) + '，' + range + drift + '。详情见控制台，继续算请输入栏位。';
        } catch (error) {
            prompt = error.message + '。请重新选择宠物栏位。';
        }
    }
}
