require('dotenv').config({ path: 'server/.env' });
const {
  Client, GatewayIntentBits, Events, EmbedBuilder,
  ActionRowBuilder, ButtonBuilder, ButtonStyle,
  StringSelectMenuBuilder, ChannelType, PermissionFlagsBits
} = require('discord.js');

const API_URL = 'https://fivem-market-api.onrender.com';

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
  weekly:   { label: 'Semanal — R$ 30',  planCode: 'weekly' },
  monthly:  { label: 'Mensal — R$ 80',   planCode: 'monthly' },
  lifetime: { label: 'Vitalício — R$ 250', planCode: 'lifetime' }
};

const activeTickets = new Map();

client.once(Events.ClientReady, (c) => {
  console.log(`Bot conectado como ${c.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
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

    if (interaction.isButton() && interaction.customId.startsWith('comprar:')) {
      const produto = interaction.customId.split(':')[1];
      const p = PRODUCTS[produto];
      if (!p || !p.available) {
        return interaction.reply({ content: 'Produto ainda não disponível. Em breve!', ephemeral: true });
      }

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

    if (interaction.isStringSelectMenu() && interaction.customId.startsWith('plano:')) {
      const produto = interaction.customId.split(':')[1];
      const planoKey = interaction.values[0];
      const p = PRODUCTS[produto];
      const plan = PLANS[planoKey];

      if (!p || !plan) {
        return interaction.update({ content: 'Erro ao processar. Tente novamente.', components: [] });
      }

      const guild = interaction.guild;
      const member = interaction.member;

      const channelName = `ticket-${member.user.username.toLowerCase().replace(/[^a-z0-9]/g, '')}`.slice(0, 90);

      // Procura qualquer categoria que tenha "ticket" no nome (maiúsculo/minúsculo, com/sem emoji)
      const ticketCategory = guild.channels.cache.find(
        c => c.type === ChannelType.GuildCategory && c.name.toUpperCase().includes('TICKET')
      );

      let channel;
      try {
        channel = await guild.channels.create({
          name: channelName,
          type: ChannelType.GuildText,
          parent: ticketCategory ? ticketCategory.id : undefined,
          permissionOverwrites: [
            { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
            { id: member.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
            { id: guild.members.me.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ReadMessageHistory] }
          ]
        });
      } catch (e) {
        console.error('Erro ao criar canal:', e);
        return interaction.update({ content: 'Erro ao criar ticket. Verifique se o bot tem permissão e se a categoria existe.', components: [] });
      }

      const siteUrl = `${API_URL}/pix.html?plan=${plan.planCode}`;

      const embed = new EmbedBuilder()
        .setTitle('🎫 Ticket de Compra')
        .setDescription(
          `Olá <@${member.id}>, sua compra foi iniciada!\n\n` +
          `**Produto:** ${p.title}\n` +
          `**Plano:** ${plan.label}\n\n` +
          `**Para concluir, acesse o link abaixo e pague o Pix:**\n${siteUrl}\n\n` +
          `⏱️ Você tem **5 minutos** para pagar e clicar em **Já Paguei**. Se não, o ticket será fechado.`
        )
        .setColor(p.color);

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setLabel('Abrir site do Pix')
          .setStyle(ButtonStyle.Link)
          .setURL(siteUrl),
        new ButtonBuilder()
          .setCustomId('japaguei')
          .setLabel('Já Paguei')
          .setStyle(ButtonStyle.Success)
          .setEmoji('✅'),
        new ButtonBuilder()
          .setCustomId('fechar')
          .setLabel('Fechar Ticket')
          .setStyle(ButtonStyle.Danger)
          .setEmoji('🔒')
      );

      await channel.send({ content: `<@${member.id}>`, embeds: [embed], components: [row] });

      const timer = setTimeout(async () => {
        if (activeTickets.has(channel.id)) {
          try {
            await channel.send('⏱️ Tempo expirado. Este ticket será fechado.');
            setTimeout(() => channel.delete().catch(() => {}), 3000);
          } catch {}
          activeTickets.delete(channel.id);
        }
      }, 5 * 60 * 1000);

      activeTickets.set(channel.id, { produto, plano: planoKey, timer });

      return interaction.update({ content: `Ticket criado: <#${channel.id}>`, components: [] });
    }

    if (interaction.isButton() && interaction.customId === 'japaguei') {
      const ticket = activeTickets.get(interaction.channel.id);
      if (!ticket) {
        return interaction.reply({ content: 'Este ticket não está mais ativo.', ephemeral: true });
      }

      const { plano } = ticket;
      const plan = PLANS[plano];
      const planCode = plan.planCode;

      await interaction.reply({ content: '🔄 Verificando pagamento...', ephemeral: true });

      try {
        const resp = await fetch(`${API_URL}/api/pix/status-by-plan/${planCode}`);
        const data = await resp.json();

        if (data.ready && data.key) {
          clearTimeout(ticket.timer);
          activeTickets.delete(interaction.channel.id);

          const member = interaction.user;

          const keyEmbed = new EmbedBuilder()
            .setTitle('✅ Pagamento confirmado!')
            .setDescription(
              `Sua key é:\n\`\`\`${data.key}\`\`\`\n\n` +
              `**Loader:** https://fivem-market-api.onrender.com/FiveMMarket_Cliente.zip\n\n` +
              `**Como usar:**\n` +
              `1. Baixe o loader e extraia numa pasta.\n` +
              `2. Abra como administrador.\n` +
              `3. Cole a key e valide.\n` +
              `4. Abra o FiveM e injete.`
            )
            .setColor(0x4fc3f7);

          try { await member.send({ embeds: [keyEmbed] }); } catch {}

          try {
            const roleNames = ['Cliente'];
            if (plano === 'weekly') roleNames.push('Cliente Semanal');
            if (plano === 'monthly') roleNames.push('Cliente Mensal');
            if (plano === 'lifetime') roleNames.push('Cliente Vitalício');

            const roles = interaction.guild.roles.cache.filter(r => roleNames.includes(r.name));
            if (roles.size > 0) await member.roles.add([...roles.values()]);
          } catch {}

          try {
            const vendaChannel = interaction.guild.channels.cache.find(c => c.name === 'vendas');
            if (vendaChannel) {
              const logEmbed = new EmbedBuilder()
                .setTitle('💰 Nova venda')
                .addFields(
                  { name: 'Cliente', value: `<@${member.id}>` },
                  { name: 'Plano', value: plan.label },
                  { name: 'Key', value: `\`${data.key}\`` }
                )
                .setColor(0x81c784);
              await vendaChannel.send({ embeds: [logEmbed] });
            }
          } catch {}

          await interaction.channel.send({ content: `<@${member.id}> pagamento confirmado!`, embeds: [keyEmbed] });
          await interaction.followUp({ content: '✅ Entrega feita no ticket e na DM. Ticket será fechado.', ephemeral: true });

          setTimeout(() => interaction.channel.delete().catch(() => {}), 60 * 1000);
        } else {
          await interaction.followUp({ content: '❌ Pagamento ainda não identificado. Se você já pagou, aguarde 1 minuto e clique de novo. Se ainda não pagou, use o link acima.', ephemeral: true });
        }
      } catch (e) {
        console.error('Erro ao verificar pagamento:', e);
        await interaction.followUp({ content: '❌ Erro ao verificar pagamento. Tente novamente.', ephemeral: true });
      }
    }

    if (interaction.isButton() && interaction.customId === 'fechar') {
      const ticket = activeTickets.get(interaction.channel.id);
      if (ticket) clearTimeout(ticket.timer);
      activeTickets.delete(interaction.channel.id);

      await interaction.reply({ content: '🔒 Fechando ticket...' });
      setTimeout(() => interaction.channel.delete().catch(() => {}), 3000);
    }
  } catch (e) {
    console.error('Erro na interação:', e);
  }
});

client.login(process.env.DISCORD_TOKEN);