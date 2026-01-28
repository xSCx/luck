/**
 * 配置加载器
 * 负责加载和验证应用配置与规则配置
 */

import * as fs from 'fs';
import * as path from 'path';
import { AppConfig, RulesConfig, FullConfig } from './types';

const CONFIG_DIR = __dirname;
const DEFAULT_APP_CONFIG = 'app.config.json';

/**
 * 加载 JSON 配置文件
 */
function loadJsonFile<T>(filePath: string): T {
  if (!fs.existsSync(filePath)) {
    throw new Error(`配置文件不存在: ${filePath}`);
  }

  const content = fs.readFileSync(filePath, 'utf-8');
  try {
    return JSON.parse(content) as T;
  } catch (e) {
    throw new Error(`配置文件解析失败: ${filePath}, 错误: ${e}`);
  }
}

/**
 * 验证应用配置
 */
function validateAppConfig(config: AppConfig): void {
  if (!config.date_range?.start_date || !config.date_range?.end_date) {
    throw new Error('缺少必需的日期范围配置 (date_range.start_date, date_range.end_date)');
  }

  // 验证日期格式
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(config.date_range.start_date)) {
    throw new Error(`无效的开始日期格式: ${config.date_range.start_date}, 应为 YYYY-MM-DD`);
  }
  if (!dateRegex.test(config.date_range.end_date)) {
    throw new Error(`无效的结束日期格式: ${config.date_range.end_date}, 应为 YYYY-MM-DD`);
  }

  // 验证日期逻辑
  const start = new Date(config.date_range.start_date);
  const end = new Date(config.date_range.end_date);
  if (start >= end) {
    throw new Error('开始日期必须早于结束日期');
  }

  if (!config.rules_config) {
    throw new Error('缺少规则配置路径 (rules_config)');
  }
}

/**
 * 验证规则配置
 */
function validateRulesConfig(config: RulesConfig): void {
  if (!config.heavenly_stems) {
    throw new Error('缺少天干配置 (heavenly_stems)');
  }
  if (!config.earthly_branches) {
    throw new Error('缺少地支配置 (earthly_branches)');
  }

  // 验证天干完整性
  const requiredStems = ['jia', 'yi', 'bing', 'ding', 'wu', 'ji', 'geng', 'xin', 'ren', 'gui'];
  for (const stem of requiredStems) {
    if (!config.heavenly_stems[stem]) {
      throw new Error(`缺少天干配置: ${stem}`);
    }
  }

  // 验证地支完整性
  const requiredBranches = ['zi', 'chou', 'yin', 'mao', 'chen', 'si', 'wu', 'wei', 'shen', 'you', 'xu', 'hai'];
  for (const branch of requiredBranches) {
    if (!config.earthly_branches[branch]) {
      throw new Error(`缺少地支配置: ${branch}`);
    }
  }

  // 验证评分范围
  if (!config.scoring?.score_range) {
    throw new Error('缺少评分范围配置 (scoring.score_range)');
  }

  // 验证运势等级
  if (!config.scoring?.fortune_levels || config.scoring.fortune_levels.length === 0) {
    throw new Error('缺少运势等级配置 (scoring.fortune_levels)');
  }
}

/**
 * 加载应用配置
 */
export function loadAppConfig(configPath?: string): AppConfig {
  const filePath = configPath || path.join(CONFIG_DIR, DEFAULT_APP_CONFIG);
  const config = loadJsonFile<AppConfig>(filePath);
  validateAppConfig(config);
  return config;
}

/**
 * 加载规则配置
 */
export function loadRulesConfig(rulesPath: string, basePath?: string): RulesConfig {
  // 如果是相对路径，则相对于 basePath 解析
  let filePath = rulesPath;
  if (!path.isAbsolute(rulesPath)) {
    filePath = path.join(basePath || CONFIG_DIR, rulesPath);
  }

  const config = loadJsonFile<RulesConfig>(filePath);
  validateRulesConfig(config);
  return config;
}

/**
 * 加载完整配置
 */
export function loadFullConfig(appConfigPath?: string): FullConfig {
  const appConfig = loadAppConfig(appConfigPath);

  // 解析规则配置路径
  const appConfigDir = appConfigPath
    ? path.dirname(appConfigPath)
    : CONFIG_DIR;

  const rulesConfig = loadRulesConfig(appConfig.rules_config, appConfigDir);

  return {
    app: appConfig,
    rules: rulesConfig
  };
}

/**
 * 获取默认配置路径
 */
export function getDefaultConfigPath(): string {
  return path.join(CONFIG_DIR, DEFAULT_APP_CONFIG);
}

/**
 * 检查配置文件是否存在
 */
export function configExists(configPath?: string): boolean {
  const filePath = configPath || path.join(CONFIG_DIR, DEFAULT_APP_CONFIG);
  return fs.existsSync(filePath);
}
