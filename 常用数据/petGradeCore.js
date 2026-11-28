const BP_FIELDS = ['points_endurance', 'points_strength', 'points_defense', 'points_agility', 'points_magical'];
// 每列依次为体、力、防、敏、魔。系数乘以 10，计算到最后才对面板取整。
const PANEL = [
    { field: 'maxhp',           base: 20,  weights: [80, 20, 30, 30, 10] },
    { field: 'maxmp',           base: 20,  weights: [10, 20, 20, 20, 100] },
    { field: 'value_attack',    base: 20,  weights: [2, 27, 3, 3, 2] },
    { field: 'value_defensive', base: 20,  weights: [2, 3, 30, 3, 2] },
    { field: 'value_agility',   base: 20,  weights: [1, 2, 2, 20, 1] },
    { field: 'value_spirit',    base: 100, weights: [-3, -1, 2, -1, 8] },
    { field: 'value_recovery',  base: 100, weights: [8, -1, -1, 2, -3] },
];
const MAX_DROP = 4;
const RANDOM_TOTAL = 10;
const DETAIL_LIMIT = 20;
const BP_SCALE = 1000;
const PANEL_SCALE = 10 * BP_SCALE;
const GROWTH_DRIFT = 5; // 五的正倍数成长档，每个自练等级可偏移 0.005 BP。

// 成长表 https://github.com/tony1223/cg-pet-calc/blob/main/lib/Utils.mjs
// 野生入手与自练记录 https://www.gamez.com.tw/t/topic/25877
// 升级随机小量 https://www.pkml.cn/bbs/thread-139266-1-1.html
// TNT 档次成长表的整数形式，单位为千分之一 BP。5 档为 205，6 档为 250。
function growthPerLevel(grade) {
    if (grade === 0) return 0;
    return 40 * grade + 10 * Math.floor((grade - 1) / 5) + (grade % 5 === 0 ? 5 : 0);
}

function summarizeGrades(pet, candidates) {
    const totalCounts = Array(BP_FIELDS.length * MAX_DROP + 1).fill(0);
    const countsByStat = BP_FIELDS.map(() => Array(MAX_DROP + 1).fill(0));
    const captureLevels = new Set();
    const nominalGrades = new Set();
    const details = [];
    let count = 0;
    let driftCount = 0;
    for (const candidate of candidates) {
        count++;
        if (candidate.growthDrift) driftCount++;
        if (count <= DETAIL_LIMIT) details.push(candidate);
        if (candidate.captureLevel !== undefined) captureLevels.add(candidate.captureLevel);
        let total = 0;
        for (let i = 0; i < BP_FIELDS.length; i++) {
            const drop = Number(candidate.grade[i]);
            total += drop;
            countsByStat[i][drop]++;
        }
        totalCounts[total]++;
        if (candidate.captureLevel !== undefined && !candidate.growthDrift) nominalGrades.add(total);
    }
    if (count === 0) {
        throw new Error(pet.realname + '的五项 BP 与七项面板没有匹配的档位，请核对物种档次、倍率和入手等级');
    }

    const probability = n => Number((n / count).toFixed(2));
    const byGrade = {};
    totalCounts.forEach((n, grade) => {
        if (n > 0) byGrade[grade] = probability(n);
    });
    const grades = Object.keys(byGrade).map(Number);
    const mostLikely = grades.reduce((best, grade) => byGrade[grade] > byGrade[best] ? grade : best);
    const entry = grade => ({ grade, probability: byGrade[grade] });
    const result = {
        '宠物数据': pet,
        '最优掉档': entry(grades[0]),
        '最差掉档': entry(grades[grades.length - 1]),
        '最可能情况': entry(mostLikely),
        '掉档概率': byGrade,
        '掉档概率矩阵': countsByStat.map(row => row.map(probability)),
    };
    if (captureLevels.size) {
        result['可能入手等级'] = Array.from(captureLevels);
        result['候选组合数'] = count;
        result['仅浮动匹配数'] = driftCount;
        result['理论成长掉档'] = Array.from(nominalGrades).sort((a, b) => a - b);
    }
    if (count <= DETAIL_LIMIT) {
        result['可能结果'] = details.sort((a, b) => a.grade.localeCompare(b.grade) || a.radom.localeCompare(b.radom));
    }
    return result;
}

