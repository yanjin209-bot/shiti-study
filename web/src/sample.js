import { emptyCourse, uid } from './core.js'
const topics = [
  '条件概率',
  '事件独立性',
  '条件概率',
  '全概率与贝叶斯公式',
  '事件独立性',
]
const methods = [
  '先圈出题目中“已知”的条件 B，再找同时满足 A 和 B 的部分。用 $P(A\\mid B)=\\frac{P(A\\cap B)}{P(B)}$，其中 $P(B)>0$。',
  '计算 $P(A)P(B)$，再与 $P(A\\cap B)$ 比较。两者相等是事件 A 与 B 独立的充要条件。',
  '找出条件事件对应的行或列。用同时满足两个条件的数量除以该行或列的总数，最后约分。',
  '把来源分成互斥且完备的事件，先用全概率公式算出次品率。再把指定来源的次品概率除以总次品率。',
  '从独立性的定义出发。用互斥分解或对立事件公式改写交集，代入已知的独立关系，再把结果拆成概率之积。',
]
const traps = [
  '不要用全体数量作分母，注意条件的方向。',
  '互斥与独立的定义不同，先算概率之积。',
  '先确认条件对应哪一个小计。',
  '不能把次品率直接当作来源概率。',
  '不能把要证明的结论当成前提。',
]
const gcd = (a, b) => (b ? gcd(b, a % b) : a)
const frac = (a, b) => a / gcd(a, b) + '/' + b / gcd(a, b)
function sample(k, i, mix = false) {
  const base = {
    id: uid(),
    kind: k,
    topic: topics[k],
    type: [0, 0, 1, 2, 3][k],
    method: methods[k],
    trap: traps[k],
    options: [],
    compare: '',
    example: true,
  }
  if (k === 0 || k === 2) {
    const [all, obj, n, feature] = [
      ['80', '位同学', 32, '参加社团，其中 12 人担任干部'],
      ['50', '件产品', 20, '来自甲厂，其中 4 件是次品'],
      ['60', '张卡片', 30, '是红色，其中 9 张带有星号'],
      ['90', '本图书', 40, '是小说，其中 14 本为精装'],
      ['100', '位读者', 64, '借过小说，其中 24 人也借过传记'],
      ['70', '件样品', 28, '经过复检，其中 7 件不合格'],
      ['48', '颗球', 24, '是白色，其中 10 颗标有数字'],
      ['75', '名选手', 45, '进入决赛，其中 16 人获奖'],
      ['120', '位用户', 60, '开通会员，其中 16 人购买课程'],
    ][i % 9]
    const m = Number(feature.match(/\d+/)[0]),
      parts = feature.split('，其中 ')
    const first = parts[0],
      second = parts[1].replace(/^\d+\s*./, '')
    const a = frac(m, n)
    const options = [frac(m, +all), frac(n - m, n), frac(n, +all)]
    options.splice((i + 1) % 4, 0, a)
    const end = mix
      ? '有放回地独立抽取两次，两次均' + second + '的概率是多少？'
      : '随机抽取一' + obj[0] + '，求其' + second + '的概率。'
    return {
      ...base,
      stem:
        '共有 ' +
        all +
        ' ' +
        obj +
        '，有 ' +
        n +
        ' ' +
        obj[0] +
        first +
        '，其中 ' +
        parts[1] +
        '。从上述 ' +
        n +
        ' ' +
        obj +
        '中' +
        end,
      options:
        k === 2
          ? []
          : mix
            ? ['(' + a + ')²', a, frac(m, +all), '1 − ' + a]
            : options,
      answer:
        k === 2 ? (mix ? '(' + a + ')²' : a) : mix ? 'A' : 'ABCD'[(i + 1) % 4],
      solution:
        '已知范围内共有 ' +
        n +
        ' 个，满足要求的有 ' +
        m +
        ' 个，因此概率是 ' +
        m +
        '/' +
        n +
        ' = ' +
        a +
        '。' +
        (mix
          ? '独立重复两次，将该概率平方。'
          : '用 ' +
            all +
            ' 作分母会把未满足条件的对象算在内。' +
            (k === 0
              ? '另外两个干扰项分别是条件下的反面概率和条件本身的概率。'
              : '')),
      compare: '变化的是筛选条件和样本数量，关键仍是先确定分母。',
    }
  }
  if (k === 1) {
    const a = i + 2,
      b = 4,
      inter = a * b + (i % 2 ? 2 : 0)
    return {
      ...base,
      stem:
        '已知 P(A) = ' +
        a / 10 +
        '，P(B) = 0.4，P(A∩B) = ' +
        inter / 100 +
        '。' +
        (mix
          ? '判断 A 与 B 的对立事件是否独立。'
          : '判断 A 与 B 是否相互独立。'),
      options: ['相互独立', '不独立且不互斥', '互斥', '信息不足'],
      answer: i % 2 ? 'B' : 'A',
      solution:
        '概率之积为 ' +
        (a * b) / 100 +
        '，与交集概率' +
        (i % 2
          ? '不相等。交集概率大于零，所以也不互斥。'
          : '相等，因此独立。') +
        (mix
          ? '将 B 换为对立事件，独立性判断保持不变，交集概率为 ' +
            (a * 10 - inter) / 100 +
            '。'
          : ''),
      compare: '边缘概率变了，仍按定义比较两边。',
    }
  }
  if (k === 3) {
    const a = 20 + i * 5,
      b = 100 - a,
      d = i === 1 ? 8 : i + 1,
      t = a * d + b * 2
    return {
      ...base,
      stem:
        '甲、乙两条生产线分别承担 ' +
        a +
        '% 和 ' +
        b +
        '% 的产量。甲线次品率为 ' +
        d +
        '%，乙线为 2%。\n（1）随机抽一件产品，求它为次品的概率。\n（2）已知' +
        (mix ? '独立抽取的两件都是次品，求它们都' : '该产品是次品，求它') +
        '来自甲线的概率。'.trim(),
      answer:
        '（1）' +
        t / 100 +
        '%　（2）' +
        (mix ? '(' + frac(a * d, t) + ')²' : frac(a * d, t)),
      solution:
        '先分来源。甲线次品占全部的 ' +
        (a * d) / 100 +
        '%，乙线次品占 ' +
        (b * 2) / 100 +
        '%，相加得 ' +
        t / 100 +
        '%。\n再反推来源。甲线次品占全部次品的 ' +
        frac(a * d, t) +
        '。' +
        (mix ? '两次相互独立，结果取平方。' : ''),
      compare: '产量占比和次品率都有变化，先合计再反推的顺序不变。',
    }
  }
  const proof = [
    [
      '已知 A 与 B 独立，证明 A 与 B 的对立事件独立。',
      'P(A∩Bᶜ)=P(A)−P(A∩B)=P(A)[1−P(B)]=P(A)P(Bᶜ)。',
    ],
    [
      '证明 A 与 B 独立时，A、B 的对立事件也相互独立。',
      'P(Aᶜ∩Bᶜ)=1−P(A)−P(B)+P(A)P(B)=[1−P(A)][1−P(B)]。',
    ],
    [
      '设 A 与 B 独立且 P(A)>0，证明 P(B|A)=P(B)。',
      'P(B|A)=P(A∩B)/P(A)=P(A)P(B)/P(A)=P(B)。',
    ],
    [
      '若 A 与 B 互斥且均有正概率，证明两事件不独立。',
      '交集为空集，概率是 0，但 P(A)P(B)>0，不满足独立性定义。',
    ],
    [
      '若事件 A 与自身独立，证明其概率只能为 0 或 1。',
      'P(A)=P(A∩A)=P(A)²，因此 P(A)[1−P(A)]=0。',
    ],
    [
      '已知 P(A∪B)=P(A)+P(B)−P(A)P(B)，证明 A 与 B 独立。',
      '对照加法公式可得 P(A∩B)=P(A)P(B)，由定义即得。',
    ],
    [
      '若 A 与 B 独立且 0<P(B)<1，证明 P(A|B)=P(A|Bᶜ)。',
      '把两个条件概率分别写为交集概率与条件概率的比值。独立性给出 P(A∩B)=P(A)P(B)，相减得 P(A∩Bᶜ)=P(A)P(Bᶜ)，两边均等于 P(A)。',
    ],
  ]
  const [stem, solution] = proof[mix ? 6 : i]
  return {
    ...base,
    stem,
    solution,
    answer: '见下方证明',
    compare: '把结论改写成概率等式，再选择分解交集或使用加法公式。',
  }
}
const totals = [4, 2, 3, 2, 1]
export function variants(s) {
  const k = s.originals[0].kind
  return Array.from({ length: s.pref.count }, (_, i) =>
    sample(k, totals[k] + i, s.pref.mix && i === s.pref.count - 1),
  )
}
export function demo() {
  const c = emptyCourse('概率论与数理统计')
  c.demo = true
  c.papers = [2025, 2024, 2023].map((year, j) => ({
    id: uid(),
    label: year + ' 年期末试卷',
    files: [],
    qs: [],
  }))
  totals.forEach((n, k) => {
    for (let i = 0; i < n; i++) {
      const p = c.papers[i % 3]
      p.qs.push({ ...sample(k, i), ref: '第 ' + (p.qs.length + 1) + ' 题' })
    }
  })
  return c
}
