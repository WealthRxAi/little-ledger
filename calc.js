// Little Ledger calculation engine. Pure functions, no page code, so every number can be tested.
// Tax rules are for tax year 2026 (returns filed in early 2027), from IRS Rev. Proc. 2025-32 and the
// One Big Beautiful Bill Act. Each result says what it assumed.
(function (root) {
  const TY = 2026;
  const STD = { mfj: 32200, single: 16100, hoh: 24150 };
  const BRACKETS = {
    single: [[12400, .10], [50400, .12], [105700, .22], [201775, .24], [256225, .32], [640600, .35], [Infinity, .37]],
    mfj: [[24800, .10], [100800, .12], [211400, .22], [403550, .24], [512450, .32], [768700, .35], [Infinity, .37]],
    hoh: [[17700, .10], [67450, .12], [105700, .22], [201750, .24], [256200, .32], [640600, .35], [Infinity, .37]]
  };
  const CTC = { perChild: 2200, refundable: 1700, phaseStart: { mfj: 400000, single: 200000, hoh: 200000 }, earnedFloor: 2500, refundRate: .15 };
  const CDCC = { limitOne: 3000, limitTwo: 6000 };
  const FSA_MAX = 7500;
  const FICA = .0765;
  const SOURCES = {
    brackets: 'https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2026-including-amendments-from-the-one-big-beautiful-bill',
    ctc: 'https://www.irs.gov/credits-deductions/individuals/child-tax-credit',
    cdcc: 'https://www.irs.gov/credits-deductions/individuals/child-and-dependent-care-credit-information',
    fsa: 'https://www.irs.gov/publications/p503'
  };
  const n = v => { v = Number(v); return isFinite(v) ? v : 0 };
  const pos = v => Math.max(0, n(v));
  const st = s => (s === 'mfj' || s === 'hoh') ? s : 'single';

  function fedTax(taxable, status) {
    let t = 0, prev = 0, x = pos(taxable);
    for (const [top, r] of BRACKETS[st(status)]) { if (x <= prev) break; t += (Math.min(x, top) - prev) * r; prev = top }
    return t;
  }
  function taxOnAgi(agi, status) { return fedTax(pos(agi) - STD[st(status)], status) }
  function marginal(agi, status) {
    const x = pos(agi) - STD[st(status)]; if (x <= 0) return 0;
    for (const [top, r] of BRACKETS[st(status)]) if (x <= top) return r;
    return .37;
  }
  // 2026 child and dependent care credit rate: 50% at AGI up to $15,000, down 1 point per $2,000 (or part) to 35%;
  // above $75,000 ($150,000 joint) down 1 point per $2,000 ($4,000 joint) (or part) to a 20% floor.
  function cdccRate(agi, status) {
    agi = pos(agi); let r = 50;
    if (agi > 15000) r = Math.max(35, 50 - Math.ceil((agi - 15000) / 2000));
    const t2 = st(status) === 'mfj' ? 150000 : 75000, step = st(status) === 'mfj' ? 4000 : 2000;
    if (agi > t2) r = Math.max(20, 35 - Math.ceil((agi - t2) / step));
    return r / 100;
  }
  function ctcPhaseReduction(agi, status) {
    const over = pos(agi) - CTC.phaseStart[st(status)];
    return over > 0 ? Math.ceil(over / 1000) * 50 : 0;
  }

  // Child Tax Credit and its refundable part, after any child care credit has used up tax first.
  function childTaxCredit(o) {
    const status = st(o.status), kids = Math.max(0, Math.floor(n(o.kids))), agi = pos(o.agi), earned = o.earned == null ? agi : pos(o.earned);
    const tax = taxOnAgi(agi, status);
    const taxLeft = Math.max(0, tax - pos(o.otherCredits));
    const full = kids * CTC.perChild;
    const allowed = Math.max(0, full - ctcPhaseReduction(agi, status));
    const nonref = Math.min(allowed, taxLeft);
    const unused = allowed - nonref;
    const refundCap = kids * CTC.refundable;
    const byEarnings = Math.max(0, (earned - CTC.earnedFloor) * CTC.refundRate);
    const refund = Math.min(unused, refundCap, byEarnings);
    return { year: TY, status, kids, tax, full, allowed, phaseReduction: full - allowed, nonref, refund, total: nonref + refund,
      lost: allowed - nonref - refund, note: 'Uses the ' + TY + ' standard deduction and no other credits except the child care credit. Families with 3 or more children may get more refund through the Social Security tax method on Schedule 8812.' };
  }

  // Dependent care FSA vs the child and dependent care credit.
  function childCare(o) {
    const status = st(o.status), agi = pos(o.agi), cost = pos(o.cost), kids = Math.max(1, Math.floor(n(o.kids) || 1));
    const stateRate = Math.min(.15, pos(o.stateRate));
    const limit = kids >= 2 ? CDCC.limitTwo : CDCC.limitOne;
    const tax = taxOnAgi(agi, status);
    const rate = cdccRate(agi, status);
    // Option A: credit only
    const aExp = Math.min(cost, limit);
    const aCredit = Math.min(aExp * rate, tax);
    // Option B: FSA up to the limit; the credit's expense limit drops dollar for dollar by FSA money
    const x = o.fsa ? Math.min(cost, FSA_MAX) : 0;
    const fedSave = tax - taxOnAgi(agi - x, status);
    const bSave = fedSave + x * FICA + x * stateRate;
    const bExp = Math.max(0, Math.min(cost - x, limit - x));
    const bCredit = Math.min(bExp * cdccRate(agi - x, status), taxOnAgi(agi - x, status));
    const a = { label: 'Child care credit only', save: aCredit, expense: aExp, capped: aCredit < aExp * rate };
    const b = o.fsa ? { label: 'Dependent care FSA', save: bSave + bCredit, fsaAmount: x, stateRate } : null;
    const best = b && b.save > a.save ? b : a;
    return { year: TY, status, rate, limit, tax, credit: a, fsa: b, best, other: best === a ? b : a, diff: b ? Math.abs(b.save - a.save) : 0 };
  }

  function lifeInsurance(o) {
    const years = Math.max(0, n(o.years)), income = pos(o.income), pct = o.replacePct == null ? .8 : Math.min(1, pos(o.replacePct));
    const replace = income * pct * years;
    const debts = pos(o.debts), college = pos(o.college) * Math.max(0, Math.floor(n(o.kids) || 1));
    const final = pos(o.finalCosts == null ? 15000 : o.finalCosts);
    const need = replace + debts + college + final;
    const have = pos(o.savings) + pos(o.existing);
    const gap = Math.max(0, need - have);
    const term = years <= 10 ? 10 : years <= 15 ? 15 : years <= 20 ? 20 : years <= 25 ? 25 : 30;
    return { replace, debts, college, final, need, have, gap, term, rounded: Math.ceil(gap / 50000) * 50000 };
  }

  function emergencyFund(o) {
    const monthly = pos(o.monthly), have = pos(o.savings), save = pos(o.monthlySave);
    const t3 = monthly * 3, t6 = monthly * 6;
    const m = t => have >= t ? 0 : (save > 0 ? Math.ceil((t - have) / save) : null);
    return { t3, t6, have, to3: m(t3), to6: m(t6), short3: Math.max(0, t3 - have), short6: Math.max(0, t6 - have) };
  }

  function leaveBudget(o) {
    const weeks = pos(o.weeks), months = weeks * 12 / 52;
    const bills = pos(o.bills), baby = pos(o.baby), normal = pos(o.takeHome), leave = pos(o.leaveIncome), careAfter = pos(o.careAfter);
    const monthlyGapOnLeave = Math.max(0, bills + baby - leave);
    const gap = monthlyGapOnLeave * months;
    const after = normal - bills - baby - careAfter;
    const savings = pos(o.savings);
    return { months, careAfter, monthlyGapOnLeave, gap, after, covered: savings >= gap, short: Math.max(0, gap - savings), leftAfter: savings - gap };
  }

  function planCompare(plans) {
    const out = plans.map(p => {
      const prem = pos(p.premium) * 12, ded = pos(p.deductible), oop = Math.max(pos(p.oop), ded);
      return { name: p.name, prem, low: prem, typical: prem + ded, worst: prem + oop, network: p.network !== 'no' };
    });
    const ok = out.filter(p => p.network);
    const pool = ok.length ? ok : out;
    const best = pool.slice().sort((a, b) => a.typical - b.typical || a.worst - b.worst)[0];
    return { plans: out, best };
  }

  function fv(start, monthly, rate, months) {
    const i = rate / 12; let v = pos(start);
    for (let k = 0; k < months; k++) v = v * (1 + i) + pos(monthly);
    return v;
  }
  function savingsGoal(o) {
    const months = Math.max(1, Math.round((18 - Math.min(17.9, pos(o.age))) * 12)), r = pos(o.rate), i = r / 12;
    const grow = pos(o.start) * Math.pow(1 + i, months);
    const target = pos(o.target);
    const monthly = target <= grow ? 0 : (i === 0 ? (target - grow) / months : (target - grow) * i / (Math.pow(1 + i, months) - 1));
    return { months, monthly, putIn: pos(o.start) + monthly * months, grow, target };
  }

  root.LLCalc = { TY, STD, BRACKETS, CTC, CDCC, FSA_MAX, FICA, SOURCES, fedTax, taxOnAgi, marginal, cdccRate, ctcPhaseReduction,
    childTaxCredit, childCare, lifeInsurance, emergencyFund, leaveBudget, planCompare, fv, savingsGoal };
})(typeof window !== 'undefined' ? window : globalThis);
