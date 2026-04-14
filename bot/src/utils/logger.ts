import chalk from 'chalk';
import winston from 'winston';

const levels = {
  error: 0,
  warn: 1,
  info: 2,
  success: 3,
};

winston.addColors({
  error: 'red',
  warn: 'yellow',
  info: 'cyan',
  success: 'green',
});

const colorMap: any = {
  error: chalk.bold.red,
  warn: chalk.bold.yellow,
  info: chalk.bold.cyan,
  success: chalk.bold.greenBright,
};

const format = winston.format.printf(({ level, message, timestamp }) => {
  const color = colorMap[level] || chalk.white;

  return `${chalk.gray(`[${timestamp}]`)} ${color(level.toUpperCase())} → ${color(message)}`;
});

export const logger = winston.createLogger({
  levels,
  level: 'success',
  format: winston.format.combine(winston.format.timestamp({ format: 'HH:mm:ss' }), format),
  transports: [
    new winston.transports.Console({
      level: 'success',
      forceConsole: true,
    }),
  ],
});
