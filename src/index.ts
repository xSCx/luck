/**
 * 私人订制黄历生成器 - 主入口
 * 可配置的个人运势日历生成工具
 */

import { getLunarDate } from 'chinese-days';
import { loadFullConfig, FullConfig } from './config';
import { FortuneCalculator, DailyFortune } from './core/fortune-calculator';
import {
  generateICS,
  writeICSFile,
  generateYearlyICS,
  generateDecadeICS,
  ICSGeneratorOptions
} from './core/ics-generator';
import * as path from 'path';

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
 * 显示配置信息
 */
function displayConfigInfo(config: FullConfig): void {
  const { app, rules } = config;

  console.log('═══════════════════════════════════════════════════════');
  console.log(`         ${app.name}`);
  console.log('═══════════════════════════════════════════════════════');
  console.log();
  console.log('规则配置信息:');
  console.log(`   规则名称: ${rules.name}`);
  console.log(`   命主: ${rules.user_meta.name}`);
  console.log(`   日元: ${rules.user_meta.day_master.stem}${rules.user_meta.day_master.element} (${rules.user_meta.day_master.strength})`);
  console.log(`   喜用神: ${rules.user_meta.favorable.join(', ')}`);
  console.log(`   忌神: ${rules.user_meta.unfavorable.join(', ')}`);
  console.log();
  console.log(`日期范围: ${app.date_range.start_date} ~ ${app.date_range.end_date}`);
}

/**
 * 显示运势分布统计
 */
function displayStatistics(fortunes: DailyFortune[], calculator: FortuneCalculator): void {
  const scoreDistribution = new Map<number, number>();
  for (const f of fortunes) {
    const score = f.totalScore;
    scoreDistribution.set(score, (scoreDistribution.get(score) || 0) + 1);
  }

  console.log('运势分布统计:');
  const sortedScores = [...scoreDistribution.entries()].sort((a, b) => b[0] - a[0]);
  for (const [score, count] of sortedScores) {
    const percent = ((count / fortunes.length) * 100).toFixed(1);
    const bar = '█'.repeat(Math.ceil(parseFloat(percent) / 2));
    const level = calculator.getFortuneLevel(score);
    console.log(`   ${score >= 0 ? ' ' : ''}${score}分 (${level}): ${count.toString().padStart(6)} 天 (${percent.padStart(5)}%) ${bar}`);
  }
  console.log();
}

/**
 * 主函数
 */
async function main() {
  // 解析命令行参数
  const configPath = process.argv[2];

  try {
    // 加载配置
    console.log('正在加载配置...');
    const config = loadFullConfig(configPath);
    const { app, rules } = config;

    // 显示配置信息
    displayConfigInfo(config);

    const startDate = app.date_range.start_date;
    const endDate = app.date_range.end_date;
    const totalDays = getTotalDays(startDate, endDate);

    console.log(`总天数: ${totalDays.toLocaleString()} 天`);
    console.log();
    console.log('开始生成运势数据...');
    console.log();

    // 创建运势计算器
    const calculator = new FortuneCalculator(rules);

    const fortunes: DailyFortune[] = [];
    let processed = 0;
    let lastPercent = 0;

    const startTime = Date.now();

    for (const dateStr of dateRange(startDate, endDate)) {
      try {
        // 获取农历信息
        const lunarInfo = getLunarDate(dateStr);

        // 计算运势
        const fortune = calculator.calculateDailyFortune(dateStr, lunarInfo.dayCyl, {
          lunarYear: lunarInfo.lunarYear,
          lunarMon: lunarInfo.lunarMon,
          lunarDay: lunarInfo.lunarDay,
          lunarMonCN: lunarInfo.lunarMonCN,
          lunarDayCN: lunarInfo.lunarDayCN,
          zodiac: lunarInfo.zodiac
        });

        fortunes.push(fortune);
      } catch (error) {
        console.error(`处理日期 ${dateStr} 时出错:`, error);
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
    console.log(`运势数据生成完成! 用时: ${processTime}s`);
    console.log();

    // 显示统计信息
    displayStatistics(fortunes, calculator);

    // 准备输出目录
    const outputDir = path.isAbsolute(app.output.directory)
      ? app.output.directory
      : path.join(__dirname, '..', app.output.directory);

    // ICS 生成选项
    const icsOptions: ICSGeneratorOptions = {
      calculator,
      calendarMeta: app.calendar_meta
    };

    console.log('生成 ICS 日历文件...');

    // 生成完整 ICS 文件
    if (app.output.generate_full) {
      const fullIcsContent = generateICS(fortunes, icsOptions);
      const fullIcsPath = path.join(outputDir, `${app.output.file_prefix}-full.ics`);
      writeICSFile(fullIcsContent, fullIcsPath);
      console.log(`   完整日历: ${fullIcsPath}`);
    }

    // 生成按年份分割的文件
    if (app.output.generate_yearly) {
      console.log('   生成年度文件...');
      const yearlyFiles = generateYearlyICS(fortunes, outputDir, icsOptions);
      for (const [year, filePath] of yearlyFiles) {
        console.log(`      - ${year}: ${path.basename(filePath)}`);
      }
    }

    // 生成按十年分割的文件
    if (app.output.generate_decades && app.output.decade_boundaries?.length > 0) {
      console.log('   生成十年期文件...');
      const decadeFiles = generateDecadeICS(
        fortunes,
        outputDir,
        icsOptions,
        app.output.decade_boundaries
      );
      for (const [range, filePath] of decadeFiles) {
        console.log(`      - ${range}: ${path.basename(filePath)}`);
      }
    }

    console.log();
    console.log('═══════════════════════════════════════════════════════');
    console.log('                    生成完成!');
    console.log('═══════════════════════════════════════════════════════');
    console.log();
    console.log('如何在 Apple Calendar 订阅:');
    console.log('   1. 将 ICS 文件托管到公开可访问的 URL');
    console.log('   2. 打开 iPhone/Mac 的日历 App');
    console.log('   3. 添加订阅日历，输入 ICS 文件的 URL');
    console.log();
    console.log('推荐部署方式:');
    console.log('   - GitHub Pages (免费)');
    console.log('   - Vercel / Netlify (免费)');
    console.log('   - 任何静态文件托管服务');
    console.log();

  } catch (error) {
    console.error('生成失败:', error);
    process.exit(1);
  }
}

main().catch(console.error);
