/**
 * 天干地支工具函数
 * 将中文干支转换为配置文件中使用的拼音键名
 */

// 天干映射表 (中文 -> 拼音 key)
export const HEAVENLY_STEMS_MAP: Record<string, string> = {
  '甲': 'jia',
  '乙': 'yi',
  '丙': 'bing',
  '丁': 'ding',
  '戊': 'wu',
  '己': 'ji',
  '庚': 'geng',
  '辛': 'xin',
  '壬': 'ren',
  '癸': 'gui'
};

// 地支映射表 (中文 -> 拼音 key)
export const EARTHLY_BRANCHES_MAP: Record<string, string> = {
  '子': 'zi',
  '丑': 'chou',
  '寅': 'yin',
  '卯': 'mao',
  '辰': 'chen',
  '巳': 'si',
  '午': 'wu',
  '未': 'wei',
  '申': 'shen',
  '酉': 'you',
  '戌': 'xu',
  '亥': 'hai'
};

// 天干五行属性
export const STEM_ELEMENTS: Record<string, string> = {
  'jia': '木', 'yi': '木',
  'bing': '火', 'ding': '火',
  'wu': '土', 'ji': '土',
  'geng': '金', 'xin': '金',
  'ren': '水', 'gui': '水'
};

/**
 * 解析日柱（天干地支组合）
 * @param dayCyl 日柱，如 "己酉"
 * @returns 天干和地支的拼音 key
 */
export function parseDayCyl(dayCyl: string): { stem: string; branch: string } | null {
  if (!dayCyl || dayCyl.length !== 2) {
    return null;
  }

  const stemChar = dayCyl[0];
  const branchChar = dayCyl[1];

  const stem = HEAVENLY_STEMS_MAP[stemChar];
  const branch = EARTHLY_BRANCHES_MAP[branchChar];

  if (!stem || !branch) {
    return null;
  }

  return { stem, branch };
}

/**
 * 获取天干的五行属性
 */
export function getStemElement(stemKey: string): string {
  return STEM_ELEMENTS[stemKey] || '未知';
}

/**
 * 判断天干是否为土（财星，对乙木不利）
 */
export function isStemEarth(stemKey: string): boolean {
  return stemKey === 'wu' || stemKey === 'ji';
}

/**
 * 判断天干是否为金（官杀，对乙木不利）
 */
export function isStemMetal(stemKey: string): boolean {
  return stemKey === 'geng' || stemKey === 'xin';
}

/**
 * 判断天干是否为水（印星，对乙木有利）
 */
export function isStemWater(stemKey: string): boolean {
  return stemKey === 'ren' || stemKey === 'gui';
}

/**
 * 判断天干是否为木（比劫，对乙木有利）
 */
export function isStemWood(stemKey: string): boolean {
  return stemKey === 'jia' || stemKey === 'yi';
}
