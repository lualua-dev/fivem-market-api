require('dotenv').config({ path: 'server/.env' });
const { REST, Routes, SlashCommandBuilder } = require('discord.js');

const commands = [
  new SlashCommandBuilder()
    .setName('painel')
    .setDescription('Cria o painel de venda num canal')
    .addStringOption(opt =>
      opt.setName('produto')
        .setDescription('Qual produto')
        .setRequired(true)
        .addChoices(
          { name: 'FiveM Spoofer', value: 'fivem_spoofer' },
          { name: 'FiveM Cheat', value: 'fivem_cheat' },
          { name: 'FiveM Bypass', value: 'fivem_bypass' },
          { name: 'FiveM Combo', value: 'fivem_combo' },
          { name: 'RedM Spoofer', value: 'redm_spoofer' },
          { name: 'Roblox Executor', value: 'roblox_executor' }
        )
    )
].map(c => c.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    await rest.put(
      Routes.applicationGuildCommands(process.env.DISCORD_CLIENT_ID, process.env.DISCORD_GUILD_ID),
      { body: commands }
    );
    console.log('Comandos registrados com sucesso.');
  } catch (err) {
    console.error(err);
  }
})();