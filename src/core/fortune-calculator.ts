/**
 * 运势计算器
 * 根据日期的干支信息和配置规则计算每日运势
 */

import { parseDayCyl, getStemElement } from '../utils/ganzhi';
import { RulesConfig, EarthlyBranch, HeavenlyStem, Scenario, FortuneLevel } from '../config/types';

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
  icon?: string;
  rating: 'good' | 'neutral' | 'bad';
  advice: string;
}

export interface LunarInfo {
  lunarYear: number;
  lunarMon: number;
  lunarDay: number;
  lunarMonCN: string;
  lunarDayCN: string;
  zodiac: string;
}

/**
 * 运势计算器类
 * 使用配置驱动的方式计算每日运势
 */
export class FortuneCalculator {
  private rules: RulesConfig;
  private earthlyBranches: Record<string, EarthlyBranch>;
  private heavenlyStems: Record<string, HeavenlyStem>;
  private scenarios: Record<string, Scenario>;
  private fortuneLevels: FortuneLevel[];
  private scoreRange: { min: number; max: number };

  constructor(rules: RulesConfig) {
    this.rules = rules;
    this.earthlyBranches = rules.earthly_branches;
    this.heavenlyStems = rules.heavenly_stems;
    this.scenarios = rules.scenarios;
    this.fortuneLevels = rules.scoring.fortune_levels;
    this.scoreRange = rules.scoring.score_range;
  }

