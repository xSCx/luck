/**
 * 配置类型定义
 */

// ============ 应用配置 ============

export interface AppConfig {
  version: string;
  name: string;
  date_range: DateRangeConfig;
  output: OutputConfig;
  calendar_meta: CalendarMetaConfig;
  rules_config: string;
}

export interface DateRangeConfig {
  start_date: string;  // YYYY-MM-DD
  end_date: string;    // YYYY-MM-DD
}

export interface OutputConfig {
  directory: string;
  file_prefix: string;
  generate_full: boolean;
  generate_yearly: boolean;
  generate_decades: boolean;
  decade_boundaries: number[];
}

export interface CalendarMetaConfig {
  prodid: string;
  timezone: string;
}

// ============ 规则配置 ============

export interface RulesConfig {
  version: string;
  name: string;
  description: string;
  user_meta: UserMeta;
  scoring: ScoringConfig;
  stem_warnings: StemWarningsConfig;
  heavenly_stems: Record<string, HeavenlyStem>;
  earthly_branches: Record<string, EarthlyBranch>;
  scenarios: Record<string, Scenario>;
}

export interface UserMeta {
  name: string;
  birth_info: string;
  day_master: {
    element: string;
    stem: string;
    strength: string;
  };
  favorable: string[];
  unfavorable: string[];
  warnings: string[];
}

export interface ScoringConfig {
  score_range: {
    min: number;
    max: number;
  };
  fortune_levels: FortuneLevel[];
}

export interface FortuneLevel {
  min_score: number;
  label: string;
  color?: string;
}

export interface StemWarningsConfig {
  enabled: boolean;
  threshold: number;
  rules: StemWarningRule[];
}

export interface StemWarningRule {
  condition: {
    elements: string[];
  };
  warning: string;
}

export interface HeavenlyStem {
  name_cn: string;
  element: string;
  score_delta: number;
  desc: string;
}

export interface EarthlyBranch {
  name_cn: string;
  element: string;
  score: number;
  daily_tag: string;
  desc: string;
  risk_level: string;
  special_warning?: string;
}

export interface Scenario {
  name: string;
  icon?: string;
  logic: string;
  good_days: string[];
  bad_days: string[];
  advice: {
    good: string;
    neutral: string;
    bad: string;
  };
}

// ============ 完整配置 ============

export interface FullConfig {
  app: AppConfig;
  rules: RulesConfig;
}