function axisOptions(index, maxGrade, displayBP, birthRate, trainedLevels, spent, manualPoints) {
    const options = [];
    const weights = PANEL.map(stat => stat.weights[index]);
    for (let drop = 0; drop <= Math.min(MAX_DROP, maxGrade); drop++) {
        const grade = maxGrade - drop;
        const base = grade * birthRate + trainedLevels * growthPerLevel(grade);
        const drift = grade > 0 && grade % 5 === 0 ? trainedLevels * GROWTH_DRIFT : 0;
        for (let random = 0; random <= RANDOM_TOTAL; random++) {
            const natural = base + random * birthRate;
            const first = Math.max(0, displayBP - Math.floor((natural + drift) / BP_SCALE));
            const last = Math.min(spent, displayBP - Math.floor((natural - drift) / BP_SCALE));
            for (let added = first; added <= last; added++) {
                if (manualPoints && added !== manualPoints[index]) continue;
                const center = natural + (added - displayBP) * BP_SCALE;
                const low = Math.max(0, center - drift);
                const high = Math.min(BP_SCALE - 1, center + drift);
                const effects = weights.map(w => w * center);
                options.push({
                    drop, random, added, low, high, effects,
                    centerFitsBP: center >= low && center <= high,
                    lowEffects: drift ? weights.map(w => w * (w > 0 ? low : high)) : effects,
                    highEffects: drift ? weights.map(w => w * (w > 0 ? high : low)) : effects,
                });
            }
        }
    }
    return options;
}

// 同一组 BP 小数必须同时满足七项面板。逐项缩小区间，只对仍有多个取值的 BP 二分。
function fitsGrowthRange(lower, upper, limits) {
    let changed;
    do {
        changed = false;
        for (let row = 0; row < PANEL.length; row++) {
            const weights = PANEL[row].weights;
            let min = 0;
            let max = 0;
            for (let i = 0; i < weights.length; i++) {
                const w = weights[i];
                min += w * (w > 0 ? lower[i] : upper[i]);
                max += w * (w > 0 ? upper[i] : lower[i]);
            }
            const first = limits[row];
            const last = first + PANEL_SCALE - 1;
            if (min > last || max < first) return false;
            if (min >= first && max <= last) continue;
            for (let i = 0; i < weights.length; i++) {
                if (lower[i] === upper[i]) continue;
                const w = weights[i];
                const minOther = min - w * (w > 0 ? lower[i] : upper[i]);
                const maxOther = max - w * (w > 0 ? upper[i] : lower[i]);
                const a = (first - maxOther) / w;
                const b = (last - minOther) / w;
                const low = Math.max(lower[i], Math.ceil(Math.min(a, b)));
                const high = Math.min(upper[i], Math.floor(Math.max(a, b)));
                if (low > high) return false;
                if (low !== lower[i] || high !== upper[i]) changed = true;
                lower[i] = low;
                upper[i] = high;
            }
        }
    } while (changed);

    const middle = lower.map((v, i) => Math.floor((v + upper[i]) / 2));
    if (PANEL.every(({ weights }, row) => {
        const value = weights.reduce((sum, w, i) => sum + w * middle[i], 0);
        return value >= limits[row] && value < limits[row] + PANEL_SCALE;
    })) return true;
    let axis = 0;
    for (let i = 1; i < lower.length; i++) {
        if (upper[i] - lower[i] > upper[axis] - lower[axis]) axis = i;
    }
    if (lower[axis] === upper[axis]) return false;
    const leftUpper = upper.slice();
    leftUpper[axis] = middle[axis];
    if (fitsGrowthRange(lower.slice(), leftUpper, limits)) return true;
    lower[axis] = middle[axis] + 1;
    return fitsGrowthRange(lower, upper, limits);
}