  /**
   * 计算单日运势
   */
  calculateDailyFortune(date: string, dayCyl: string, lunarInfo: LunarInfo): DailyFortune {
    const parsed = parseDayCyl(dayCyl);

    if (!parsed) {
      throw new Error(`无法解析日柱: ${dayCyl}`);
    }

    const { stem: stemKey, branch: branchKey } = parsed;

    // 获取地支信息
    const branchInfo = this.earthlyBranches[branchKey];
    if (!branchInfo) {
      throw new Error(`未找到地支配置: ${branchKey}`);
    }

    // 获取天干信息
    const stemInfo = this.heavenlyStems[stemKey];
    if (!stemInfo) {
      throw new Error(`未找到天干配置: ${stemKey}`);
    }

    // 计算分数
    const baseScore = branchInfo.score;
    const stemDelta = stemInfo.score_delta;
    const totalScore = Math.max(
      this.scoreRange.min,
      Math.min(this.scoreRange.max, baseScore + stemDelta)
    );

    // 生成天干警告
    const stemWarning = this.getStemWarning(stemKey, totalScore);

    // 计算场景建议
    const scenarioAdvices = this.calculateScenarioAdvices(branchKey, stemWarning, totalScore);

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
   * 获取天干警告
   */
  private getStemWarning(stemKey: string, totalScore: number): string | undefined {
    if (!this.rules.stem_warnings?.enabled) {
      return undefined;
    }

    const threshold = this.rules.stem_warnings.threshold;
    if (totalScore >= threshold) {
      return undefined;
    }

    const stemElement = getStemElement(stemKey);

    for (const rule of this.rules.stem_warnings.rules) {
      if (rule.condition.elements.includes(stemElement)) {
        return rule.warning;
      }
    }

    return undefined;
  }

  /**
   * 计算场景建议
   */
  private calculateScenarioAdvices(
    branchKey: string,
    stemWarning: string | undefined,
    totalScore: number
  ): ScenarioAdvice[] {
    const advices: ScenarioAdvice[] = [];

    for (const [, scenario] of Object.entries(this.scenarios)) {
      let rating: 'good' | 'neutral' | 'bad';
      let advice: string;

      if (scenario.good_days.includes(branchKey)) {
        rating = 'good';
        advice = scenario.advice.good;
      } else if (scenario.bad_days.includes(branchKey)) {
        rating = 'bad';
        // 添加天干警告前缀（如果适用）
        advice = stemWarning && totalScore < 2
          ? stemWarning + scenario.advice.bad
          : scenario.advice.bad;
      } else {
        rating = 'neutral';
        advice = scenario.advice.neutral;
      }

      advices.push({
        name: scenario.name,
        icon: scenario.icon,
        rating,
        advice
      });
    }

    return advices;
  }

  /**
   * 获取运势等级描述
   */
  getFortuneLevel(score: number): string {
    // 按 min_score 降序查找第一个匹配的等级
    for (const level of this.fortuneLevels) {
      if (score >= level.min_score) {
        return level.label;
      }
    }
    return this.fortuneLevels[this.fortuneLevels.length - 1]?.label || '未知';
  }

  /**
   * 获取运势等级颜色
   */
  getFortuneLevelColor(score: number): string | undefined {
    for (const level of this.fortuneLevels) {
      if (score >= level.min_score) {
        return level.color;
      }
    }
    return undefined;
  }

  /**
   * 获取规则配置
   */
  getRules(): RulesConfig {
    return this.rules;
  }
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
 * 生成日历事件描述 (简化版，兼容 iPhone)
 */
export function generateEventDescription(fortune: DailyFortune, calculator: FortuneCalculator): string {
  const lines: string[] = [];

  // 基本信息
  lines.push(`日期: ${fortune.lunarInfo.lunarMonCN}${fortune.lunarInfo.lunarDayCN} ${fortune.dayCyl}日`);
  lines.push(`运势: ${fortune.totalScore}分 (${calculator.getFortuneLevel(fortune.totalScore)})`);
  lines.push(`风险: ${fortune.riskLevel}`);
  lines.push('');
  lines.push(fortune.description);

  if (fortune.specialWarning) {
    lines.push('');
    lines.push(`警告: ${fortune.specialWarning}`);
  }

  lines.push('');
  lines.push('--- 场景建议 ---');

  // 场景建议
  for (const scenario of fortune.scenarios) {
    const mark = scenario.rating === 'good' ? '[+]' : scenario.rating === 'bad' ? '[-]' : '[=]';
    lines.push(`${mark} ${scenario.name}: ${scenario.advice}`);
  }

  return lines.join('\n');
}

/**
 * 生成简短的日历事件标题
 */
export function generateEventTitle(fortune: DailyFortune, calculator: FortuneCalculator): string {
  const level = calculator.getFortuneLevel(fortune.totalScore);
  return `${fortune.dailyTag} ${level}`;
}

// ============ 兼容旧 API (逐步废弃) ============

// 默认规则配置（用于向后兼容）
let defaultCalculator: FortuneCalculator | null = null;

/**
 * 设置默认规则配置
 */
export function setDefaultRules(rules: RulesConfig): void {
  defaultCalculator = new FortuneCalculator(rules);
}

/**
 * 获取默认计算器
 */
export function getDefaultCalculator(): FortuneCalculator | null {
  return defaultCalculator;
}

/**
 * 计算单日运势 (兼容旧 API)
 * @deprecated 请使用 FortuneCalculator 类
 */
export function calculateDailyFortune(
  date: string,
  dayCyl: string,
  lunarInfo: LunarInfo
): DailyFortune {
  if (!defaultCalculator) {
    throw new Error('未设置默认规则配置，请先调用 setDefaultRules()');
  }
  return defaultCalculator.calculateDailyFortune(date, dayCyl, lunarInfo);
}

/**
 * 获取运势等级描述 (兼容旧 API)
 * @deprecated 请使用 FortuneCalculator.getFortuneLevel()
 */
export function getFortuneLevel(score: number): string {
  if (!defaultCalculator) {
    // 使用默认值
    if (score >= 5) return '大吉';
    if (score >= 4) return '吉';
    if (score >= 3) return '平';
    if (score >= 2) return '凶';
    if (score >= 1) return '大凶';
    return '极凶';
  }
  return defaultCalculator.getFortuneLevel(score);
}
