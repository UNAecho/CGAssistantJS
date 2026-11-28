const catalog = require('./petGradeData.json');
const { calculatePetGrade } = require('./petGradeCore.js');

function getProfiles(realname) {
    if (typeof realname !== 'string' || !realname.trim()) throw new Error('缺少宠物原名');
    const name = realname.trim().normalize('NFKC');
    const species = Object.prototype.hasOwnProperty.call(catalog.aliases, name) ? catalog.aliases[name] : name;
    return catalog.pets.filter(profile => profile.name === species || profile.label === species);
}

function pretreat(pet) {
    if (!pet || !pet.realname || !pet.detail) throw new Error('缺少宠物名称或详细面板');
    const detail = pet.detail;
    return {
        name: pet.name,
        realname: pet.realname,
        level: pet.level,
        points_remain: detail.points_remain,
        points_endurance: detail.points_endurance,
        points_strength: detail.points_strength,
        points_defense: detail.points_defense,
        points_agility: detail.points_agility,
        points_magical: detail.points_magical,
        maxhp: pet.maxhp,
        maxmp: pet.maxmp,
        value_attack: detail.value_attack,
        value_defensive: detail.value_defensive,
        value_agility: detail.value_agility,
        value_spirit: detail.value_spirit,
        value_recovery: detail.value_recovery,
    };
}

// 日志中的“宠物数据”可以直接传入，无需 CGA 连接。
function calculateFromPanel(panel, options = {}) {
    if (!panel) throw new Error('缺少宠物面板');
    let profile = options.profile;
    if (!profile) {
        const matches = getProfiles(panel.realname);
        if (!matches.length) throw new Error('图鉴缺少' + panel.realname + '，请提供五项满档和初始倍率');
        if (matches.length > 1) throw new Error(panel.realname + '有多个版本，请指定图鉴条目');
        profile = matches[0];
    }
    return calculatePetGrade(panel, profile, options);
}

function calculate(pet, options) {
    calculator.petGrade = null;
    calculator.petGrade = calculateFromPanel(pretreat(pet), options);
    return calculator.petGrade;
}

function generatePetId(pet) {
    const { name, ...panel } = pretreat(pet);
    return JSON.stringify(panel);
}

const calculator = { petGrade: null, getProfiles, pretreat, calculate, calculateFromPanel, generatePetId };
module.exports = calculator;