// 将体、魔先按随机档与加点数索引，其余三项只和两个总数都相符的组合配对。
function indexPairs(endurance, magic, spent) {
    const pairs = new Map();
    for (const end of endurance) {
        for (const mag of magic) {
            const random = end.random + mag.random;
            const added = end.added + mag.added;
            if (random > RANDOM_TOTAL || added > spent) continue;
            const key = random * (spent + 1) + added;
            if (!pairs.has(key)) pairs.set(key, []);
            const effects = end.effects.map((value, i) => value + mag.effects[i]);
            const lowEffects = end.lowEffects.map((value, i) => value + mag.lowEffects[i]);
            const highEffects = end.highEffects.map((value, i) => value + mag.highEffects[i]);
            pairs.get(key).push({ end, mag, effects, lowEffects, highEffects });
        }
    }
    return pairs;
}

function* findCandidates(pet, profile, bp, limits, captureLevel, wildRate, manualPoints) {
    const trained = pet.level - captureLevel;
    const spent = trained - pet.points_remain;
    // 入手前的随机档也参加野生成长，入手后只按实际成长档升级。
    const birthRate = profile.initialRate * 10 + (captureLevel - 1) * wildRate;
    const minGrades = profile.maxGrade.map(grade => Math.max(0, grade - MAX_DROP));
    const naturalTotal = grades => grades.reduce((sum, grade) =>
        sum + grade * birthRate + trained * growthPerLevel(grade), RANDOM_TOTAL * birthRate);
    const observedMin = (bp.reduce((a, b) => a + b, 0) - spent) * BP_SCALE;
    const totalDrift = trained * GROWTH_DRIFT * bp.length;
    if (naturalTotal(profile.maxGrade) + totalDrift < observedMin ||
        naturalTotal(minGrades) - totalDrift > observedMin + bp.length * (BP_SCALE - 1)) return;

    const axes = profile.maxGrade.map((grade, i) =>
        axisOptions(i, grade, bp[i], birthRate, trained, spent, manualPoints));
    if (axes.some(axis => axis.length === 0)) return;
    const pairs = indexPairs(axes[0], axes[4], spent);
    for (const strength of axes[1]) {
        for (const defense of axes[2]) {
            const restRandom = RANDOM_TOTAL - strength.random - defense.random;
            const restAdded = spent - strength.added - defense.added;
            if (restRandom < 0 || restAdded < 0) continue;
            for (const agility of axes[3]) {
                const random = restRandom - agility.random;
                const added = restAdded - agility.added;
                if (random < 0 || added < 0) continue;
                const group = pairs.get(random * (spent + 1) + added);
                if (!group) continue;
                for (const pair of group) {
                    const matches = pair.end.centerFitsBP && pair.mag.centerFitsBP && strength.centerFitsBP &&
                        defense.centerFitsBP && agility.centerFitsBP && limits.every((low, i) => {
                            const value = pair.effects[i] + strength.effects[i] + defense.effects[i] + agility.effects[i];
                            return value >= low && value < low + PANEL_SCALE;
                        });
                    if (!matches && (trained === 0 || !limits.every((low, i) => {
                        const min = pair.lowEffects[i] + strength.lowEffects[i] + defense.lowEffects[i] + agility.lowEffects[i];
                        const max = pair.highEffects[i] + strength.highEffects[i] + defense.highEffects[i] + agility.highEffects[i];
                        return min < low + PANEL_SCALE && max >= low;
                    }))) continue;
                    const options = [pair.end, strength, defense, agility, pair.mag];
                    if (!matches && !fitsGrowthRange(options.map(item => item.low), options.map(item => item.high), limits)) continue;
                    const candidate = {
                        grade: options.map(item => item.drop).join(''),
                        radom: options.map(item => item.random).join(''),
                    };
                    if (pet.level > 1) {
                        candidate.captureLevel = captureLevel;
                        if (!matches) candidate.growthDrift = true;
                        candidate.manualPoints = options.map(item => item.added);
                        if (captureLevel > 1) candidate.wildRate = wildRate / BP_SCALE;
                    }
                    yield candidate;
                }
            }
        }
    }
}

