/**
 * 乙木命主私人订制黄历 - 主入口
 * 生成 2026-2100 年的幸运日历 ICS 文件
 */

import { getLunarDate } from 'chinese-days';
import { calculateDailyFortune, DailyFortune } from './core/fortune-calculator';
import { generateICS, writeICSFile, generateYearlyICS } from './core/ics-generator';
import * as path from 'path';

// 配置
const START_DATE = '2026-01-01';
const END_DATE = '2100-01-01';
const OUTPUT_DIR = path.join(__dirname, '..', 'output');
const FULL_CALENDAR_FILE = 'luck-calendar-full.ics';

/**
 * 生成日期范围内的所有日期
 */
function* dateRange(start: string, end: string): Generator<string> {
  const startDate = new Date(start);
  const endDate = new Date(end);

  const current = new Date(startDate);
  while (current < endDate) {
    const year = current.getFullYear();
    const month = String(current.getMonth() + 1).padStart(2, '0');
    const day = String(current.getDate()).padStart(2, '0');
    yield `${year}-${month}-${day}`;
    current.setDate(current.getDate() + 1);
  }
}

/**
 * 计算总天数
 */
function getTotalDays(start: string, end: string): number {
  const startDate = new Date(start);
  const endDate = new Date(end);
  return Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * 主函数
 */
async function main() {
  console.log('═══════════════════════════════════════════════════════');
  console.log('         乙木命主 · 私人订制黄历生成器');
  console.log('═══════════════════════════════════════════════════════');
  console.log();
  console.log(`📅 日期范围: ${START_DATE} ~ ${END_DATE}`);

  const totalDays = getTotalDays(START_DATE, END_DATE);
  console.log(`📊 总天数: ${totalDays.toLocaleString()} 天`);
  console.log();
  console.log('🔄 开始生成运势数据...');
  console.log();

  const fortunes: DailyFortune[] = [];
  let processed = 0;
  let lastPercent = 0;

  const startTime = Date.now();

  for (const dateStr of dateRange(START_DATE, END_DATE)) {
    try {
      // 获取农历信息
      const lunarInfo = getLunarDate(dateStr);

      // 计算运势
      const fortune = calculateDailyFortune(dateStr, lunarInfo.dayCyl, {
        lunarYear: lunarInfo.lunarYear,
        lunarMon: lunarInfo.lunarMon,
        lunarDay: lunarInfo.lunarDay,
        lunarMonCN: lunarInfo.lunarMonCN,
        lunarDayCN: lunarInfo.lunarDayCN,
        zodiac: lunarInfo.zodiac
      });

      fortunes.push(fortune);
    } catch (error) {
      console.error(`❌ 处理日期 ${dateStr} 时出错:`, error);
    }

    processed++;
    const percent = Math.floor((processed / totalDays) * 100);
    if (percent > lastPercent && percent % 5 === 0) {
      process.stdout.write(`\r   进度: ${percent}% (${processed.toLocaleString()}/${totalDays.toLocaleString()})`);
      lastPercent = percent;
    }
  }

  const processTime = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log(`\r   进度: 100% (${processed.toLocaleString()}/${totalDays.toLocaleString()})`);
  console.log();
  console.log(`✅ 运势数据生成完成! 用时: ${processTime}s`);
  console.log();

  // 统计数据
  const scoreDistribution = new Map<number, number>();
  for (const f of fortunes) {
    const score = f.totalScore;
    scoreDistribution.set(score, (scoreDistribution.get(score) || 0) + 1);
  }

  console.log('📊 运势分布统计:');
  const sortedScores = [...scoreDistribution.entries()].sort((a, b) => b[0] - a[0]);
  for (const [score, count] of sortedScores) {
    const percent = ((count / fortunes.length) * 100).toFixed(1);
    const bar = '█'.repeat(Math.ceil(parseFloat(percent) / 2));
    console.log(`   ${score >= 0 ? ' ' : ''}${score}分: ${count.toString().padStart(6)} 天 (${percent.padStart(5)}%) ${bar}`);
  }
  console.log();

  // 生成完整 ICS 文件
  console.log('📝 生成 ICS 日历文件...');

  const fullIcsContent = generateICS(fortunes);
  const fullIcsPath = path.join(OUTPUT_DIR, FULL_CALENDAR_FILE);
  writeICSFile(fullIcsContent, fullIcsPath);
  console.log(`   ✅ 完整日历: ${fullIcsPath}`);

  // 生成按年份分割的文件
  console.log('   📁 生成年度文件...');
  const yearlyFiles = generateYearlyICS(fortunes, OUTPUT_DIR);
  for (const [year, filePath] of yearlyFiles) {
    console.log(`      - ${year}: ${path.basename(filePath)}`);
  }

  // 生成按10年分割的文件
  console.log('   📁 生成十年期文件...');
  const decades = [2026, 2030, 2040, 2050, 2060, 2070, 2080, 2090];
  for (let i = 0; i < decades.length; i++) {
    const startYear = decades[i];
    const endYear = i < decades.length - 1 ? decades[i + 1] : 2100;
    const decadeFortunes = fortunes.filter(f => {
      const year = parseInt(f.date.substring(0, 4));
      return year >= startYear && year < endYear;
    });
    const decadeContent = generateICS(decadeFortunes);
    const decadeFile = path.join(OUTPUT_DIR, `luck-calendar-${startYear}-${endYear - 1}.ics`);
    writeICSFile(decadeContent, decadeFile);
    console.log(`      - ${startYear}-${endYear - 1}: ${path.basename(decadeFile)}`);
  }

  console.log();
  console.log('═══════════════════════════════════════════════════════');
  console.log('                    🎉 生成完成!');
  console.log('═══════════════════════════════════════════════════════');
  console.log();
  console.log('📱 如何在 Apple Calendar 订阅:');
  console.log('   1. 将 ICS 文件托管到公开可访问的 URL');
  console.log('   2. 打开 iPhone/Mac 的日历 App');
  console.log('   3. 添加订阅日历，输入 ICS 文件的 URL');
  console.log();
  console.log('💡 推荐部署方式:');
  console.log('   - GitHub Pages (免费)');
  console.log('   - Vercel / Netlify (免费)');
  console.log('   - 任何静态文件托管服务');
  console.log();
}

main().catch(console.error);
