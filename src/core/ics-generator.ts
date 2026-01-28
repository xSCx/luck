/**
 * ICS 日历文件生成器
 * 将运势数据转换为 iCalendar 格式
 */

import * as fs from 'fs';
import * as path from 'path';
import {
  DailyFortune,
  FortuneCalculator,
  generateEventTitle,
  generateEventDescription
} from './fortune-calculator';
import { CalendarMetaConfig } from '../config/types';

// 默认日历元数据
const DEFAULT_CALENDAR_META: CalendarMetaConfig = {
  prodid: '-//YiWood//LuckCalendar//CN',
  timezone: 'Asia/Shanghai'
};

/**
 * 转义 ICS 特殊字符
 */
function escapeICS(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

/**
 * 将日期转换为 ICS 格式的全天事件日期
 */
function formatICSDate(dateStr: string): string {
  // dateStr 格式: "2026-01-01"
  return dateStr.replace(/-/g, '');
}

/**
 * 生成唯一的事件 UID
 */
function generateUID(date: string): string {
  return `${date.replace(/-/g, '')}@yiwood-luck-calendar`;
}

/**
 * 获取当前时间的 ICS 时间戳
 */
function getICSTimestamp(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const day = String(now.getUTCDate()).padStart(2, '0');
  const hour = String(now.getUTCHours()).padStart(2, '0');
  const minute = String(now.getUTCMinutes()).padStart(2, '0');
  const second = String(now.getUTCSeconds()).padStart(2, '0');
  return `${year}${month}${day}T${hour}${minute}${second}Z`;
}

/**
 * 根据分数获取颜色分类
 */
function getColorCategory(score: number, calculator?: FortuneCalculator): string {
  if (calculator) {
    return calculator.getFortuneLevel(score) + '日';
  }
  // 默认分类
  if (score >= 5) return '大吉日';
  if (score >= 4) return '吉日';
  if (score >= 3) return '平日';
  if (score >= 2) return '凶日';
  return '大凶日';
}

/**
 * 折叠长行（ICS 规范要求每行不超过 75 字符）
 */
function foldLine(line: string): string {
  const maxLength = 75;
  if (line.length <= maxLength) {
    return line;
  }

  const result: string[] = [];
  let remaining = line;

  // 第一行
  result.push(remaining.substring(0, maxLength));
  remaining = remaining.substring(maxLength);

  // 续行（以空格开头）
  while (remaining.length > 0) {
    const chunkLength = maxLength - 1; // 减去前导空格
    result.push(' ' + remaining.substring(0, chunkLength));
    remaining = remaining.substring(chunkLength);
  }

  return result.join('\r\n');
}

/**
 * 获取下一天的日期
 */
function getNextDate(dateStr: string): string {
  const date = new Date(dateStr);
  date.setDate(date.getDate() + 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * 生成单个日历事件
 */
function generateEvent(
  fortune: DailyFortune,
  timestamp: string,
  calculator: FortuneCalculator
): string {
  const dateStr = formatICSDate(fortune.date);
  const nextDate = getNextDate(fortune.date);
  const nextDateStr = formatICSDate(nextDate);

  const title = generateEventTitle(fortune, calculator);
  const description = generateEventDescription(fortune, calculator);
  const category = getColorCategory(fortune.totalScore, calculator);
  const level = calculator.getFortuneLevel(fortune.totalScore);

  const lines = [
    'BEGIN:VEVENT',
    `UID:${generateUID(fortune.date)}`,
    `DTSTAMP:${timestamp}`,
    `DTSTART;VALUE=DATE:${dateStr}`,
    `DTEND;VALUE=DATE:${nextDateStr}`,
    foldLine(`SUMMARY:${escapeICS(title)}`),
    foldLine(`DESCRIPTION:${escapeICS(description)}`),
    `CATEGORIES:${category}`,
    `TRANSP:TRANSPARENT`, // 不占用时间
    `X-FORTUNE-SCORE:${fortune.totalScore}`,
    `X-FORTUNE-LEVEL:${level}`,
    `X-LUNAR-DATE:${fortune.lunarInfo.lunarMonCN}${fortune.lunarInfo.lunarDayCN}`,
    `X-DAY-CYL:${fortune.dayCyl}`,
    'END:VEVENT'
  ];

  return lines.join('\r\n');
}

/**
 * 生成 ICS 文件头
 */
function generateICSHeader(calendarMeta?: CalendarMetaConfig): string[] {
  const meta = calendarMeta || DEFAULT_CALENDAR_META;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${meta.prodid}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:YiWood Luck Calendar',
    'X-WR-CALDESC:Personal Fortune Calendar',
    `X-WR-TIMEZONE:${meta.timezone}`
  ];
}

// ICS 文件尾
const ICS_FOOTER = 'END:VCALENDAR';

export interface ICSGeneratorOptions {
  calculator: FortuneCalculator;
  calendarMeta?: CalendarMetaConfig;
}

/**
 * 生成完整的 ICS 日历文件
 */
export function generateICS(
  fortunes: DailyFortune[],
  options: ICSGeneratorOptions
): string {
  const { calculator, calendarMeta } = options;
  const timestamp = getICSTimestamp();
  const events = fortunes.map(f => generateEvent(f, timestamp, calculator));

  return [
    ...generateICSHeader(calendarMeta),
    ...events,
    ICS_FOOTER
  ].join('\r\n');
}

/**
 * 将 ICS 内容写入文件
 */
export function writeICSFile(content: string, outputPath: string): void {
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(outputPath, content, 'utf-8');
}

/**
 * 生成按年份分割的 ICS 文件
 */
export function generateYearlyICS(
  fortunes: DailyFortune[],
  outputDir: string,
  options: ICSGeneratorOptions
): Map<number, string> {
  const byYear = new Map<number, DailyFortune[]>();

  // 按年份分组
  for (const fortune of fortunes) {
    const year = parseInt(fortune.date.substring(0, 4));
    if (!byYear.has(year)) {
      byYear.set(year, []);
    }
    byYear.get(year)!.push(fortune);
  }

  const files = new Map<number, string>();

  // 为每年生成文件
  for (const [year, yearFortunes] of byYear) {
    const content = generateICS(yearFortunes, options);
    const filePath = path.join(outputDir, `luck-calendar-${year}.ics`);
    writeICSFile(content, filePath);
    files.set(year, filePath);
  }

  return files;
}

/**
 * 生成按十年分割的 ICS 文件
 */
export function generateDecadeICS(
  fortunes: DailyFortune[],
  outputDir: string,
  options: ICSGeneratorOptions,
  decadeBoundaries: number[]
): Map<string, string> {
  const files = new Map<string, string>();

  for (let i = 0; i < decadeBoundaries.length; i++) {
    const startYear = decadeBoundaries[i];
    const endYear = i < decadeBoundaries.length - 1 ? decadeBoundaries[i + 1] : 2100;

    const decadeFortunes = fortunes.filter(f => {
      const year = parseInt(f.date.substring(0, 4));
      return year >= startYear && year < endYear;
    });

    if (decadeFortunes.length === 0) continue;

    const content = generateICS(decadeFortunes, options);
    const filePath = path.join(outputDir, `luck-calendar-${startYear}-${endYear - 1}.ics`);
    writeICSFile(content, filePath);
    files.set(`${startYear}-${endYear - 1}`, filePath);
  }

  return files;
}