// pet 为 pretreat 的面板，initialRate 用图鉴的百分数（通常为 20）。
// captureLevel 未指定时，枚举与余点相符的入手等级。manualPoints 可指定已分配的五项 BP。
function calculatePetGrade(pet, profile, { captureLevel, manualPoints } = {}) {
    if (!pet || !Number.isSafeInteger(pet.level) || pet.level < 1 ||
        !Number.isInteger(pet.points_remain) || pet.points_remain < 0 || pet.points_remain >= pet.level) {
        throw new Error('宠物等级或剩余 BP 有误');
    }
    if (profile && profile.minGrade && !profile.maxGrade) {
        throw new Error(pet.realname + '的图鉴只有下限，请提供本品种的满档');
    }
    if (!profile || !Array.isArray(profile.maxGrade) || profile.maxGrade.length !== BP_FIELDS.length ||
        !profile.maxGrade.every(grade => Number.isSafeInteger(grade) && grade >= 0) ||
        !Number.isSafeInteger(profile.initialRate) || profile.initialRate <= 0) {
        throw new Error(pet.realname + '需要五项满档和正整数初始倍率');
    }
    const bp = BP_FIELDS.map(field => pet[field]);
    if (!bp.every(value => Number.isSafeInteger(value) && value >= 0) ||
        !PANEL.every(stat => Number.isSafeInteger(pet[stat.field]))) {
        throw new Error(pet.realname + '需要完整的五项 BP 和七项面板整数');
    }
    const latest = pet.level - pet.points_remain;
    if (manualPoints !== undefined) {
        if (!Array.isArray(manualPoints) || manualPoints.length !== bp.length ||
            !manualPoints.every(n => Number.isSafeInteger(n) && n >= 0)) throw new Error('手动加点需要五个非负整数');
        const fromPoints = latest - manualPoints.reduce((a, b) => a + b, 0);
        if (captureLevel !== undefined && captureLevel !== fromPoints) throw new Error('手动加点、余点与入手等级不符');
        captureLevel = fromPoints;
    }
    if (captureLevel !== undefined && (!Number.isInteger(captureLevel) || captureLevel < 1 || captureLevel > latest)) {
        throw new Error('入手等级与当前等级、余点不符');
    }

    const limits = PANEL.map(({ field, base, weights }) => {
        const wholeBP = weights.reduce((sum, weight, i) => sum + weight * bp[i], 0);
        return (pet[field] - base) * PANEL_SCALE - wholeBP * BP_SCALE;
    });
    function* candidates() {
        const first = captureLevel === undefined ? 1 : captureLevel;
        const last = captureLevel === undefined ? latest : captureLevel;
        for (let level = first; level <= last; level++) {
            if (level === 1) {
                yield* findCandidates(pet, profile, bp, limits, level, 0, manualPoints);
            } else {
                for (let rate = 40; rate <= 45; rate++) {
                    yield* findCandidates(pet, profile, bp, limits, level, rate, manualPoints);
                }
            }
        }
    }
    return summarizeGrades(pet, candidates());
}

function calculateLevelOne(pet, maxGrade, initialRate = 20) {
    if (!pet || pet.level !== 1) throw new Error('一级宠物算档需要等级为 1');
    return calculatePetGrade(pet, { maxGrade, initialRate }, { captureLevel: 1 });
}

module.exports = { calculatePetGrade, calculateLevelOne, summarizeGrades };
