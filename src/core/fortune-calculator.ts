/**
 * 运势计算器
 * 根据日期的干支信息和配置规则计算每日运势
 */

import { parseDayCyl, isStemEarth, isStemMetal, STEM_ELEMENTS } from '../utils/ganzhi';
import config from '../config/YiWood_Master_Config_CN.json';

export interface DailyFortune {
  date: string;
  dayCyl: string;           // 日柱，如 "己酉"
  stemKey: string;          // 天干拼音 key
  branchKey: string;        // 地支拼音 key
  baseScore: number;        // 地支基础分数 (0-5)
  stemDelta: number;        // 天干修正分数
  totalScore: number;       // 总分
  dailyTag: string;         // 每日标签
  description: string;      // 运势描述
  riskLevel: string;        // 风险等级
  specialWarning?: string;  // 特殊警告
  stemWarning?: string;     // 天干警告
  scenarios: ScenarioAdvice[];
  lunarInfo: {
    lunarYear: number;
    lunarMon: number;
    lunarDay: number;
    lunarMonCN: string;
    lunarDayCN: string;
    zodiac: string;
  };
}

export interface ScenarioAdvice {
  name: string;
  rating: 'good' | 'neutral' | 'bad';
  advice: string;
}

const earthlyBranches = config.earthly_branches_dict as Record<string, {
  name_cn: string;
  score: number;
  daily_tag: string;
  desc: string;
  risk_level: string;
  special_warning?: string;
}>;

const heavenlyStems = config.heavenly_stems as Record<string, {
  name_cn: string;
  element: string;
  score_delta: number;
  desc: string;
}>;

const scenarios = config.scenarios as Record<string, {
  activity_name: string;
  logic_type: string;
  advice: { good: string; neutral: string; bad: string };
  good_days: string[];
  bad_days: string[];
}>;

/**
 * 计算单日运势
 */
export function calculateDailyFortune(
  date: string,
  dayCyl: string,
  lunarInfo: {
    lunarYear: number;
    lunarMon: number;
    lunarDay: number;
    lunarMonCN: string;
    lunarDayCN: string;
    zodiac: string;
  }
): DailyFortune {
  const parsed = parseDayCyl(dayCyl);

  if (!parsed) {
    throw new Error(`无法解析日柱: ${dayCyl}`);
  }

  const { stem: stemKey, branch: branchKey } = parsed;

  // 获取地支信息
  const branchInfo = earthlyBranches[branchKey];
  if (!branchInfo) {
    throw new Error(`未找到地支配置: ${branchKey}`);
  }

  // 获取天干信息
  const stemInfo = heavenlyStems[stemKey];
  if (!stemInfo) {
    throw new Error(`未找到天干配置: ${stemKey}`);
  }

  // 计算分数
  const baseScore = branchInfo.score;
  const stemDelta = stemInfo.score_delta;
  const totalScore = Math.max(-2, Math.min(7, baseScore + stemDelta)); // 限制范围

  // 生成天干警告
  let stemWarning: string | undefined;
  if (totalScore < 2 && isStemEarth(stemKey)) {
    stemWarning = '天干透出破财星，';
  } else if (totalScore < 2 && isStemMetal(stemKey)) {
    stemWarning = '天干透出克星，';
  }

  // 计算场景建议
  const scenarioAdvices: ScenarioAdvice[] = [];
  for (const [key, scenario] of Object.entries(scenarios)) {
    let rating: 'good' | 'neutral' | 'bad';
    let advice: string;

    if (scenario.good_days.includes(branchKey)) {
      rating = 'good';
      advice = scenario.advice.good;
    } else if (scenario.bad_days.includes(branchKey)) {
      rating = 'bad';
      // 添加天干警告前缀（如果适用）
      advice = stemWarning && totalScore < 2 ? stemWarning + scenario.advice.bad : scenario.advice.bad;
    } else {
      rating = 'neutral';
      advice = scenario.advice.neutral;
    }

    scenarioAdvices.push({
      name: scenario.activity_name,
      rating,
      advice
    });
  }

  return {
    date,
    dayCyl,
    stemKey,
    branchKey,
    baseScore,
    stemDelta,
    totalScore,
    dailyTag: branchInfo.daily_tag,
    description: branchInfo.desc,
    riskLevel: branchInfo.risk_level,
    specialWarning: branchInfo.special_warning,
    stemWarning,
    scenarios: scenarioAdvices,
    lunarInfo
  };
}

/**
 * 获取运势等级描述
 */
export function getFortuneLevel(score: number): string {
  if (score >= 5) return '大吉';
  if (score >= 4) return '吉';
  if (score >= 3) return '平';
  if (score >= 2) return '凶';
  if (score >= 1) return '大凶';
  return '极凶';
}

/**
 * 获取运势星级 (用于显示)
 */
export function getFortuneStars(score: number): string {
  const normalizedScore = Math.max(0, Math.min(5, score));
  const fullStars = Math.floor(normalizedScore);
  const emptyStars = 5 - fullStars;
  return '★'.repeat(fullStars) + '☆'.repeat(emptyStars);
}

/**
 * 生成日历事件描述
 */
export function generateEventDescription(fortune: DailyFortune): string {
  const lines: string[] = [];

  // 基本信息
  lines.push(`📅 农历: ${fortune.lunarInfo.lunarMonCN}${fortune.lunarInfo.lunarDayCN}`);
  lines.push(`🐾 生肖: ${fortune.lunarInfo.zodiac}年`);
  lines.push(`📿 干支: ${fortune.dayCyl}日`);
  lines.push('');

  // 运势评分
  lines.push(`⭐ 运势: ${getFortuneStars(fortune.totalScore)} (${fortune.totalScore}分)`);
  lines.push(`📊 等级: ${getFortuneLevel(fortune.totalScore)}`);
  lines.push(`⚠️ 风险: ${fortune.riskLevel}`);
  lines.push('');

  // 每日解读
  lines.push(`💡 ${fortune.description}`);

  if (fortune.specialWarning) {
    lines.push('');
    lines.push(`🚨 警告: ${fortune.specialWarning}`);
  }

  if (fortune.stemWarning) {
    lines.push(`⚡ ${fortune.stemWarning.replace('，', '')}`);
  }

  lines.push('');
  lines.push('━━━ 场景建议 ━━━');

  // 场景建议
  for (const scenario of fortune.scenarios) {
    const emoji = scenario.rating === 'good' ? '✅' : scenario.rating === 'bad' ? '❌' : '⚪';
    lines.push('');
    lines.push(`${emoji} ${scenario.name}`);
    lines.push(`   ${scenario.advice}`);
  }

  return lines.join('\n');
}

/**
 * 生成简短的日历事件标题
 */
export function generateEventTitle(fortune: DailyFortune): string {
  const level = getFortuneLevel(fortune.totalScore);
  return `${fortune.dailyTag} ${level}`;
}
