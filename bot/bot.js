require('dotenv').config({ path: 'server/.env' });
const { Client, GatewayIntentBits, Events, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const PRODUCTS = {
  fivem_spoofer: {
    title: '🔹 Spoofer HWID — FiveM',
    description: 'Bypass de ban global. Mente sobre o HWID do seu PC pro FiveM. Não precisa formatar o PC.',
    features: [
      'Bypass de ban global e de servidor',
      'Não precisa formatar o PC',
      'Auto-update incluso',
      'Suporte no ticket',
      '⚠️ Se o ban foi global da CFX, você precisa de uma conta CFX nova (email novo)',
      '⚠️ Se o ban foi só de um servidor específico, a mesma conta CFX já serve com o spoofer ativo'
    ],
    prices: 'Semanal R$ 30 · Mensal R$ 80 · Vitalício R$ 250',
    color: 0x4fc3f7,
    available: true
  },
  fivem_cheat: {
    title: '🔹 Cheat — FiveM (Em breve)',
    description: 'Aimbot, ESP, menu in-game.',
    features: ['Aimbot', 'ESP', 'Menu in-game', 'Trigger'],
    prices: 'Em breve',
    color: 0x9e9e9e,
    available: false
  },
  fivem_bypass: {
    title: '🔹 Bypass Anti-Cheat — FiveM (Em breve)',
    description: 'Anti-scan, anti-forense, driver de kernel.',
    features: ['Anti-scan', 'Anti-screenshot', 'Anti-forense', 'Driver de kernel'],
    prices: 'Em breve',
    color: 0x9e9e9e,
    available: false
  },
  fivem_combo: {
    title: '🔹 Combo — FiveM (Em breve)',
    description: 'Spoofer + Cheat + Bypass.',
    features: ['Spoofer HWID', 'Cheat (aimbot/ESP)', 'Bypass anti-cheat'],
    prices: 'Em breve',
    color: 0x9e9e9e,
    available: false
  },
  redm_spoofer: {
    title: '🔹 Spoofer HWID — RedM (Em breve)',
    description: 'Bypass de ban global pro RedM.',
    features: ['Bypass de ban global', 'Não precisa formatar o PC'],
    prices: 'Em breve',
    color: 0x9e9e9e,
    available: false
  },
  roblox_executor: {
    title: '🔹 Executor — Roblox (Em breve)',
    description: 'Executor de scripts Lua pro Roblox.',
    features: ['Injeção Lua', 'Scripts ilimitados'],
    prices: 'Em breve',
    color: 0x9e9e9e,
    available: false
  }
};

const PLANS = {
  weekly:   { label: 'Semanal — R$ 30',  price: 30,  days: 7 },
  monthly:  { label: 'Mensal — R$ 80',   price: 80,  days: 30 },
  lifetime: { label: 'Vitalício — R$ 250', price: 250, days: null }
};

client.once(Events.ClientReady, (c) => {
  console.log(`Bot conectado como ${c.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (interaction.isChatInputCommand()) {
    if (interaction.commandName === 'ping') {
      return interaction.reply({ content: 'Pong!', ephemeral: true });
    }

    if (interaction.commandName === 'painel') {
      const produto = interaction.options.getString('produto');
      const p = PRODUCTS[produto];
      if (!p) return interaction.reply({ content: 'Produto inválido.', ephemeral: true });

      const embed = new EmbedBuilder()
        .setTitle(p.title)
        .setDescription(p.description)
        .addFields(
          { name: 'Inclui', value: p.features.map(f => `• ${f}`).join('\n') },
          { name: 'Preços', value: p.prices }
        )
        .setColor(p.color);

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`comprar:${produto}`)
          .setLabel('Comprar')
          .setStyle(ButtonStyle.Success)
          .setEmoji('🛒')
      );

      await interaction.reply({ content: 'Painel criado.', ephemeral: true });
      await interaction.channel.send({ embeds: [embed], components: [row] });
    }
  }

  if (interaction.isButton()) {
    if (interaction.customId.startsWith('comprar:')) {
      const produto = interaction.customId.split(':')[1];
      const p = PRODUCTS[produto];
      if (!p || !p.available) {
        return interaction.reply({ content: 'Produto ainda não disponível. Em breve!', ephemeral: true });
      }

      // Mostra o menu de planos
      const select = new StringSelectMenuBuilder()
        .setCustomId(`plano:${produto}`)
        .setPlaceholder('Escolha o plano')
        .addOptions(
          Object.entries(PLANS).map(([key, plan]) => ({
            label: plan.label,
            value: key
          }))
        );

      const row = new ActionRowBuilder().addComponents(select);

      return interaction.reply({
        content: `Escolha o plano para **${p.title}**:`,
        components: [row],
        ephemeral: true
      });
    }
  }

  if (interaction.isStringSelectMenu()) {
    if (interaction.customId.startsWith('plano:')) {
      const produto = interaction.customId.split(':')[1];
      const plano = interaction.values[0];
      return interaction.update({
        content: `Você escolheu **${PLANS[plano].label}** de ${PRODUCTS[produto].title}.\n\nO fluxo de pagamento via Pix será ligado no próximo passo.`,
        components: []
      });
    }
  }
});

client.login(process.env.DISCORD_TOKEN);