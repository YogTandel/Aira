function rollDice(diceCount: number, sides: number, userId: string) {
  const rolls = Array.from({ length: diceCount }, () => Math.floor(Math.random() * sides) + 1);
  const faces = rolls.map((r) => `${r}/${sides}`).join(' ');
  const total = rolls.reduce((a, b) => a + b, 0);
  return `🎲 <@${userId}> rolled ${diceCount}d${sides}: **${faces}**${
    diceCount > 1 ? ` (total: ${total})` : ''
  }`;
}

export async function execute(interaction: any) {
  const dice = interaction.options.getInteger('dice') ?? 1;
  const sides = interaction.options.getInteger('sides') ?? 6;
  return interaction.reply({
    content: rollDice(dice, sides, interaction.user.id),
    allowedMentions: { parse: [] },
  });
}

export async function executePrefix(message: any, args: string[]) {
  let dice = 1;
  let sides = 6;
  const a = parseInt(args[0] ?? '', 10);
  const b = parseInt(args[1] ?? '', 10);
  if (!Number.isNaN(a) && a >= 1 && a <= 10) dice = a;
  if (!Number.isNaN(b) && b >= 2 && b <= 1000) sides = b;

  return message.reply({
    content: rollDice(dice, sides, message.author.id),
    allowedMentions: { parse: [] },
  });
}
